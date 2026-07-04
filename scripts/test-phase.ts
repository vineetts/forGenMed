import assert from "node:assert";
import { EXECUTABLE_PHASES } from "../content/cases/_schema";
import type { ExaminerScript } from "../drizzle/schema";
import { firstPhase, nextPhase, questionsForPhase, runnablePhases } from "../src/server/phase";

/* Unit checks for the phase state machine (DESIGN 4) — pnpm test:unit.
 * Verifies: CR1 widened the executable set so the flagship [Hx,CR,Mx] walks
 * end-to-end, and terminal nextPhase() returns null (→ SCORING).            */

// CR1: engine executes every phase in DESIGN 4's table, not just Hx.
for (const p of ["Hx", "Ex", "Ix", "CR", "Mx"]) {
  assert.ok(
    (EXECUTABLE_PHASES as readonly string[]).includes(p),
    `EXECUTABLE_PHASES missing "${p}"`,
  );
}

// Flagship (Aboriginal Health): declared [Hx, CR, Mx] should all be runnable.
const flagship = ["Hx", "CR", "Mx"];
assert.deepEqual(runnablePhases(flagship), ["Hx", "CR", "Mx"]);
assert.equal(firstPhase(flagship), "Hx");
assert.equal(nextPhase(flagship, "Hx"), "CR");
assert.equal(nextPhase(flagship, "CR"), "Mx");
assert.equal(nextPhase(flagship, "Mx"), null, "Terminal phase must return null → SCORING");

// A case declaring an unknown phase code silently skips it (D-1 resolution).
const withUnknown = ["Hx", "XX", "Mx"];
assert.deepEqual(runnablePhases(withUnknown), ["Hx", "Mx"]);
assert.equal(nextPhase(withUnknown, "Hx"), "Mx");

// nextPhase on a stale/unknown current returns null (caller falls through).
assert.equal(nextPhase(flagship, "not-a-phase"), null);

// A case with only Hx (a historical config) still walks and terminates cleanly.
assert.deepEqual(runnablePhases(["Hx"]), ["Hx"]);
assert.equal(firstPhase(["Hx"]), "Hx");
assert.equal(nextPhase(["Hx"], "Hx"), null);

// --- questionsForPhase — BD-1 scripted examiner-probe routing ---
const script: ExaminerScript = {
  findings_release: "after_history",
  ground_truth_diagnosis: "ARF",
  questions: [
    { q: "Most likely diagnosis + 2 differentials?", phase: "CR", model: ["ARF"] },
    { q: "This is likely ARF — how will you manage?", phase: "Mx", model: ["Admit"] },
    { q: "A trailing wrap-up (unphased legacy)", model: ["end"] },
  ],
};
assert.deepEqual(
  questionsForPhase(script, "CR").map((q) => q.q),
  ["Most likely diagnosis + 2 differentials?"],
);
assert.deepEqual(
  questionsForPhase(script, "Mx").map((q) => q.q),
  ["This is likely ARF — how will you manage?"],
);
// Unphased entries are NOT surfaced in Hx (they're post-station legacy).
assert.deepEqual(questionsForPhase(script, "Hx"), []);
// Unknown phase yields empty (no runtime error).
assert.deepEqual(questionsForPhase(script, "XX"), []);

console.log(
  "phase state machine ✅ (executable-set widened · flagship walks Hx→CR→Mx→terminal · questionsForPhase routes CR/Mx probes)",
);
