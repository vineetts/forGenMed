"use server";

import { redirect } from "next/navigation";
import { requireUser } from "../lib/auth";
import { db, attempts, transcriptTurns } from "../lib/db";
import { getCaseById } from "../server/cases";
import { firstPhase } from "../server/phase";

/**
 * BRIEFING → first executable phase. Creates the attempt and seeds turn 1:
 * the patient's authored opening_line (IFR-PAT-03).
 */
export async function startAttemptAction(caseId: string) {
  const user = await requireUser();
  const caseRow = await getCaseById(caseId);
  if (!caseRow) throw new Error("Case not found");

  const phase = firstPhase(caseRow.stationPhases);
  if (!phase) throw new Error("This case has no phase the current engine can run.");

  const [attempt] = await db
    .insert(attempts)
    .values({ userId: user.id, caseId: caseRow.id, currentPhase: phase })
    .returning({ id: attempts.id });

  await db.insert(transcriptTurns).values({
    attemptId: attempt.id,
    phase,
    turnNo: 1,
    role: "patient",
    content: caseRow.patientScript.opening_line,
  });

  redirect(`/stations/${caseRow.id}/run/${attempt.id}`);
}
