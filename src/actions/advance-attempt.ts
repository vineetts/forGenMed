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

  // --- Collect system-content injects for entering `next` (idempotent) ---
  // Findings-reveal at the Hx boundary + examiner questions for `next`. The
  // whole block is guarded by "any system turn for phase=next already?" —
  // if yes, we've already run this boundary and skip. Simple, safe for MVP;
  // partial-insert-after-crash is a rare edge only fixable by a maintenance
  // action (not blocking).
  const existingSystem = await db
    .select({ id: transcriptTurns.id })
    .from(transcriptTurns)
    .where(
      and(
        eq(transcriptTurns.attemptId, attemptId),
        eq(transcriptTurns.phase, next),
        eq(transcriptTurns.role, "system"),
      ),
    )
    .limit(1);

  if (existingSystem.length === 0) {
    const injects: string[] = [];

    // 1. Findings reveal (currently only after_history semantics — BD-15).
    const findings = data.case.progressionCards?.examination_findings;
    if (current === "Hx" && findings?.reveal === "after_history") {
      injects.push(findings.text);
    }

    // 2. Examiner probe question(s) for the phase we're entering (BD-1).
    for (const q of questionsForPhase(data.case.examinerScript, next)) {
      injects.push(q.q);
    }

    let n = await nextTurnNo(attemptId);
    for (const content of injects) {
      try {
        await db.insert(transcriptTurns).values({
          attemptId,
          phase: next,
          turnNo: n,
          role: "system",
          content,
        });
        n++;
      } catch {
        // UNIQUE(attempt_id, turn_no) lost a race — refresh and continue.
        n = await nextTurnNo(attemptId);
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
