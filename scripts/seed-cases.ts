import "dotenv/config";
import { readdir, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { eq } from "drizzle-orm";
import { db, cases, rubrics, stations, type ClinicalFacts } from "../src/lib/db";
import { CaseYamlSchema, type CaseYaml } from "../content/cases/_schema";
import { ALL_DEFAULT_RUBRICS } from "../src/lib/rubrics";

const CASES_DIR = join(process.cwd(), "content", "cases");

async function seedRubrics() {
  for (const r of ALL_DEFAULT_RUBRICS) {
    const existing = await db.select().from(rubrics).where(eq(rubrics.name, r.name));
    if (existing.length > 0) {
      console.log(`✓ rubric exists: ${r.name}`);
      continue;
    }
    await db.insert(rubrics).values(r);
    console.log(`+ inserted rubric: ${r.name}`);
  }
}

async function defaultRubricId(stationType: "history_taking"): Promise<string> {
  const rows = await db
    .select()
    .from(rubrics)
    .where(eq(rubrics.stationType, stationType));
  const def = rows.find((r) => r.isDefault) ?? rows[0];
  if (!def) throw new Error(`No rubric found for ${stationType}`);
  return def.id;
}

function normalizeHpc(c: CaseYaml["clinical"]): ClinicalFacts {
  return {
    hpc: c.hpc as Record<string, string | string[]> | undefined,
    pmhx: c.pmhx,
    drugs: c.drugs,
    allergies: c.allergies,
    fhx: c.fhx,
    shx: c.shx,
    ros: c.ros,
  };
}

async function seedCase(filename: string) {
  const path = join(CASES_DIR, filename);
  const raw = await readFile(path, "utf-8");
  const hash = createHash("sha256").update(raw).digest("hex").slice(0, 16);
  const parsed = CaseYamlSchema.parse(parseYaml(raw));

  const rubricId = await defaultRubricId(parsed.station.type);

  const existing = await db.select().from(cases).where(eq(cases.slug, parsed.slug));
  let caseId: string;

  if (existing.length) {
    caseId = existing[0].id;
    if (existing[0].sourceYamlHash === hash) {
      console.log(`= no change: ${parsed.slug}`);
      return;
    }
    await db
      .update(cases)
      .set({
        title: parsed.title,
        system: parsed.system,
        difficulty: parsed.difficulty,
        summary: parsed.summary,
        patientProfile: parsed.patient,
        clinicalFacts: normalizeHpc(parsed.clinical),
        redFlags: parsed.red_flags ?? [],
        differentials: parsed.differentials ?? [],
        hiddenAgenda: parsed.hidden_agenda,
        australianContext: parsed.australian
          ? {
              setting: parsed.australian.setting,
              bulkBilled: parsed.australian.bulk_billed,
              pbsRelevant: parsed.australian.pbs_relevant,
              notes: parsed.australian.notes,
            }
          : null,
        sourceYamlHash: hash,
        status: "published",
        updatedAt: new Date(),
      })
      .where(eq(cases.id, caseId));
    console.log(`~ updated: ${parsed.slug}`);
  } else {
    const inserted = await db
      .insert(cases)
      .values({
        slug: parsed.slug,
        title: parsed.title,
        system: parsed.system,
        difficulty: parsed.difficulty,
        summary: parsed.summary,
        patientProfile: parsed.patient,
        clinicalFacts: normalizeHpc(parsed.clinical),
        redFlags: parsed.red_flags ?? [],
        differentials: parsed.differentials ?? [],
        hiddenAgenda: parsed.hidden_agenda,
        australianContext: parsed.australian
          ? {
              setting: parsed.australian.setting,
              bulkBilled: parsed.australian.bulk_billed,
              pbsRelevant: parsed.australian.pbs_relevant,
              notes: parsed.australian.notes,
            }
          : null,
        sourceYamlHash: hash,
        status: "published",
      })
      .returning({ id: cases.id });
    caseId = inserted[0].id;
    console.log(`+ inserted: ${parsed.slug}`);
  }

  // ensure a station row exists for this case
  const stationRows = await db.select().from(stations).where(eq(stations.caseId, caseId));
  if (stationRows.length === 0) {
    await db.insert(stations).values({
      caseId,
      stationType: parsed.station.type,
      doorNote: parsed.station.door_note,
      timeLimitSeconds: parsed.station.time_limit_seconds,
      rubricId,
    });
    console.log(`  + station inserted`);
  } else {
    await db
      .update(stations)
      .set({
        doorNote: parsed.station.door_note,
        timeLimitSeconds: parsed.station.time_limit_seconds,
        rubricId,
      })
      .where(eq(stations.id, stationRows[0].id));
    console.log(`  ~ station updated`);
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL not set — create a Neon DB and add it to .env");
  }
  await seedRubrics();
  const files = (await readdir(CASES_DIR)).filter((f) => f.endsWith(".yaml") || f.endsWith(".yml"));
  for (const f of files) await seedCase(f);
  console.log(`\nDone. Seeded ${files.length} case(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
