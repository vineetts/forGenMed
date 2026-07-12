import {
  CHECKLIST_LABELS,
  SECTION_SCALE_LABELS,
  type ChecklistLabel,
  type SectionScaleLabel,
  type CaseRubric,
  type ScoredSection,
  type ScoredEmpathy,
  type ScoredGlobal,
  type ScoredGate,
  type ScoredOpPs,
} from "../../drizzle/schema";

/* ============================================================================
 * Scoring math lives in CODE, not in the model (DESIGN 2).
 * Students see labels + the examiner's holistic marks; the single weighted
 * number exists for analytics/trends only and is never surfaced as a %.
 *
 * CR7 (2026-07-11): TWO separate scales, not one flat 7-point ladder —
 *  - checklist_scale (3-point): per-criterion items only.
 *  - section_scale (6-point): section_overall, empathy, op_ps — all holistic
 *    judgements, never derived from the criteria.
 * Mixing these was the pre-CR7 defect (one enum drove both).
 * ========================================================================== */

/** Not_done=1 · Partially_done=2 · Done=3. */
export const CHECKLIST_TO_NUM: Record<ChecklistLabel, number> = Object.fromEntries(
  CHECKLIST_LABELS.map((l, i) => [l, i + 1])
) as Record<ChecklistLabel, number>;

/** Not_Attempted=1 · Poor=2 · Below_Expectation=3 · Meets_Expectation=4 · Above_Expectation=5 · Excellent=6. */
export const SECTION_SCALE_TO_NUM: Record<SectionScaleLabel, number> = Object.fromEntries(
  SECTION_SCALE_LABELS.map((l, i) => [l, i + 1])
) as Record<SectionScaleLabel, number>;

/** Normalise a checklist mark to [0,1]. */
export function checklistUnit(mark: ChecklistLabel): number {
  return (CHECKLIST_TO_NUM[mark] - 1) / (CHECKLIST_LABELS.length - 1);
}

/** Normalise a section-scale (holistic) mark to [0,1]. */
export function sectionScaleUnit(mark: SectionScaleLabel): number {
  return (SECTION_SCALE_TO_NUM[mark] - 1) / (SECTION_SCALE_LABELS.length - 1);
}

/** Parse a "min-max" scale descriptor (e.g. "0-6", "1-5"). Falls back to 0–6. */
export function parseScaleRange(scale: string): [number, number] {
  const m = scale.match(/^(-?\d+)\s*-\s*(-?\d+)$/);
  if (!m) return [0, 6];
  return [Number(m[1]), Number(m[2])];
}

/** Sections whose phase actually ran — the only ones scored. */
export function activeSections(rubric: CaseRubric, ranPhases: string[]): CaseRubric["sections"] {
  const ran = new Set(ranPhases);
  return rubric.sections.filter((s) => ran.has(s.code));
}

/**
 * Weighted total per D-3: section weights sum to ≈1.0 with ES/op_ps/GS
 * sitting on top, so the total is normalised by the sum of the weights
 * actually used:
 *   Σ(part_unit × weight) / Σ(weight)   ∈ [0, 1]
 * Sections use the examiner's INDEPENDENT holistic section_overall mark
 * (not a criteria mean). Empathy and op_ps are holistic marks too.
 * GS is included ONLY when rubric.global.contributes_marks is true (CR7:
 * FOSCE's standard-setting-only GS must never be summed into the score).
 */
export function weightedTotal(
  rubric: CaseRubric,
  sections: ScoredSection[],
  empathy: ScoredEmpathy | null,
  global: ScoredGlobal,
  opPs: ScoredOpPs | null,
  ranPhases: string[]
): number {
  const defs = new Map(activeSections(rubric, ranPhases).map((s) => [s.code, s]));
  let num = 0;
  let den = 0;

  for (const s of sections) {
    const def = defs.get(s.code);
    if (!def) continue;
    num += sectionScaleUnit(s.section_overall.mark) * def.weight;
    den += def.weight;
  }

  if (rubric.empathy && empathy) {
    num += sectionScaleUnit(empathy.mark) * rubric.empathy.weight;
    den += rubric.empathy.weight;
  }

  if (rubric.has_op_ps && rubric.op_ps && opPs) {
    num += sectionScaleUnit(opPs.mark) * rubric.op_ps.weight;
    den += rubric.op_ps.weight;
  }

  if (rubric.global.contributes_marks && rubric.global.weight) {
    const [min, max] = parseScaleRange(rubric.global.scale);
    num += ((global.score - min) / (max - min)) * rubric.global.weight;
    den += rubric.global.weight;
  }

  return den === 0 ? 0 : num / den;
}

/**
 * Must-pass outcome (BD-3): a station fails if ANY declared gate tripped.
 * Returned outcome is `null` when the rubric declares no gates OR the
 * examiner didn't produce gate verdicts (older attempt / mock without gates).
 */
export function evaluateMustPass(
  rubric: CaseRubric,
  gates: ScoredGate[] | null | undefined,
): boolean | null {
  const declared = rubric.gates ?? [];
  if (declared.length === 0) return null;
  if (!gates || gates.length === 0) return null;
  return !gates.some((g) => g.tripped); // true = passed, false = failed
}
