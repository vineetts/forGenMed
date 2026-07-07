"use server";

import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { requireUser } from "../lib/auth";
import { db, attempts, transcriptTurns } from "../lib/db";
import { getAttemptWithCase, nextTurnNo } from "../server/attempts";
import { isExpired, nextPhase, questionsForPhase } from "../server/phase";
import { finishAttemptAction } from "./finish-attempt";

/**
 * PHASE[i] → PHASE[i+1] (DESIGN 4). Student-initiated advance:
 *  - If a next phase exists, update attempts.current_phase.
 *  - At the Hx boundary (case has `progression_cards.examination_findings`
 *    with `reveal: after_history`), inject the findings text as a `system`
 *    transcript turn stamped with the new phase — this is how CR/Mx get their
 *    ground truth without a request-loop UI (BD-1).
 *  - If no next phase (or timer already expired), fall through to finish.
 *
 * Idempotency (INFR-ATOM-02): re-running this action must not double-insert
 * findings or double-advance. Guards:
 *  - The findings-insert is skipped when a `system` turn stamped with the
 *    target phase already exists on this attempt.
 *  - The current_phase update is a WHERE current_phase = <old> so a stale
 *    caller (already advanced) writes 0 rows and simply redirects.
 *  - transcript_turns UNIQUE(attempt_id, turn_no) is the ultimate backstop.
 */
export async function advanceAttemptAction(attemptId: string) {
  const user = await requireUser();
  const data = await getAttemptWithCase(attemptId, user.id);
  if (!data) throw new Error("Attempt not found");

  if (data.attempt.status === "scored") redirect(`/attempts/${attemptId}`);
  // Once finished (endedAt set — scoring pending or retryable), the station is
  // over: no more phase changes (mirrors the stream route's guard).
  if (data.attempt.endedAt) redirect(`/attempts/${attemptId}`);

  // Timer-forced expiry is non-destructive: converge to finish (IFR-PHASE-02).
  if (isExpired(data.attempt.startedAt, data.case.timeLimitMin)) {
    await finishAttemptAction(attemptId);
    return; // finishAttemptAction redirects; unreachable
  }

  const current = data.attempt.currentPhase;
  const next = nextPhase(data.case.stationPhases, current);
  if (!next) {
    // Terminal → SCORING → DEBRIEF.
    await finishAttemptAction(attemptId);
    return;
  }

  // --- Inject system content for entering `next`, idempotent PER CONTENT ---
  // Findings-reveal at the Hx boundary + examiner questions for `next`. Each
  // item is individually (a) skipped if an identical system turn for this
  // phase already exists (double-click / concurrent advance), and (b) retried
  // on turn-number collision (e.g. the last patient reply persisting
  // concurrently) — a collision must delay an inject, never drop it: losing
  // the findings here would have the student scored on ground truth they
  // were never shown.
  const injects: string[] = [];
  const findings = data.case.progressionCards?.examination_findings;
  if (current === "Hx" && findings?.reveal === "after_history") {
    injects.push(findings.text); // (only after_history semantics so far — BD-15)
  }
  for (const q of questionsForPhase(data.case.examinerScript, next)) {
    injects.push(q.q);
  }

  for (const content of injects) {
    const dup = await db
      .select({ id: transcriptTurns.id })
      .from(transcriptTurns)
      .where(
        and(
          eq(transcriptTurns.attemptId, attemptId),
          eq(transcriptTurns.phase, next),
          eq(transcriptTurns.role, "system"),
          eq(transcriptTurns.content, content),
        ),
      )
      .limit(1);
    if (dup.length > 0) continue;

    for (let tries = 0; tries < 3; tries++) {
      try {
        await db.insert(transcriptTurns).values({
          attemptId,
          phase: next,
          turnNo: await nextTurnNo(attemptId),
          role: "system",
          content,
        });
        break;
      } catch {
        // UNIQUE(attempt_id, turn_no) collision — retry the SAME content.
      }
    }
  }

  // --- Advance current_phase (conditional on the caller's read being fresh) ---
  await db
    .update(attempts)
    .set({ currentPhase: next })
    .where(
      and(
        eq(attempts.id, attemptId),
        eq(attempts.userId, user.id),
        eq(attempts.currentPhase, current),
      ),
    );

  redirect(`/stations/${data.case.id}/run/${attemptId}`);
}
