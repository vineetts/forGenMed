import "dotenv/config";
import { readdir, readFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { eq } from "drizzle-orm";
import { db, cases } from "../src/lib/db";
import { CaseFileSchema, lintCase, type CaseFile } from "../content/cases/_schema";

/* ============================================================================
 * Seed: content/cases/<id>/case.yaml → cases table.
 *  - FAIL LOUDLY on any structural problem (IFR-LOAD-02): non-zero exit,
 *    naming the file and the Zod issue path. A broken case never half-seeds.
 *  - Idempotent by (id, content hash) (IFR-LOAD-06): unchanged → skip,
 *    changed → update, never duplicates.
 *  - Referenced images must exist in the case directory (IFR-LOAD-05 / AQ1).
 * ========================================================================== */

const CASES_DIR = join(process.cwd(), "content", "cases");

async function findCaseFiles(): Promise<{ dir: string; path: string }[]> {
  const entries = await readdir(CASES_DIR, { withFileTypes: true });
  const out: { dir: string; path: string }[] = [];
  for (const e of entries) {
    if (!e.isDirectory()) continue;
    const p = join(CASES_DIR, e.name, "case.yaml");
    if (existsSync(p)) out.push({ dir: join(CASES_DIR, e.name), path: p });
  }
  return out;
}

function validateOrDie(raw: string, path: string): CaseFile {
  let parsed: unknown;
  try {
    parsed = parseYaml(raw);
  } catch (err) {
    console.error(`✗ ${path}: YAML parse error — ${(err as Error).message}`);
    process.exit(1);
  }
  const result = CaseFileSchema.safeParse(parsed);
  if (!result.success) {
    console.error(`✗ ${path}: schema validation failed`);
    for (const issue of result.error.issues) {
      console.error(`    at ${issue.path.join(".") || "(root)"}: ${issue.message}`);
    }
    process.exit(1);
  }
  return result.data;
}

async function checkImages(c: CaseFile, dir: string, path: string) {
  const refs: string[] = [];
  for (const card of Object.values(c.progression_cards ?? {})) {
    if (card.image) refs.push(card.image);
    for (const img of card.images ?? []) refs.push(img.path);
  }
  for (const ref of refs) {
    const p = join(dir, ref);
    try {
      await stat(p);
    } catch {
      console.error(`✗ ${path}: referenced image not found: ${ref} (expected at ${p})`);
      process.exit(1);
    }
  }
}

async function seedCase(c: CaseFile, hash: string): Promise<"inserted" | "updated" | "unchanged"> {
  const existing = await db.select({ id: cases.id, contentHash: cases.contentHash })
    .from(cases).where(eq(cases.id, c.id));

  const row = {
    title: c.title,
    specialty: c.specialty,
    difficulty: c.difficulty,
    timeLimitMin: c.time_limit_min,
    setting: c.setting,
    interaction: c.interaction,
    stationPhases: c.station_phases,
    candidateInstructions: c.candidate_instructions,
    patientScript: c.patient,
    examinerScript: c.examiner,
    progressionCards: c.progression_cards ?? null,
    rubric: c.rubric,
    modelAnswer: c.model_answer ?? null,
    disclaimer: c.disclaimer,
    provenance: c.provenance,
    contentHash: hash,
  };

  if (existing.length === 0) {
    await db.insert(cases).values({ id: c.id, ...row });
    return "inserted";
  }
  if (existing[0].contentHash === hash) return "unchanged";
  await db.update(cases).set({ ...row, updatedAt: new Date() }).where(eq(cases.id, c.id));
  return "updated";
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error("✗ DATABASE_URL not set");
    process.exit(1);
  }

  const files = await findCaseFiles();
  if (files.length === 0) {
    console.error(`✗ no case files found under ${CASES_DIR}/<id>/case.yaml`);
    process.exit(1);
  }

  // Two-pass: validate EVERY file before writing ANY row, so one broken case
  // blocks the whole seed instead of landing after valid ones (IFR-LOAD-02).
  const validated: { c: CaseFile; hash: string }[] = [];
  for (const { dir, path } of files) {
    const raw = await readFile(path, "utf-8");
    const hash = createHash("sha256").update(raw).digest("hex").slice(0, 16);
    const c = validateOrDie(raw, path);

    const dirName = dir.split("/").pop();
    if (dirName !== c.id) {
      console.error(`✗ ${path}: directory name "${dirName}" must equal case id "${c.id}"`);
      process.exit(1);
    }
    await checkImages(c, dir, path);
    for (const w of lintCase(c)) console.warn(`⚠ ${c.id}: ${w}`);
    validated.push({ c, hash });
  }

  for (const { c, hash } of validated) {
    const outcome = await seedCase(c, hash);
    console.log(`${outcome === "inserted" ? "+" : outcome === "updated" ? "~" : "="} ${c.id} (${outcome})`);
  }

  console.log(`\nDone. ${files.length} case(s) processed.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
