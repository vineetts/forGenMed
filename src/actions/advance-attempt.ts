"use server";

import { redirect } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { requireUser } from "../lib/auth";
import { db, attempts, transcriptTurns } from "../lib/db";
import { getAttemptWithCase } from "../server/attempts";
import { isExpired, nextPhase } from "../server/phase";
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

  // --- Inject examination-findings as a system turn (idempotent) ---
  // Currently only "after_history" reveal is authored for the flagship. Other
  // reveal semantics (interactive Ex-request loops, Ix images) land in later
  // build steps (BD-15).
  const findings = data.case.progressionCards?.examination_findings;
  if (current === "Hx" && findings?.reveal === "after_history") {
    const existing = await db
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

    if (existing.length === 0) {
      const [last] = await db
        .select({ turnNo: transcriptTurns.turnNo })
        .from(transcriptTurns)
        .where(eq(transcriptTurns.attemptId, attemptId))
        .orderBy(desc(transcriptTurns.turnNo))
        .limit(1);
      const nextTurnNo = (last?.turnNo ?? 0) + 1;
      try {
        await db.insert(transcriptTurns).values({
          attemptId,
          phase: next,
          turnNo: nextTurnNo,
          role: "system",
          content: findings.text,
        });
      } catch {
        // UNIQUE(attempt_id, turn_no) lost a race — the other writer wins.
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
