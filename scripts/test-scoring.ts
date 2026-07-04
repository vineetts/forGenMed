import assert from "node:assert";
import { LABEL_TO_NUM, labelUnit, weightedTotal, activeSections } from "../src/lib/scoring";
import type { CaseRubric, ScoredSection } from "../drizzle/schema";

/* Unit checks for IFR-EXAM-06 / D-3 — run with: pnpm test:unit */

// 7-point mapping (DESIGN 1)
assert.equal(LABEL_TO_NUM.PD, 1);
assert.equal(LABEL_TO_NUM.E, 7);
assert.equal(labelUnit("PD"), 0);
assert.equal(labelUnit("E"), 1);
assert.equal(labelUnit("ME"), 4 / 6);

const rubric: CaseRubric = {
  scale: ["PD", "D", "P", "BE", "ME", "AE", "E"],
  sections: [
    { code: "Hx", label: "History", weight: 0.6, criteria: [{ id: "1.1", label: "x", cues: [] }], overall_anchors: { below: "b", meets: "m", above: "a" } },
    { code: "CR", label: "Reasoning", weight: 0.1, criteria: [{ id: "2.1", label: "x", cues: [] }], overall_anchors: { below: "b", meets: "m", above: "a" } },
    { code: "Mx", label: "Management", weight: 0.3, criteria: [{ id: "3.1", label: "x", cues: [] }], overall_anchors: { below: "b", meets: "m", above: "a" } },
  ],
  empathy: { code: "ES", weight: 0.1, rated_by: "examiner_inferred" },
  global: { code: "GS", weight: 0.3, scale: "0-6", half_marks: false },
};

// Only sections whose phase ran are active.
assert.deepEqual(activeSections(rubric, ["Hx"]).map((s) => s.code), ["Hx"]);
// CR1 flagship: all three sections active when all phases ran.
assert.deepEqual(
  activeSections(rubric, ["Hx", "CR", "Mx"]).map((s) => s.code),
  ["Hx", "CR", "Mx"],
);

const sections: ScoredSection[] = [
  { code: "Hx", criteria: [{ id: "1.1", mark: "ME", evidence_turns: [2], missed: [], comment: "" }], section_overall: { mark: "ME", rationale: "" } },
];

// ME section (4/6), AE empathy (5/6), GS 4 (4/6) → weighted by 0.6/0.1/0.3 over Σw=1.0
const total = weightedTotal(rubric, sections, { mark: "AE", rationale: "", inferred: true }, { score: 4, rationale: "" }, ["Hx"]);
const expected = ((4 / 6) * 0.6 + (5 / 6) * 0.1 + (4 / 6) * 0.3) / (0.6 + 0.1 + 0.3);
assert.ok(Math.abs(total - expected) < 1e-9, `weightedTotal ${total} != ${expected}`);

// Perfect run normalises to exactly 1.0 regardless of weights (D-3 normalisation)
const perfect = weightedTotal(
  rubric,
  [{ code: "Hx", criteria: [], section_overall: { mark: "E", rationale: "" } }],
  { mark: "E", rationale: "", inferred: true },
  { score: 6, rationale: "" },
  ["Hx"]
);
assert.ok(Math.abs(perfect - 1) < 1e-9, `perfect run should be 1.0, got ${perfect}`);

// CR1 flagship: perfect [Hx,CR,Mx] run also normalises to 1.0 (all sections + ES + GS).
const flagshipSections: ScoredSection[] = ["Hx", "CR", "Mx"].map((c) => ({
  code: c,
  criteria: [],
  section_overall: { mark: "E" as const, rationale: "" },
}));
const flagshipPerfect = weightedTotal(
  rubric,
  flagshipSections,
  { mark: "E", rationale: "", inferred: true },
  { score: 6, rationale: "" },
  ["Hx", "CR", "Mx"],
);
assert.ok(
  Math.abs(flagshipPerfect - 1) < 1e-9,
  `flagship perfect run should be 1.0, got ${flagshipPerfect}`,
);

// Poor run (all PD, GS 0) → 0. Both sanity endpoints hit.
const zeroSections: ScoredSection[] = ["Hx", "CR", "Mx"].map((c) => ({
  code: c,
  criteria: [],
  section_overall: { mark: "PD" as const, rationale: "" },
}));
const zeroTotal = weightedTotal(
  rubric,
  zeroSections,
  { mark: "PD", rationale: "", inferred: true },
  { score: 0, rationale: "" },
  ["Hx", "CR", "Mx"],
);
assert.ok(Math.abs(zeroTotal - 0) < 1e-9, `all-PD/GS0 should be 0.0, got ${zeroTotal}`);

console.log("scoring math ✅ (label map · active-phase filter · D-3 normalisation · [Hx,CR,Mx] flagship)");
