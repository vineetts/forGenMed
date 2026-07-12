import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { CHECKLIST_LABELS, SECTION_SCALE_LABELS, type CaseRubric } from "../../../drizzle/schema";
import { parseScaleRange } from "../../lib/scoring";
import { zodToJsonSchema } from "./zod-to-json";

/* ============================================================================
 * DESIGN 2 — the `submit_score` tool contract, exactly.
 * Three INDEPENDENT levels: per-criterion checklist marks, per-section
 * holistic marks, and a global impression. Divergence between them is
 * signal, not error.
 *
 * CR7 (2026-07-11): two separate mark scales, not one flat 7-point ladder.
 *  - ChecklistMarkSchema (3-point): per-criterion items only.
 *  - SectionScaleMarkSchema (6-point): section_overall, empathy, op_ps.
 * ========================================================================== */

const ChecklistMarkSchema = z.enum(CHECKLIST_LABELS);
const SectionScaleMarkSchema = z.enum(SECTION_SCALE_LABELS);

export const CriterionVerdictSchema = z.object({
  id: z.string().describe("The rubric criterion id, e.g. '1.1'. Every active criterion (including sub_items) must appear exactly once."),
  mark: ChecklistMarkSchema.describe("One of the 3 checklist labels: Not_done, Partially_done, Done."),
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
    mark: SectionScaleMarkSchema.describe(
      "Your INDEPENDENT holistic judgement of the whole section against its poor/below/meets/above/excellent anchors — NOT an average or count of the criteria. Use Not_Attempted only if the candidate never reached this section at all."
    ),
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
  // Optional: stations with no simulated patient (CR6) have nothing to
  // infer empathy from — omit entirely rather than fabricate a mark.
  empathy: z
    .object({
      mark: SectionScaleMarkSchema,
      rationale: z.string().describe("Inferred from the transcript's tone and patient-centredness."),
    })
    .optional(),
  // Optional: present only when the station's rubric declares has_op_ps.
  op_ps: z
    .object({
      mark: SectionScaleMarkSchema,
      rationale: z.string().describe("Your independent Overall Process/Performance judgement — safe-to-progress framing, per the rubric's op_ps anchors."),
    })
    .optional(),
  global: z.object({
    score: z
      .number()
      .int()
      .min(0)
      .max(10)
      .describe("Whole-number overall impression on THIS station's global scale (see the rubric's global.scale, e.g. '0-6' or '1-5') — no half marks. Independent — not computed from anything."),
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
    "Submit the OSCE examiner assessment: per-criterion checklist marks with transcript-turn evidence, an independent holistic mark per section, an inferred empathy mark (if a patient was simulated), an Overall Process/Performance mark (if the station declares one), an independent global score, and 2–3 coaching points.",
  input_schema: zodToJsonSchema(SubmitScoreSchema) as Anthropic.Tool.InputSchema,
};

/* ---- Post-parse semantic validation (IFR-EXAM-04) ---- */

export type SemanticIssue = string;

/** Flattens a criterion and its sub_items into the ids the examiner must mark. */
function activeCriterionIds(criteria: CaseRubric["sections"][number]["criteria"]): string[] {
  return criteria.flatMap((c) => [c.id, ...(c.sub_items ?? []).map((s) => s.id)]);
}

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
    const expectedIds = activeCriterionIds(def.criteria);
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

  if (rubric.empathy && !score.empathy) {
    issues.push(`rubric declares empathy but no empathy mark was submitted`);
  }
  if (!rubric.empathy && score.empathy) {
    issues.push(`empathy was scored but this station's rubric has no empathy (no simulated patient)`);
  }

  if (rubric.has_op_ps && !score.op_ps) {
    issues.push(`rubric declares has_op_ps but no op_ps mark was submitted`);
  }
  if (!rubric.has_op_ps && score.op_ps) {
    issues.push(`op_ps was scored but this station's rubric does not declare has_op_ps`);
  }

  if (rubric.global.half_marks === false && !Number.isInteger(score.global.score)) {
    issues.push(`global score must be a whole number (no half marks)`);
  }
  const [gMin, gMax] = parseScaleRange(rubric.global.scale);
  if (score.global.score < gMin || score.global.score > gMax) {
    issues.push(`global score ${score.global.score} is outside this station's scale (${rubric.global.scale})`);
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
