import assert from "node:assert";
import { CHECKLIST_TO_NUM, SECTION_SCALE_TO_NUM, checklistUnit, sectionScaleUnit, weightedTotal, activeSections } from "../src/lib/scoring";
import type { CaseRubric, ScoredSection } from "../drizzle/schema";

/* Unit checks for IFR-EXAM-06 / D-3 / CR7 — run with: pnpm test:unit */

// CR7: two separate scales — 3-point checklist, 6-point section-scale.
assert.equal(CHECKLIST_TO_NUM.Not_done, 1);
assert.equal(CHECKLIST_TO_NUM.Done, 3);
assert.equal(checklistUnit("Not_done"), 0);
assert.equal(checklistUnit("Done"), 1);
assert.equal(checklistUnit("Partially_done"), 0.5);

assert.equal(SECTION_SCALE_TO_NUM.Not_Attempted, 1);
assert.equal(SECTION_SCALE_TO_NUM.Excellent, 6);
assert.equal(sectionScaleUnit("Not_Attempted"), 0);
assert.equal(sectionScaleUnit("Excellent"), 1);
assert.equal(sectionScaleUnit("Meets_Expectation"), 3 / 5);

const rubric: CaseRubric = {
  checklist_scale: ["Not_done", "Partially_done", "Done"],
  section_scale: ["Not_Attempted", "Poor", "Below_Expectation", "Meets_Expectation", "Above_Expectation", "Excellent"],
  has_op_ps: false,
  sections: [
    { code: "Hx", label: "History", weight: 0.6, criteria: [{ id: "1.1", label: "x", cues: [] }], overall_anchors: { below: "b", meets: "m", above: "a" } },
    { code: "CR", label: "Reasoning", weight: 0.1, criteria: [{ id: "2.1", label: "x", cues: [] }], overall_anchors: { below: "b", meets: "m", above: "a" } },
    { code: "Mx", label: "Management", weight: 0.3, criteria: [{ id: "3.1", label: "x", cues: [] }], overall_anchors: { below: "b", meets: "m", above: "a" } },
  ],
  empathy: { code: "ES", weight: 0.1, rated_by: "examiner_inferred" },
  global: { code: "GS", weight: 0.3, scale: "0-6", half_marks: false, contributes_marks: true },
};

// Only sections whose phase ran are active.
assert.deepEqual(activeSections(rubric, ["Hx"]).map((s) => s.code), ["Hx"]);
// CR1 flagship: all three sections active when all phases ran.
assert.deepEqual(
  activeSections(rubric, ["Hx", "CR", "Mx"]).map((s) => s.code),
  ["Hx", "CR", "Mx"],
);

const sections: ScoredSection[] = [
  { code: "Hx", criteria: [{ id: "1.1", mark: "Partially_done", evidence_turns: [2], missed: [], comment: "" }], section_overall: { mark: "Meets_Expectation", rationale: "" } },
];

// Meets_Expectation section (3/5), Above_Expectation empathy (4/5), GS 4 (4/6) → weighted by 0.6/0.1/0.3 over Σw=1.0
const total = weightedTotal(rubric, sections, { mark: "Above_Expectation", rationale: "", inferred: true }, { score: 4, rationale: "" }, null, ["Hx"]);
const expected = ((3 / 5) * 0.6 + (4 / 5) * 0.1 + (4 / 6) * 0.3) / (0.6 + 0.1 + 0.3);
assert.ok(Math.abs(total - expected) < 1e-9, `weightedTotal ${total} != ${expected}`);

// Perfect run normalises to exactly 1.0 regardless of weights (D-3 normalisation)
const perfect = weightedTotal(
  rubric,
  [{ code: "Hx", criteria: [], section_overall: { mark: "Excellent", rationale: "" } }],
  { mark: "Excellent", rationale: "", inferred: true },
  { score: 6, rationale: "" },
  null,
  ["Hx"]
);
assert.ok(Math.abs(perfect - 1) < 1e-9, `perfect run should be 1.0, got ${perfect}`);

// CR1 flagship: perfect [Hx,CR,Mx] run also normalises to 1.0 (all sections + ES + GS).
const flagshipSections: ScoredSection[] = ["Hx", "CR", "Mx"].map((c) => ({
  code: c,
  criteria: [],
  section_overall: { mark: "Excellent" as const, rationale: "" },
}));
const flagshipPerfect = weightedTotal(
  rubric,
  flagshipSections,
  { mark: "Excellent", rationale: "", inferred: true },
  { score: 6, rationale: "" },
  null,
  ["Hx", "CR", "Mx"],
);
assert.ok(
  Math.abs(flagshipPerfect - 1) < 1e-9,
  `flagship perfect run should be 1.0, got ${flagshipPerfect}`,
);

// Not_Attempted run (all sections + empathy Not_Attempted, GS 0) → 0. Floor endpoint.
const zeroSections: ScoredSection[] = ["Hx", "CR", "Mx"].map((c) => ({
  code: c,
  criteria: [],
  section_overall: { mark: "Not_Attempted" as const, rationale: "" },
}));
const zeroTotal = weightedTotal(
  rubric,
  zeroSections,
  { mark: "Not_Attempted", rationale: "", inferred: true },
  { score: 0, rationale: "" },
  null,
  ["Hx", "CR", "Mx"],
);
assert.ok(Math.abs(zeroTotal - 0) < 1e-9, `all-Not_Attempted/GS0 should be 0.0, got ${zeroTotal}`);

// CR7: GS excluded from the total when contributes_marks is false (FOSCE
// standard-setting-only GS) — a high global score must NOT move the total.
const fosceRubric: CaseRubric = {
  ...rubric,
  has_op_ps: true,
  op_ps: { code: "OP_PS", label: "Overall Process/Performance", weight: 0.25, anchors: { poor: "p", below: "b", meets: "m", above: "a", excellent: "e" } },
  global: { code: "GS", weight: 0.3, scale: "1-5", half_marks: false, contributes_marks: false },
};
const withHighNonContributingGlobal = weightedTotal(
  fosceRubric,
  [{ code: "Hx", criteria: [], section_overall: { mark: "Meets_Expectation", rationale: "" } }],
  null,
  { score: 5, rationale: "" }, // max of the 1-5 scale — must be excluded, not just capped
  { mark: "Meets_Expectation", rationale: "" },
  ["Hx"],
);
const withLowNonContributingGlobal = weightedTotal(
  fosceRubric,
  [{ code: "Hx", criteria: [], section_overall: { mark: "Meets_Expectation", rationale: "" } }],
  null,
  { score: 1, rationale: "" }, // min of the 1-5 scale
  { mark: "Meets_Expectation", rationale: "" },
  ["Hx"],
);
assert.ok(
  Math.abs(withHighNonContributingGlobal - withLowNonContributingGlobal) < 1e-9,
  `global score must not move the total when contributes_marks is false (got ${withHighNonContributingGlobal} vs ${withLowNonContributingGlobal})`,
);

// CR7: op_ps DOES contribute when has_op_ps is true.
const opPsExpected = ((3 / 5) * 0.6 + (3 / 5) * 0.25) / (0.6 + 0.25);
assert.ok(
  Math.abs(withHighNonContributingGlobal - opPsExpected) < 1e-9,
  `op_ps must contribute its weight to the total: ${withHighNonContributingGlobal} != ${opPsExpected}`,
);

console.log(
  "scoring math ✅ (checklist/section-scale maps · active-phase filter · D-3 normalisation · [Hx,CR,Mx] flagship · CR7 op_ps contributes / non-contributing GS excluded)",
);
