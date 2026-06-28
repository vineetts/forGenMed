import { and, desc, eq } from "drizzle-orm";
import { db, cases, stations, rubrics } from "../lib/db";

export async function listPublishedCases(opts?: { system?: string; difficulty?: string }) {
  const conditions = [eq(cases.status, "published")];
  if (opts?.system) conditions.push(eq(cases.system, opts.system as never));
  if (opts?.difficulty) conditions.push(eq(cases.difficulty, opts.difficulty as never));
  return db
    .select({
      id: cases.id,
      slug: cases.slug,
      title: cases.title,
      system: cases.system,
      difficulty: cases.difficulty,
      summary: cases.summary,
    })
    .from(cases)
    .where(and(...conditions))
    .orderBy(desc(cases.createdAt));
}

export async function getCaseBySlugWithStation(slug: string) {
  const rows = await db
    .select({
      caseRow: cases,
      stationRow: stations,
      rubricRow: rubrics,
    })
    .from(cases)
    .leftJoin(stations, eq(stations.caseId, cases.id))
    .leftJoin(rubrics, eq(stations.rubricId, rubrics.id))
    .where(eq(cases.slug, slug))
    .limit(1);

  if (!rows.length || !rows[0].stationRow || !rows[0].rubricRow) return null;
  return {
    case: rows[0].caseRow,
    station: rows[0].stationRow,
    rubric: rows[0].rubricRow,
  };
}

export async function getStationById(stationId: string) {
  const rows = await db
    .select({
      stationRow: stations,
      caseRow: cases,
      rubricRow: rubrics,
    })
    .from(stations)
    .leftJoin(cases, eq(stations.caseId, cases.id))
    .leftJoin(rubrics, eq(stations.rubricId, rubrics.id))
    .where(eq(stations.id, stationId))
    .limit(1);
  if (!rows.length || !rows[0].caseRow || !rows[0].rubricRow) return null;
  return {
    station: rows[0].stationRow,
    case: rows[0].caseRow,
    rubric: rows[0].rubricRow,
  };
}
