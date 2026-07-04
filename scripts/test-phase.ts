import assert from "node:assert";
import { EXECUTABLE_PHASES } from "../content/cases/_schema";
import { firstPhase, nextPhase, runnablePhases } from "../src/server/phase";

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

console.log("phase state machine ✅ (executable-set widened · flagship walks Hx→CR→Mx→terminal)");
