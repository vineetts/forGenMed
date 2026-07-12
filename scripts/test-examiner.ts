import assert from "node:assert";
import type { CaseRubric, ExaminerScript, PatientScript } from "../drizzle/schema";
import { evaluateMustPass } from "../src/lib/scoring";
import { mockExaminerScore } from "../src/ai/mock";
import {
  buildExaminerUserMessage,
  type TranscriptForScoring,
} from "../src/ai/prompts/examiner-system";
import { validateScoreSemantics } from "../src/ai/prompts/examiner-tool-schema";

/* Integration checks for the CR/Mx examiner scoring pipeline (step 3).
 * Ensures the mock produces a well-formed multi-phase score for the flagship
 * shape (Hx+CR+Mx+ES+GS) AND that the examiner user message surfaces the
 * probe questions[].model as the marking key for CR/Mx.                  */

const rubric: CaseRubric = {
  checklist_scale: ["Not_done", "Partially_done", "Done"],
  section_scale: ["Not_Attempted", "Poor", "Below_Expectation", "Meets_Expectation", "Above_Expectation", "Excellent"],
  has_op_ps: false,
  sections: [
    { code: "Hx", label: "History", weight: 0.6, criteria: [
      { id: "1.1", label: "Targeted history", cues: ["fever, rash"] },
      { id: "1.2", label: "Systems review", cues: ["ARF joints/chorea"] },
    ], overall_anchors: { below: "b", meets: "m", above: "a" } },
    { code: "CR", label: "Clinical reasoning", weight: 0.1, criteria: [
      { id: "2.1", label: "Identified ARF", cues: [] },
    ], overall_anchors: { below: "b", meets: "m", above: "a" } },
    { code: "Mx", label: "Management", weight: 0.3, criteria: [
      { id: "3.1", label: "Admit + Ix", cues: [] },
      { id: "3.2", label: "Antibiotic + prophylaxis", cues: [] },
    ], overall_anchors: { below: "b", meets: "m", above: "a" } },
  ],
  empathy: { code: "ES", weight: 0.1, rated_by: "examiner_inferred" },
  global: { code: "GS", weight: 0.3, scale: "0-6", half_marks: false, contributes_marks: true },
  gates: [
    { id: "G1", description: "ARF never considered", trigger: "no ARF mentioned" },
    { id: "G2", description: "No antibiotics", trigger: "no antibiotic mentioned" },
    { id: "G3", description: "No prophylaxis", trigger: "no prophylaxis mentioned" },
  ],
};

const examinerScript: ExaminerScript = {
  findings_release: "after_history",
  ground_truth_diagnosis: "Acute rheumatic fever",
  questions: [
    { q: "Diagnosis + 2 differentials?", phase: "CR", model: ["ARF", "Kawasaki", "Measles"] },
    { q: "How will you manage?", phase: "Mx", model: ["Admit", "IM benzathine penicillin", "Prophylaxis"] },
  ],
};

const patientScript: PatientScript = {
  persona: { name: "Grace", role: "mother", manner: "worried" },
  opening_line: "Thomas has been really hot for a few days",
  volunteered: ["Fever 3 days", "Rash on body"],
  if_asked: { throat: "Sore throat a few weeks ago" },
  background: { social: "Rural, crowded home" },
  never_reveal_unprompted: ["Do not name ARF"],
};

// Synthetic full-flagship transcript: patient opens, student takes history,
// findings appear, CR question + answer, Mx question + answer.
const transcript: TranscriptForScoring = [
  { turnNo: 1, phase: "Hx", role: "patient", content: patientScript.opening_line },
  { turnNo: 2, phase: "Hx", role: "student", content: "How long has the fever been going?" },
  { turnNo: 3, phase: "Hx", role: "patient", content: "3 days now" },
  { turnNo: 4, phase: "Hx", role: "student", content: "Any recent sore throat?" },
  { turnNo: 5, phase: "Hx", role: "patient", content: "Yes, a few weeks back" },
  { turnNo: 6, phase: "CR", role: "system", content: "Examination findings: apical murmur, swollen joints" },
  { turnNo: 7, phase: "CR", role: "system", content: "Diagnosis + 2 differentials?" },
  { turnNo: 8, phase: "CR", role: "student", content: "ARF is most likely, with Kawasaki and Measles as differentials" },
  { turnNo: 9, phase: "Mx", role: "system", content: "How will you manage?" },
  { turnNo: 10, phase: "Mx", role: "student", content: "Admit, ECG/echo, IM benzathine penicillin, and secondary prophylaxis" },
];

const ranPhases = ["Hx", "CR", "Mx"];
const score = mockExaminerScore(rubric, ranPhases, transcript);

// Every declared section must appear in the score (nothing skipped).
assert.deepEqual(score.sections.map((s) => s.code).sort(), ["CR", "Hx", "Mx"]);

// Every criterion is marked exactly once.
for (const s of score.sections) {
  const defSection = rubric.sections.find((d) => d.code === s.code)!;
  assert.equal(
    s.criteria.length,
    defSection.criteria.length,
    `section ${s.code} criteria count mismatch`,
  );
}

// CR/Mx sections cite the CR/Mx student turns (not Hx chat).
const crSection = score.sections.find((s) => s.code === "CR")!;
const mxSection = score.sections.find((s) => s.code === "Mx")!;
for (const c of crSection.criteria) {
  for (const t of c.evidence_turns) {
    assert.ok(t === 8, `CR criterion cites T${t}, expected T8 (the CR student answer)`);
  }
}
for (const c of mxSection.criteria) {
  for (const t of c.evidence_turns) {
    assert.ok(t === 10, `Mx criterion cites T${t}, expected T10 (the Mx student answer)`);
  }
}

// Empty-answer negative case: a fresh attempt with no student turns → all PD.
const emptyScore = mockExaminerScore(rubric, ranPhases, [
  { turnNo: 1, phase: "Hx", role: "patient", content: patientScript.opening_line },
]);
for (const s of emptyScore.sections) {
  for (const c of s.criteria) {
    assert.equal(c.mark, "Not_done", `empty transcript should give Not_done for ${s.code}/${c.id}`);
  }
  assert.equal(s.section_overall.mark, "Not_Attempted", `empty transcript section_overall should be Not_Attempted for ${s.code}`);
}
assert.equal(emptyScore.global.score, 0, "empty transcript should give the floor of this station's global scale (0 of 0-6)");

// Full semantic validation over the good score — matches what the real
// examiner would see (structure + coverage + citation integrity + gates).
const validTurnNos = new Set(transcript.map((t) => t.turnNo));
const problems = validateScoreSemantics(score, rubric, ranPhases, validTurnNos);
assert.deepEqual(problems, [], `mock score failed semantic validation: ${problems.join("; ")}`);

// Gates: a full, correct transcript should pass all three ARF gates.
assert.ok(score.gates, "score must include gate verdicts when rubric declares gates");
assert.equal(score.gates!.length, 3);
for (const g of score.gates!) {
  assert.equal(g.tripped, false, `full transcript should pass gate ${g.id}: ${g.rationale}`);
}
assert.equal(evaluateMustPass(rubric, score.gates), true, "full transcript = must-pass");

// Empty transcript: every gate trips (poor-transcript negative case, AT-EXAM).
const emptyScoreForGates = mockExaminerScore(rubric, ranPhases, [
  { turnNo: 1, phase: "Hx", role: "patient", content: patientScript.opening_line },
]);
assert.ok(emptyScoreForGates.gates?.every((g) => g.tripped), "empty transcript should trip every gate");
assert.equal(evaluateMustPass(rubric, emptyScoreForGates.gates), false, "empty transcript = must-pass FAILED");

// Semantic validation: a score missing a gate id is rejected.
const brokenScore = { ...score, gates: score.gates!.slice(0, 2) }; // drop G3
const brokenProblems = validateScoreSemantics(brokenScore, rubric, ranPhases, validTurnNos);
assert.ok(
  brokenProblems.some((p) => p.includes("G3")),
  `semantic validation must flag missing gate id, got: ${brokenProblems.join("; ")}`,
);

// buildExaminerUserMessage surfaces probe questions[].model as marking key.
const userMsg = buildExaminerUserMessage({
  caseTitle: "ARF flagship",
  candidateInstructions: "Take a history…",
  rubric,
  ranPhases,
  patientScript,
  examinerScript,
  modelAnswer: null,
  transcript,
  timeLimitMin: 8,
});
assert.ok(
  userMsg.includes("Examiner probe questions and expected content"),
  "user message missing probe-questions block",
);
assert.ok(
  userMsg.includes("[CR]") && userMsg.includes("[Mx]"),
  "user message must tag probes with their phase",
);
assert.ok(
  userMsg.includes("IM benzathine penicillin"),
  "user message must include probe model[] as marking key",
);
// The turn labels carry the phase so the LLM knows which phase each turn belongs to.
assert.ok(userMsg.includes("[T8 · CR]"), "turn labels must carry phase code");

// CR7: has_op_ps rubric → mock includes op_ps; empathy:null rubric → mock omits empathy.
const fosceRubric: CaseRubric = {
  ...rubric,
  has_op_ps: true,
  op_ps: { code: "OP_PS", label: "Overall Process/Performance", weight: 0.25, anchors: { poor: "p", below: "b", meets: "m", above: "a", excellent: "e" } },
  empathy: null,
};
const fosceScore = mockExaminerScore(fosceRubric, ranPhases, transcript);
assert.ok(fosceScore.op_ps, "mock must produce an op_ps mark when rubric.has_op_ps is true");
assert.equal(fosceScore.empathy, undefined, "mock must omit empathy when rubric.empathy is null");
const fosceProblems = validateScoreSemantics(fosceScore, fosceRubric, ranPhases, validTurnNos);
assert.deepEqual(fosceProblems, [], `FOSCE-shaped mock score failed semantic validation: ${fosceProblems.join("; ")}`);

console.log(
  "examiner scoring pipeline ✅ (mock scores [Hx,CR,Mx] with phase-aware citations · probe questions surfaced · semantic validation clean · gates pass on good transcript / trip on empty / reject missing ids · CR7 op_ps/no-empathy shapes)",
);
