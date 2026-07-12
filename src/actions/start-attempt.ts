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

  let turnNo = 1;

  // Nullable: examiner-roleplay-as-registrar stations (CR6) have no
  // simulated patient — there is no opening line to seed.
  if (caseRow.patientScript) {
    await db.insert(transcriptTurns).values({
      attemptId: attempt.id,
      phase,
      turnNo: turnNo++,
      role: "patient",
      content: caseRow.patientScript.opening_line,
    });
  }

  // Progression cards that fire immediately (CR6/CR7 generalization of the
  // old Hx-only reveal) — e.g. a drug/observation chart "available at the
  // bedside" from the start of a no-patient roleplay station.
  const atStartCards = Object.values(caseRow.progressionCards ?? {}).filter((c) => c.at_start);
  for (const card of atStartCards) {
    await db.insert(transcriptTurns).values({
      attemptId: attempt.id,
      phase,
      turnNo: turnNo++,
      role: "system",
      content: card.content,
    });
  }

  redirect(`/stations/${caseRow.id}/run/${attempt.id}`);
}
