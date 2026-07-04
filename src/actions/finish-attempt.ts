"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireUser } from "../lib/auth";
import { db, attempts, scores } from "../lib/db";
import { getAttemptWithCase, getTranscript, getScore } from "../server/attempts";
import { runnablePhases } from "../server/phase";
import { scoreAttempt } from "../ai/examiner";
import { evaluateMustPass, weightedTotal } from "../lib/scoring";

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

  const turns = await getTranscript(attemptId);
  const ranPhases = runnablePhases(data.case.stationPhases);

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

  const total = weightedTotal(
    data.case.rubric,
    result.score.sections,
    { ...result.score.empathy, inferred: true },
    result.score.global,
    ranPhases
  );

  const scoredGates = result.score.gates ?? null;
  const mustPass = evaluateMustPass(data.case.rubric, scoredGates);

  try {
    await db.insert(scores).values({
      attemptId,
      rawExaminerResponse: result.rawResponse as object,
      sections: result.score.sections,
      // DQ1: no real patient to rate — labelled examiner-inferred end-to-end.
      empathy: { ...result.score.empathy, inferred: true },
      global: result.score.global,
      topCoaching: result.score.top_coaching,
      gates: scoredGates,
      mustPassFailed: mustPass === null ? null : !mustPass,
      weightedTotalNum: total.toFixed(4),
      model: result.model,
      usage: result.usage,
    });
  } catch {
    // UNIQUE(attempt_id) lost a race — the other writer's score stands.
  }

  await db.update(attempts).set({ status: "scored" }).where(eq(attempts.id, attemptId));
}
