import { and, desc, eq } from "drizzle-orm";
import { db, attempts, stations, cases, scores } from "../lib/db";

export async function getAttemptById(attemptId: string, userId: string) {
  const rows = await db
    .select()
    .from(attempts)
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getAttemptWithCase(attemptId: string, userId: string) {
  const rows = await db
    .select({
      attempt: attempts,
      station: stations,
      case: cases,
    })
    .from(attempts)
    .innerJoin(stations, eq(attempts.stationId, stations.id))
    .innerJoin(cases, eq(stations.caseId, cases.id))
    .where(and(eq(attempts.id, attemptId), eq(attempts.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function listUserAttempts(userId: string) {
  return db
    .select({
      id: attempts.id,
      startedAt: attempts.startedAt,
      endedAt: attempts.endedAt,
      completed: attempts.completed,
      timeUsedSeconds: attempts.timeUsedSeconds,
      caseSlug: cases.slug,
      caseTitle: cases.title,
      caseSystem: cases.system,
      overallPercent: scores.overallPercent,
      globalRating: scores.globalRating,
    })
    .from(attempts)
    .innerJoin(stations, eq(attempts.stationId, stations.id))
    .innerJoin(cases, eq(stations.caseId, cases.id))
    .leftJoin(scores, eq(scores.attemptId, attempts.id))
    .where(eq(attempts.userId, userId))
    .orderBy(desc(attempts.startedAt))
    .limit(50);
}
