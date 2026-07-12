import assert from "node:assert";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { CaseFileSchema, lintCase } from "../content/cases/_schema";
import { firstPhase, nextPhase, questionsForPhase, runnablePhases } from "../src/server/phase";
import type { ExaminerScript } from "../drizzle/schema";

/* Integration checks for the CR1 flagship case (Aboriginal Health / ARF).
 * Reads the ACTUAL YAML on disk and asserts everything the Hx→CR→Mx walk
 * needs is authored — validating the "content is ready" half of the E2E
 * flagship gate that the Playwright acceptance walkthrough exercises live.
 *
 * If this test fails, the acceptance-gate walkthrough WILL fail — but we
 * catch it here in CI without needing a running app.                        */

const raw = readFileSync("content/cases/uwa-abhealth-arf/case.yaml", "utf8");
const parsed = CaseFileSchema.parse(parse(raw));

// --- Phase machine + interaction models ---
assert.deepEqual(
  parsed.station_phases,
  ["Hx", "CR", "Mx"],
  "flagship declares [Hx, CR, Mx] end-to-end",
);
assert.deepEqual(runnablePhases(parsed.station_phases), ["Hx", "CR", "Mx"]);
assert.equal(firstPhase(parsed.station_phases), "Hx");
assert.equal(nextPhase(parsed.station_phases, "Hx"), "CR");
assert.equal(nextPhase(parsed.station_phases, "CR"), "Mx");
assert.equal(nextPhase(parsed.station_phases, "Mx"), null, "Mx → terminal → SCORING");

// --- Hx → findings-reveal at the boundary ---
const findings = parsed.progression_cards?.examination_findings;
assert.ok(findings, "flagship must author examination_findings for the Hx boundary");
assert.equal(findings!.reveal, "after_history", "reveal semantic drives the injection (human-readable)");
assert.equal(findings!.after_phase, "Hx", "after_phase drives the actual injection trigger (CR6/CR7)");
assert.ok(findings!.content.length > 20, "findings content must be substantive");

// --- CR / Mx probe questions with model[] marking key ---
const examinerScript: ExaminerScript = parsed.examiner;
const crQs = questionsForPhase(examinerScript, "CR");
const mxQs = questionsForPhase(examinerScript, "Mx");
assert.equal(crQs.length, 1, "CR phase must have exactly one authored probe");
assert.equal(mxQs.length, 1, "Mx phase must have exactly one authored probe");
assert.ok(/diagnos/i.test(crQs[0].q), "CR probe is the diagnosis/differentials question");
assert.ok(/manage/i.test(mxQs[0].q), "Mx probe is the management question");
assert.ok(crQs[0].model.length >= 3, "CR model[] must list ≥3 differentials");
assert.ok(mxQs[0].model.length >= 3, "Mx model[] must list ≥3 management steps");

// --- Rubric: all three sections + weights + gates + ES + GS ---
const codes = parsed.rubric.sections.map((s) => s.code);
assert.deepEqual(codes, ["Hx", "CR", "Mx"], "rubric sections match declared phases");
const weightSum = parsed.rubric.sections.reduce((a, s) => a + s.weight, 0);
assert.ok(
  Math.abs(weightSum - 1.0) < 1e-6,
  `section weights must sum to 1.0 (got ${weightSum})`,
);
assert.ok(parsed.rubric.empathy, "flagship must declare empathy (it has a simulated patient)");
assert.equal(parsed.rubric.empathy!.weight, 0.1);
assert.equal(parsed.rubric.global.weight, 0.3);
assert.equal(parsed.rubric.global.half_marks, false);
assert.equal(parsed.rubric.global.scale, "0-6");
assert.equal(parsed.rubric.global.contributes_marks, true, "classic-sheet GS adds to the weighted total (CR7)");

// --- CR7: two-scale rubric model, not the old flat 7-point ladder ---
assert.deepEqual(parsed.rubric.checklist_scale, ["Not_done", "Partially_done", "Done"]);
assert.deepEqual(
  parsed.rubric.section_scale,
  ["Not_Attempted", "Poor", "Below_Expectation", "Meets_Expectation", "Above_Expectation", "Excellent"],
);
assert.equal(parsed.rubric.has_op_ps, false, "the classic-sheet flagship has no OP/PS section");

// Gates (BD-3): the ARF flagship must ship 3 gates for AT-EXAM negative case.
assert.ok(parsed.rubric.gates, "flagship must declare must-pass gates");
assert.equal(parsed.rubric.gates!.length, 3);
const gateIds = parsed.rubric.gates!.map((g) => g.id).sort();
assert.deepEqual(gateIds, ["G1", "G2", "G3"]);

// --- Lints run clean except the known, tracked pending-review gap (BD-40) ---
const warnings = lintCase(parsed);
assert.deepEqual(
  warnings,
  ["provenance.reviewed_by is empty — this case has not had clinician sign-off (see BD-40)"],
  `flagship should only warn about pending clinician sign-off, got: ${warnings.join("; ")}`,
);

// --- Provenance stamped (CR6: structured object, not a flat enum) ---
assert.equal(parsed.provenance.type, "authentic-uwa");
assert.ok(typeof parsed.provenance.reviewed_by === "string", "provenance.reviewed_by must be present (even if empty pending sign-off)");

// --- Model answer covers all three phase sections ---
assert.ok(parsed.model_answer, "flagship needs a model_answer worked example");
const modelKeys = Object.keys(parsed.model_answer!);
for (const k of ["history", "reasoning", "management"]) {
  assert.ok(modelKeys.includes(k), `model_answer must cover "${k}"`);
}

console.log(
  "flagship content ✅ (station_phases · findings after_history · CR + Mx probes with model[] · 3-section rubric + ES + GS + 3 gates · lints clean)",
);
