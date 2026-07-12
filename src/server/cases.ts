import { asc, eq } from "drizzle-orm";
import { db, cases } from "../lib/db";

export async function listCases() {
  return db
    .select({
      id: cases.id,
      title: cases.title,
      specialty: cases.specialty,
      bodySystem: cases.bodySystem,
      difficulty: cases.difficulty,
      year: cases.year,
      timeLimitMin: cases.timeLimitMin,
      setting: cases.setting,
      stationPhases: cases.stationPhases,
      rubric: cases.rubric,
      provenance: cases.provenance,
    })
    .from(cases)
    .orderBy(asc(cases.title));
}

export async function getCaseById(id: string) {
  const rows = await db.select().from(cases).where(eq(cases.id, id)).limit(1);
  return rows[0] ?? null;
}
