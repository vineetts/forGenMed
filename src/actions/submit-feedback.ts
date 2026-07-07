"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { requireUser } from "../lib/auth";
import { db, attempts, scoreFeedback, scores } from "../lib/db";

const MAX_COMMENT_CHARS = 2000;

/** The examiner-trust pulse (FR-FB): fair/unfair + optional comment, one per user+score. */
export async function submitFeedbackAction(
  scoreId: string,
  attemptId: string,
  rating: "fair" | "unfair",
  comment: string
) {
  const user = await requireUser();

  // Server actions receive attacker-controlled JSON: validate at runtime, not
  // just via TypeScript, and verify the score belongs to the caller's own
  // attempt — feedback on other students' scores would pollute the FR-FB
  // examiner-trust metric.
  if (rating !== "fair" && rating !== "unfair") return;
  const owned = await db
    .select({ id: scores.id, attemptId: attempts.id })
    .from(scores)
    .innerJoin(attempts, eq(scores.attemptId, attempts.id))
    .where(and(eq(scores.id, scoreId), eq(attempts.userId, user.id)))
    .limit(1);
  if (owned.length === 0) return;

  try {
    await db.insert(scoreFeedback).values({
      scoreId,
      userId: user.id,
      rating,
      comment: comment.trim().slice(0, MAX_COMMENT_CHARS) || null,
    });
  } catch {
    // UNIQUE(score_id, user_id): already submitted — keep the first verdict.
  }
  revalidatePath(`/attempts/${owned[0].attemptId}`);
}
