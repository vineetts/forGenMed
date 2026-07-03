"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "../lib/auth";
import { db, scoreFeedback } from "../lib/db";

/** The examiner-trust pulse (FR-FB): fair/unfair + optional comment, one per user+score. */
export async function submitFeedbackAction(
  scoreId: string,
  attemptId: string,
  rating: "fair" | "unfair",
  comment: string
) {
  const user = await requireUser();
  try {
    await db.insert(scoreFeedback).values({
      scoreId,
      userId: user.id,
      rating,
      comment: comment.trim() || null,
    });
  } catch {
    // UNIQUE(score_id, user_id): already submitted — keep the first verdict.
  }
  revalidatePath(`/attempts/${attemptId}`);
}
