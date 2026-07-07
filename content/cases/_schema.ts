import { z } from "zod";
import { SCALE_LABELS } from "../../drizzle/schema";

/* ============================================================================
 * Zod schema for CASE_FORMAT.md — the single source of truth for how a UWA
 * OSCE case becomes a runnable, scorable case file.
 *
 * Validation philosophy (IFR-LOAD-02/-03/-04):
 *  - Structural problems FAIL LOUDLY (seed exits non-zero, names file + path).
 *  - Authoring-judgment items (weight sums, unknown phase codes) WARN — they
 *    vary across real UWA sheets and must not block seeding (D-1/D-3).
 * ========================================================================== */

/**
 * Phases the engine can walk end-to-end (CR1: the MVP flagship runs every
 * declared phase). Interaction fidelity per phase is filled in progressively
 * across the E2E build steps — the state machine walks all of them from
 * step 1; CR/Mx get their examiner-probe UI in step 2; findings-reveal + gates
 * follow. See docs/FLAGSHIP_E2E_IMPLEMENTATION_PLAN.md.
 */
export const EXECUTABLE_PHASES = ["Hx", "Ex", "Ix", "CR", "Mx"] as const;

const PersonaSchema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  manner: z.string().min(1),
});

const PatientSchema = z.object({
  persona: PersonaSchema,
  opening_line: z.string().min(1),
  volunteered: z.array(z.string().min(1)).min(1),
  if_asked: z.record(z.string().min(1)),
  background: z.record(z.string().min(1)),
  never_reveal_unprompted: z.array(z.string().min(1)).min(1),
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

const ExaminerSchema = z.object({
  findings_release: z.string().optional(),
  questions: z.array(ExaminerQuestionSchema).min(1),
  ground_truth_diagnosis: z.string().min(1),
});

export type ExaminerQuestion = z.infer<typeof ExaminerQuestionSchema>;

const ProgressionCardSchema = z.object({
  reveal: z.string().min(1),
  text: z.string().min(1),
  image: z.string().optional(),
});

const CriterionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  cues: z.array(z.string()).default([]),
});

const SectionSchema = z.object({
  code: z.string().min(1),
  label: z.string().min(1),
  weight: z.number().gt(0).lte(1),
  criteria: z.array(CriterionSchema).min(1),
  overall_anchors: z.object({
    below: z.string().min(1),
    meets: z.string().min(1),
    above: z.string().min(1),
  }),
});

const RubricSchema = z.object({
  // The scale must be EXACTLY the UWA 7-point label set, in order (IFR-LOAD-03).
  scale: z
    .array(z.enum(SCALE_LABELS))
    .length(7)
    .refine((s) => s.join(",") === SCALE_LABELS.join(","), {
      message: `rubric.scale must be exactly [${SCALE_LABELS.join(", ")}] in order`,
    }),
  sections: z.array(SectionSchema).min(1),
  empathy: z.object({
    code: z.string().min(1),
    weight: z.number().gt(0).lte(1),
    rated_by: z.string().min(1),
  }),
  global: z.object({
    code: z.string().min(1),
    weight: z.number().gt(0).lte(1),
    scale: z.string().min(1),
    half_marks: z.boolean(),
  }),
  gates: z
    .array(z.object({ id: z.string(), description: z.string(), trigger: z.string() }))
    .optional(),
});

export const CaseFileSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "id must be a lowercase slug"),
  title: z.string().min(1),
  specialty: z.string().min(1),
  difficulty: z.string().min(1),
  time_limit_min: z.number().int().positive(),
  setting: z.string().min(1),
  interaction: z.string().min(1),
  station_phases: z.array(z.string().min(1)).min(1),
  candidate_instructions: z.string().min(1),
  patient: PatientSchema,
  examiner: ExaminerSchema,
  progression_cards: z.record(ProgressionCardSchema).optional(),
  rubric: RubricSchema,
  model_answer: z.record(z.string().min(1)).optional(),
  disclaimer: z.string().min(1),
  provenance: z.enum(["authentic-uwa", "ai-generated"]).default("authentic-uwa"),
});

export type CaseFile = z.infer<typeof CaseFileSchema>;

/** Authoring lints — warnings, not failures (D-1 / D-3 in the plan). */
export function lintCase(c: CaseFile): string[] {
  const warnings: string[] = [];

  const sectionSum = c.rubric.sections.reduce((a, s) => a + s.weight, 0);
  if (sectionSum < 0.9 || sectionSum > 1.1) {
    warnings.push(
      `rubric section weights sum to ${sectionSum.toFixed(2)} (expected ≈1.00; ES/GS sit on top per D-3)`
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

  const ids = c.rubric.sections.flatMap((s) => s.criteria.map((cr) => cr.id));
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

  return warnings;
}
