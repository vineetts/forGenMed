import { z } from "zod";
import { CHECKLIST_LABELS, SECTION_SCALE_LABELS } from "../../drizzle/schema";

/* ============================================================================
 * Zod schema for CASE_FORMAT.md — the single source of truth for how a UWA
 * OSCE case becomes a runnable, scorable case file.
 *
 * Validation philosophy (IFR-LOAD-02/-03/-04):
 *  - Structural problems FAIL LOUDLY (seed exits non-zero, names file + path).
 *  - Authoring-judgment items (weight sums, unknown phase codes) WARN — they
 *    vary across real UWA sheets and must not block seeding (D-1/D-3).
 *
 * CR7 (2026-07-11): rubric marks are TWO separate scales, not one flat
 * 7-point ladder — see drizzle/schema.ts for the full rationale. This file
 * validates case YAML against that unified model.
 * ========================================================================== */

/**
 * Phases the engine can walk end-to-end (CR1: the MVP flagship runs every
 * declared phase). CR6/CR7 extend the original Hx/Ex/Ix/CR/Mx set with the
 * phase codes the 10 follow-on UWA cases actually use: CS (consulting
 * skills / counselling), Mx2 (a second, distinct management task), CS2 (a
 * second communication-focused section), Ix1/Ix2 (split investigation
 * request vs. investigation interpretation, e.g. the Surgery FOSCE case).
 */
export const EXECUTABLE_PHASES = ["Hx", "Ex", "Ix", "Ix1", "Ix2", "CR", "Mx", "Mx2", "CS", "CS2"] as const;

const PersonaSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  manner: z.string().min(1),
});

const PatientSchema = z.object({
  persona: PersonaSchema,
  opening_line: z.string().min(1),
  volunteered: z.array(z.string().min(1)),
  if_asked: z.record(z.string().min(1)),
  background: z.record(z.string().min(1)),
  never_reveal_unprompted: z.array(z.string().min(1)),
  // FOSCE counselling stations script things the patient proactively asks —
  // authored inconsistently across source sheets as either a plain list or
  // a named record; both are kept verbatim rather than forcing a rewrite.
  patient_questions: z.union([z.array(z.string().min(1)), z.record(z.string().min(1))]).optional(),
});

const ExaminerQuestionSchema = z.object({
  q: z.string().min(1),
  model: z.array(z.string().min(1)).min(1),
  /**
   * Optional phase code (e.g. "CR", "Mx") this question belongs to. When
   * present, the runner surfaces the question only while `attempts.current_phase`
   * equals this value. When absent, the question is unphased (legacy /
   * whole-station examiner Q&A); the runner treats it as trailing content.
   */
  phase: z.string().min(1).optional(),
});

const ExaminerPromptSchema = z.object({
  trigger: z.string().min(1),
  prompt: z.string().min(1),
});

const ExaminerSchema = z.object({
  findings_release: z.string().min(1).nullable().optional(),
  // Some FOSCE counselling stations script zero probe questions — every
  // scoreable moment comes from the free-flowing patient/registrar chat.
  questions: z.array(ExaminerQuestionSchema).default([]),
  ground_truth_diagnosis: z.string().min(1).optional(),
  examiner_role: z.string().min(1).optional(),
  nurse_role: z.string().min(1).optional(),
  scoring_note: z.string().min(1).optional(),
  prompts: z.array(ExaminerPromptSchema).optional(),
});

export type ExaminerQuestion = z.infer<typeof ExaminerQuestionSchema>;

const ProgressionCardImageSchema = z.object({
  path: z.string().min(1),
  label: z.string().min(1),
});

const ProgressionCardSchema = z.object({
  reveal: z.string().min(1),
  content: z.string().min(1),
  image: z.string().optional(),
  images: z.array(ProgressionCardImageSchema).optional(),
  // Phase-boundary trigger: fires as a system turn when the student leaves
  // this phase. Mutually exclusive with at_start in practice, not enforced.
  after_phase: z.string().min(1).optional(),
  at_start: z.boolean().optional(),
});

/** One rubric checklist item, recursing one level for FOSCE sub-items
 *  (e.g. "1.2.1" nested under "1.2") — source sheets never nest deeper, but
 *  the type is self-referential so a third level would still validate. */
type CriterionShape = {
  id: string;
  label: string;
  cues: string[];
  scoring?: string;
  above_expectation?: boolean;
  critical?: boolean;
  sub_items?: CriterionShape[];
};

const BaseCriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  cues: z.array(z.string()).default([]),
  // Always "checklist" in source content today — carried through as data,
  // not branched on (the checklist/section-overall split IS the schema).
  scoring: z.string().optional(),
  above_expectation: z.boolean().optional(),
  critical: z.boolean().optional(),
});

// 3rd type param (Input) is loosened to `unknown`: cues has a `.default([])`
// so the schema's real input type diverges from its output type, and Zod's
// recursive-schema pattern doesn't need input-side precision here anyway.
const CriterionSchema: z.ZodType<CriterionShape, z.ZodTypeDef, unknown> = BaseCriterionSchema.extend({
  sub_items: z.lazy(() => z.array(CriterionSchema)).optional(),
});

const OverallAnchorsSchema = z.object({
  poor: z.string().min(1).optional(),
  below: z.string().min(1),
  meets: z.string().min(1),
  above: z.string().min(1),
  excellent: z.string().min(1).optional(),
});

const SectionSchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
  weight: z.number().gt(0).lte(1),
  criteria: z.array(CriterionSchema).min(1),
  overall_anchors: OverallAnchorsSchema,
});

const OpPsSchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
  weight: z.number().gt(0).lte(1),
  anchors: z.object({
    poor: z.string().min(1),
    below: z.string().min(1),
    meets: z.string().min(1),
    above: z.string().min(1),
    excellent: z.string().min(1),
  }),
});

const GateSchema = z.object({
  id: z.string().min(1),
  description: z.string().min(1),
  trigger: z.string().min(1),
  critical: z.boolean().optional(),
});

const RubricSchema = z
  .object({
    // Per-criterion checklist mark set — EXACTLY the CR7 3-value set, in
    // order (IFR-LOAD-03). Every case declares it explicitly (redundant
    // with the global constant by design — same convention as the old
    // `scale` field it replaces) so a case file is self-describing.
    checklist_scale: z
      .array(z.enum(CHECKLIST_LABELS))
      .length(CHECKLIST_LABELS.length)
      .refine((s) => s.join(",") === CHECKLIST_LABELS.join(","), {
        message: `rubric.checklist_scale must be exactly [${CHECKLIST_LABELS.join(", ")}] in order`,
      }),
    // Section-overall / empathy / op_ps holistic mark set — the CR7 6-value
    // set (includes Not_Attempted, real FOSCE content), in order.
    section_scale: z
      .array(z.enum(SECTION_SCALE_LABELS))
      .length(SECTION_SCALE_LABELS.length)
      .refine((s) => s.join(",") === SECTION_SCALE_LABELS.join(","), {
        message: `rubric.section_scale must be exactly [${SECTION_SCALE_LABELS.join(", ")}] in order`,
      }),
    has_op_ps: z.boolean(),
    op_ps: OpPsSchema.optional(),
    sections: z.array(SectionSchema).min(1),
    // Nullable: no-patient stations (CR6, e.g. the Surgery FOSCE case) score
    // no empathy at all — not "empathy with no weight", genuinely absent.
    empathy: z
      .object({
        code: z.string().min(1),
        weight: z.number().gt(0).lte(1),
        rated_by: z.string().min(1),
      })
      .nullable(),
    global: z.object({
      code: z.string().min(1),
      // Nullable: FOSCE's GS is standard-setting only (contributes_marks
      // false) and some sheets leave weight blank in that case.
      weight: z.number().gt(0).lte(1).nullable(),
      scale: z.string().min(1),
      half_marks: z.boolean(),
      // Classic sheets: GS (0-6) adds to the weighted total. FOSCE sheets:
      // GS (1-5) is a borderline-regression standard-setting judgement only
      // and must NOT be summed into the score (CR7).
      contributes_marks: z.boolean(),
      purpose: z.string().optional(),
      anchors: z.record(z.string()).optional(),
    }),
    gates: z.array(GateSchema).optional(),
  })
  .refine((r) => r.has_op_ps === (r.op_ps !== undefined), {
    message: "rubric.has_op_ps must agree with whether rubric.op_ps is present",
  });

export const CaseFileSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "id must be a lowercase slug"),
  title: z.string().min(1),
  specialty: z.string().min(1),
  body_system: z.string().min(1).optional(),
  difficulty: z.string().min(1),
  // Year the source sheet is from, where known. Null/absent for undated sheets.
  year: z.string().min(1).nullable().optional(),
  time_limit_min: z.number().int().positive(),
  setting: z.string().min(1),
  interaction: z.string().min(1),
  station_phases: z.array(z.string().min(1)).min(1),
  candidate_instructions: z.string().min(1),
  // Nullable: examiner-roleplay-as-registrar stations (CR6) have no
  // simulated patient at all.
  patient: PatientSchema.nullable(),
  examiner: ExaminerSchema,
  progression_cards: z.record(ProgressionCardSchema).optional(),
  rubric: RubricSchema,
  model_answer: z.record(z.string().min(1)).optional(),
  disclaimer: z.string().min(1),
  // CR6: structured provenance (was a flat "authentic-uwa" | "ai-generated"
  // enum) — carries the authoring audit trail so reviewed_by can be tracked.
  provenance: z.object({
    type: z.enum(["authentic-uwa", "ai-generated"]),
    source: z.string().min(1).optional(),
    authenticity_notes: z.string().min(1).optional(),
    reviewed_by: z.string(),
  }),
});

export type CaseFile = z.infer<typeof CaseFileSchema>;

/** Authoring lints — warnings, not failures (D-1 / D-3 in the plan). */
export function lintCase(c: CaseFile): string[] {
  const warnings: string[] = [];

  // Classic and FOSCE sheets use different weighting conventions (verified
  // against real UWA content, not just CR7's worked example): a classic
  // sheet's SECTIONS ALONE sum to ~1.00, with Empathy/Global sitting on top
  // (D-3 normalisation handles the rest). A FOSCE sheet's sections + op_ps +
  // empathy sum to ~1.00 together (Global there is standard-setting only —
  // contributes_marks: false — and is correctly excluded either way).
  const sectionSum = c.rubric.sections.reduce((a, s) => a + s.weight, 0);
  const opPsWeight = c.rubric.has_op_ps ? (c.rubric.op_ps?.weight ?? 0) : 0;
  const empathyWeight = c.rubric.empathy?.weight ?? 0;
  const total = c.rubric.has_op_ps ? sectionSum + opPsWeight + empathyWeight : sectionSum;
  if (total < 0.9 || total > 1.1) {
    warnings.push(
      c.rubric.has_op_ps
        ? `rubric weights (sections + op_ps + empathy) sum to ${total.toFixed(2)} (expected ≈1.00)`
        : `rubric section weights sum to ${total.toFixed(2)} (expected ≈1.00; ES/GS sit on top per D-3)`
    );
  }

  const sectionCodes = new Set(c.rubric.sections.map((s) => s.code));
  for (const phase of c.station_phases) {
    if (!sectionCodes.has(phase)) {
      warnings.push(`station_phases includes "${phase}" but the rubric has no matching section`);
    }
  }

  const executable = c.station_phases.filter((p) =>
    (EXECUTABLE_PHASES as readonly string[]).includes(p)
  );
  if (executable.length === 0) {
    warnings.push(
      `no executable phase in station_phases (${c.station_phases.join(", ")}) — engine executes [${EXECUTABLE_PHASES.join(", ")}]; this case cannot be started`
    );
  }

  const allCriteria = c.rubric.sections.flatMap((s) => s.criteria.flatMap((cr) => [cr, ...(cr.sub_items ?? [])]));
  const ids = allCriteria.map((cr) => cr.id);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) warnings.push(`duplicate criterion ids: ${[...new Set(dupes)].join(", ")}`);

  // A probe question whose phase isn't declared is silently never asked.
  for (const q of c.examiner.questions) {
    if (q.phase && !c.station_phases.includes(q.phase)) {
      warnings.push(
        `examiner question "${q.q.slice(0, 40)}…" targets phase "${q.phase}" which is not in station_phases — it will never be shown`,
      );
    }
  }

  if (c.patient === null && c.rubric.empathy !== null) {
    warnings.push(`patient is null (no simulated patient) but rubric.empathy is not null — empathy can never be rated`);
  }
  if (c.patient === null && c.station_phases.includes("Hx")) {
    warnings.push(`patient is null (no simulated patient) but station_phases includes "Hx" — the history phase has nobody to interview`);
  }

  if (c.provenance.reviewed_by.trim() === "") {
    warnings.push(`provenance.reviewed_by is empty — this case has not had clinician sign-off (see BD-40)`);
  }

  return warnings;
}
