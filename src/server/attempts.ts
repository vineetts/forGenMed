import { and, asc, desc, eq, max } from "drizzle-orm";
import { db, attempts, cases, scores, transcriptTurns } from "../lib/db";

export async function getAttemptWithCase(attemptId: string, userId: string) {
  const rows = await db
    .select({ attempt: attempts, case: cases })
    .from(attempts)
    .innerJoin(cases, eq(attempts.caseId, cases.id))
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getTranscript(attemptId: string) {
  return db
    .select()
    .from(transcriptTurns)
    .where(eq(transcriptTurns.attemptId, attemptId))
    .orderBy(asc(transcriptTurns.turnNo));
}

/** Next dense turn number for an attempt (unique index is the race guard). */
export async function nextTurnNo(attemptId: string): Promise<number> {
  const [row] = await db
    .select({ maxTurn: max(transcriptTurns.turnNo) })
    .from(transcriptTurns)
    .where(eq(transcriptTurns.attemptId, attemptId));
  return (row?.maxTurn ?? 0) + 1;
}

export async function getScore(attemptId: string) {
  const rows = await db.select().from(scores).where(eq(scores.attemptId, attemptId)).limit(1);
  return rows[0] ?? null;
}

export async function listUserAttempts(userId: string) {
  return db
    .select({
      id: attempts.id,
      status: attempts.status,
      startedAt: attempts.startedAt,
      endedAt: attempts.endedAt,
      caseId: cases.id,
      caseTitle: cases.title,
      specialty: cases.specialty,
      globalScore: scores.global,
      sections: scores.sections,
      weightedTotalNum: scores.weightedTotalNum,
    })
    .from(attempts)
    .innerJoin(cases, eq(attempts.caseId, cases.id))
    .leftJoin(scores, eq(scores.attemptId, attempts.id))
    .where(eq(attempts.userId, userId))
    .orderBy(desc(attempts.startedAt))
    .limit(50);
}
