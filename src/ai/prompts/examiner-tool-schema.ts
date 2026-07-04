import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { SCALE_LABELS, type CaseRubric } from "../../../drizzle/schema";
import { zodToJsonSchema } from "./zod-to-json";

/* ============================================================================
 * DESIGN 2 — the `submit_score` tool contract, exactly.
 * Three INDEPENDENT levels: per-criterion marks, per-section holistic marks,
 * and a global impression. Divergence between them is signal, not error.
 * ========================================================================== */

const MarkSchema = z.enum(SCALE_LABELS);

export const CriterionVerdictSchema = z.object({
  id: z.string().describe("The rubric criterion id, e.g. '1.1'. Every active criterion must appear exactly once."),
  mark: MarkSchema.describe("One of the 7 UWA labels."),
  evidence_turns: z
    .array(z.number().int().positive())
    .describe("Transcript turn numbers where this criterion was demonstrated. Empty ONLY when the item was entirely absent."),
  missed: z
    .array(z.string())
    .describe("Specific things the student did not cover for this criterion (from the cues/ground truth). Empty if nothing material was missed."),
  comment: z.string().describe("One or two sentences on how the student performed on this criterion."),
});

export const SectionVerdictSchema = z.object({
  code: z.string().describe("The rubric section code, e.g. 'Hx'."),
  criteria: z.array(CriterionVerdictSchema).min(1),
  section_overall: z.object({
    mark: MarkSchema.describe("Your INDEPENDENT holistic judgement of the whole section against its anchors — NOT an average of the criteria."),
    rationale: z.string(),
  }),
});

export const GateVerdictSchema = z.object({
  id: z.string().describe("The rubric gate id — must match one of the declared rubric.gates[].id."),
  tripped: z
    .boolean()
    .describe("true if the gate's trigger applies to this transcript (critical error), else false."),
  rationale: z
    .string()
    .describe("One sentence explaining why the gate is tripped/passed, referencing what the student did or omitted."),
});

export const SubmitScoreSchema = z.object({
  sections: z.array(SectionVerdictSchema).min(1),
  empathy: z.object({
    mark: MarkSchema,
    rationale: z.string().describe("Inferred from the transcript's tone and patient-centredness."),
  }),
  global: z.object({
    score: z.number().int().min(0).max(6).describe("0–6 integer, NO half marks — your independent overall impression, not a computed average."),
    rationale: z.string(),
  }),
  gates: z
    .array(GateVerdictSchema)
    .optional()
    .describe("Must-pass gate outcomes. Include one entry per declared rubric.gates[] item; omit or empty when the station declares no gates."),
  top_coaching: z
    .array(z.string())
    .min(2)
    .max(3)
    .describe("The 2–3 highest-value improvements, specific to what this student actually did or omitted."),
});

export type SubmitScore = z.infer<typeof SubmitScoreSchema>;

export const submitScoreTool: Anthropic.Tool = {
  name: "submit_score",
  description:
    "Submit the OSCE examiner assessment: per-criterion marks with transcript-turn evidence, an independent holistic mark per section, an inferred empathy mark, an independent 0–6 global score, and 2–3 coaching points.",
  input_schema: zodToJsonSchema(SubmitScoreSchema) as Anthropic.Tool.InputSchema,
};

/* ---- Post-parse semantic validation (IFR-EXAM-04) ---- */

export type SemanticIssue = string;

export function validateScoreSemantics(
  score: SubmitScore,
  rubric: CaseRubric,
  ranPhases: string[],
  validTurnNos: Set<number>
): SemanticIssue[] {
  const issues: SemanticIssue[] = [];
  const ran = new Set(ranPhases);
  const activeDefs = rubric.sections.filter((s) => ran.has(s.code));

  const expectedCodes = new Set(activeDefs.map((s) => s.code));
  const gotCodes = new Set(score.sections.map((s) => s.code));
  for (const code of expectedCodes) {
    if (!gotCodes.has(code)) issues.push(`missing section "${code}" (its phase ran and must be scored)`);
  }
  for (const code of gotCodes) {
    if (!expectedCodes.has(code)) issues.push(`section "${code}" was scored but its phase did not run`);
  }

  for (const def of activeDefs) {
    const scored = score.sections.find((s) => s.code === def.code);
    if (!scored) continue;
    const expectedIds = def.criteria.map((c) => c.id);
    const gotIds = scored.criteria.map((c) => c.id);
    for (const id of expectedIds) {
      if (!gotIds.includes(id)) issues.push(`section ${def.code}: criterion ${id} not marked`);
    }
    for (const id of gotIds) {
      if (!expectedIds.includes(id)) issues.push(`section ${def.code}: unknown criterion id ${id}`);
    }
    for (const c of scored.criteria) {
      for (const t of c.evidence_turns) {
        if (!validTurnNos.has(t)) {
          issues.push(`criterion ${c.id}: evidence turn ${t} does not exist in the transcript`);
        }
      }
    }
  }

  if (rubric.global.half_marks === false && !Number.isInteger(score.global.score)) {
    issues.push(`global score must be a whole number (no half marks)`);
  }

  // Gate coverage: every declared gate id addressed exactly once, no unknowns.
  const declaredGates = rubric.gates ?? [];
  const scoredGates = score.gates ?? [];
  if (declaredGates.length > 0) {
    const expectedIds = declaredGates.map((g) => g.id);
    const gotIds = scoredGates.map((g) => g.id);
    for (const id of expectedIds) {
      if (gotIds.filter((g) => g === id).length !== 1) {
        issues.push(`gate "${id}": must be marked exactly once (got ${gotIds.filter((g) => g === id).length})`);
      }
    }
    for (const id of gotIds) {
      if (!expectedIds.includes(id)) issues.push(`gate "${id}": unknown gate id (not in rubric)`);
    }
  } else if (scoredGates.length > 0) {
    issues.push(`gates reported (${scoredGates.length}) but this station declares no rubric.gates`);
  }

  return issues;
}
