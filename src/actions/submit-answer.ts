"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../lib/auth";
import { db, transcriptTurns } from "../lib/db";
import { getAttemptWithCase, nextTurnNo } from "../server/attempts";
import { isExpired } from "../server/phase";

/**
 * Persist a student's answer to an examiner-probe question as a `student`
 * transcript turn stamped with the current phase (CR/Mx). The single
 * end-of-station Sonnet call (BD-4) scores it against that phase's rubric
 * section, using `examiner.questions[].model` as the marking key.
 *
 * Server action; safe against the neon-http-no-transactions constraint:
 * UNIQUE(attempt_id, turn_no) is the ultimate race guard, and one retry on
 * turn_no collision is enough (single-writer conflict, not many).
 */
const MAX_ANSWER_CHARS = 4000; // mirrors the patient path's cap (H4: unbounded
// answers otherwise flow into the Sonnet examiner prompt — cost/context blowout)

export async function submitAnswerAction(
  attemptId: string,
  answer: string,
): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const trimmed = answer.trim();
  if (!trimmed) return { ok: false, error: "Please write an answer first." };
  if (trimmed.length > MAX_ANSWER_CHARS) {
    return { ok: false, error: `Answer too long (max ${MAX_ANSWER_CHARS} characters).` };
  }

  const data = await getAttemptWithCase(attemptId, user.id);
  if (!data) return { ok: false, error: "Attempt not found." };
  if (data.attempt.status !== "active" || data.attempt.endedAt) {
    return { ok: false, error: "This attempt is no longer active." };
  }
  if (isExpired(data.attempt.startedAt, data.case.timeLimitMin)) {
    return { ok: false, error: "The station timer has expired." };
  }
  if (data.attempt.currentPhase === "Hx") {
    // Hx uses the streaming patient chat, not this action.
    return { ok: false, error: "Examiner-probe answers are for non-history phases." };
  }

  const phase = data.attempt.currentPhase;
  let attempts = 0;
  while (attempts < 3) {
    attempts++;
    const turnNo = await nextTurnNo(attemptId);
    try {
      await db.insert(transcriptTurns).values({
        attemptId,
        phase,
        turnNo,
        role: "student",
        content: trimmed,
      });
      revalidatePath(`/stations/${data.case.id}/run/${attemptId}`);
      return { ok: true };
    } catch {
      // UNIQUE(attempt_id, turn_no) collision — race with a parallel insert.
      // Refresh and retry.
    }
  }
  return { ok: false, error: "Could not persist answer (please retry)." };
}
