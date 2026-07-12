"use server";

import { redirect } from "next/navigation";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { requireUser } from "../lib/auth";
import { db, attempts, scores } from "../lib/db";
import { getAttemptWithCase, getTranscript, getScore } from "../server/attempts";
import { runnablePhases } from "../server/phase";
import { scoreAttempt } from "../ai/examiner";
import { evaluateMustPass, weightedTotal } from "../lib/scoring";

/** A scoring claim older than this is considered crashed and reclaimable. */
const SCORING_CLAIM_STALE_MS = 90_000;

/**
 * Finish → SCORING → DEBRIEF (student-initiated or timer-forced; both land
 * here — expiry is non-destructive, IFR-PHASE-02).
 *
 * Atomicity without transactions (INFR-ATOM-01, neon-http has none):
 *  - endedAt is set first (idempotent).
 *  - scores.attempt_id UNIQUE means a concurrent/retried scoring can never
 *    double-write; the loser of a race just reads the winner's row.
 *  - On examiner failure the attempt STAYS 'active' (with endedAt set) →
 *    the debrief page offers "retry scoring" (INFR-RETRY-01).
 */
export async function finishAttemptAction(attemptId: string) {
  const user = await requireUser();
  const data = await getAttemptWithCase(attemptId, user.id);
  if (!data) throw new Error("Attempt not found");

  if (data.attempt.status === "scored") redirect(`/attempts/${attemptId}`);

  if (!data.attempt.endedAt) {
    await db
      .update(attempts)
      .set({ endedAt: new Date() })
      .where(and(eq(attempts.id, attemptId), eq(attempts.userId, user.id)));
  }

  await runExaminerAndPersist(attemptId, user.id);
  redirect(`/attempts/${attemptId}`);
}

/** Debrief "retry scoring" button lands here too. */
export async function retryScoringAction(attemptId: string) {
  const user = await requireUser();
  const data = await getAttemptWithCase(attemptId, user.id);
  if (!data) throw new Error("Attempt not found");
  // Scoring is only for finished attempts — retrying a live station would
  // score a half-done encounter and end it prematurely.
  if (!data.attempt.endedAt && data.attempt.status === "active") {
    redirect(`/stations/${data.case.id}/run/${attemptId}`);
  }
  await runExaminerAndPersist(attemptId, user.id);
  redirect(`/attempts/${attemptId}`);
}

async function runExaminerAndPersist(attemptId: string, userId: string) {
  const data = await getAttemptWithCase(attemptId, userId);
  if (!data) throw new Error("Attempt not found");
  if (data.attempt.status === "scored") return;
  if (await getScore(attemptId)) {
    // A racing call already scored it; just converge status.
    await db.update(attempts).set({ status: "scored" }).where(eq(attempts.id, attemptId));
    return;
  }

  // Claim the right to score (no transactions on neon-http): a conditional
  // UPDATE only one concurrent caller can win. Prevents a double-click or a
  // timer-vs-button race from paying for TWO Sonnet calls. A stale claim
  // (crashed scorer) is reclaimable after SCORING_CLAIM_STALE_MS.
  const claim = await db
    .update(attempts)
    .set({ scoringStartedAt: new Date() })
    .where(
      and(
        eq(attempts.id, attemptId),
        eq(attempts.userId, userId),
        or(
          isNull(attempts.scoringStartedAt),
          lt(attempts.scoringStartedAt, sql`now() - interval '${sql.raw(String(SCORING_CLAIM_STALE_MS / 1000))} seconds'`),
        ),
      ),
    )
    .returning({ id: attempts.id });
  if (claim.length === 0) return; // another caller is scoring right now

  const turns = await getTranscript(attemptId);
  // Score only the phases the student actually REACHED — a station finished
  // during Hx must not tell the examiner that CR/Mx "ran" (the student never
  // saw those probes; coaching would scold them for questions never shown).
  const runnable = runnablePhases(data.case.stationPhases);
  const reachedIdx = runnable.indexOf(data.attempt.currentPhase);
  const ranPhases = reachedIdx >= 0 ? runnable.slice(0, reachedIdx + 1) : runnable;

  let result;
  try {
    result = await scoreAttempt(
      {
        caseTitle: data.case.title,
        candidateInstructions: data.case.candidateInstructions,
        rubric: data.case.rubric,
        ranPhases,
        patientScript: data.case.patientScript,
        examinerScript: data.case.examinerScript,
        modelAnswer: data.case.modelAnswer,
        transcript: turns.map((t) => ({
          turnNo: t.turnNo,
          role: t.role,
          content: t.content,
          phase: t.phase,
        })),
        timeLimitMin: data.case.timeLimitMin,
      },
      { userId },
    );
  } catch (err) {
    // No partial score persisted; attempt remains retryable.
    console.error(`Examiner failed for attempt ${attemptId}:`, err);
    return;
  }

  // DQ1: no real patient to rate on no-patient stations — the examiner
  // omits empathy entirely rather than fabricate a mark; labelled
  // examiner-inferred end-to-end when a patient WAS simulated.
  const empathy = result.score.empathy ? { ...result.score.empathy, inferred: true } : null;
  const opPs = result.score.op_ps ?? null;

  const total = weightedTotal(
    data.case.rubric,
    result.score.sections,
    empathy,
    result.score.global,
    opPs,
    ranPhases
  );

  const scoredGates = result.score.gates ?? null;
  const mustPass = evaluateMustPass(data.case.rubric, scoredGates);

  // Persist raw response minus extended-thinking blocks: reproducibility wants
  // the tool output + text, not chain-of-thought (size + leak surface).
  const raw = result.rawResponse as { content?: { type?: string }[] } | null;
  const rawSansThinking =
    raw && Array.isArray(raw.content)
      ? {
          ...raw,
          content: raw.content.filter(
            (c) => c?.type !== "thinking" && c?.type !== "redacted_thinking",
          ),
        }
      : result.rawResponse;

  try {
    await db.insert(scores).values({
      attemptId,
      rawExaminerResponse: rawSansThinking as object,
      sections: result.score.sections,
      empathy,
      global: result.score.global,
      opPs,
      topCoaching: result.score.top_coaching,
      gates: scoredGates,
      mustPassFailed: mustPass === null ? null : !mustPass,
      weightedTotalNum: total.toFixed(4),
      model: result.model,
      usage: result.usage,
    });
  } catch {
    // Either UNIQUE(attempt_id) lost a benign race, or the insert genuinely
    // failed (transient DB error). Distinguish below — NEVER mark the attempt
    // scored without a score row actually existing, or it's unrecoverable.
  }

  if (await getScore(attemptId)) {
    await db.update(attempts).set({ status: "scored" }).where(eq(attempts.id, attemptId));
  } else {
    // Insert failed for real: release the claim so "Retry scoring" works.
    console.error(`Score insert failed for attempt ${attemptId}; left retryable.`);
    await db
      .update(attempts)
      .set({ scoringStartedAt: null })
      .where(eq(attempts.id, attemptId));
  }
}
