import {
  SCALE_LABELS,
  type ScaleLabel,
  type CaseRubric,
  type ScoredSection,
  type ScoredEmpathy,
  type ScoredGlobal,
  type ScoredGate,
} from "../../drizzle/schema";

/* ============================================================================
 * Scoring math lives in CODE, not in the model (DESIGN 2).
 * Students see labels + the examiner's holistic marks; the single weighted
 * number exists for analytics/trends only and is never surfaced as a %.
 * ========================================================================== */

/** PD=1 … E=7 (DESIGN 1). */
export const LABEL_TO_NUM: Record<ScaleLabel, number> = Object.fromEntries(
  SCALE_LABELS.map((l, i) => [l, i + 1])
) as Record<ScaleLabel, number>;

/** Normalise a 7-point label to [0,1]. */
export function labelUnit(mark: ScaleLabel): number {
  return (LABEL_TO_NUM[mark] - 1) / 6;
}

/** Sections whose phase actually ran — the only ones scored. */
export function activeSections(rubric: CaseRubric, ranPhases: string[]): CaseRubric["sections"] {
  const ran = new Set(ranPhases);
  return rubric.sections.filter((s) => ran.has(s.code));
}

/**
 * Weighted total per D-3: section weights sum to ≈1.0 with ES/GS sitting on
 * top, so the total is normalised by the sum of the weights actually used:
 *   Σ(part_unit × weight) / Σ(weight)   ∈ [0, 1]
 * Sections use the examiner's INDEPENDENT holistic mark (not a criteria mean).
 * GS is 0–6 → unit = score/6.
 */
export function weightedTotal(
  rubric: CaseRubric,
  sections: ScoredSection[],
  empathy: ScoredEmpathy,
  global: ScoredGlobal,
  ranPhases: string[]
): number {
  const defs = new Map(activeSections(rubric, ranPhases).map((s) => [s.code, s]));
  let num = 0;
  let den = 0;

  for (const s of sections) {
    const def = defs.get(s.code);
    if (!def) continue;
    num += labelUnit(s.section_overall.mark) * def.weight;
    den += def.weight;
  }

  num += labelUnit(empathy.mark) * rubric.empathy.weight;
  den += rubric.empathy.weight;

  num += (global.score / 6) * rubric.global.weight;
  den += rubric.global.weight;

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
