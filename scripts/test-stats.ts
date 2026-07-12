import assert from "node:assert";
import { isPersonalBest, practiceStreak, recentForm, sectionGrowth } from "../src/lib/stats";
import type { ScoredSection } from "../drizzle/schema";

/* Unit checks for the BD-35 growth-loop math — pnpm test:unit. */

const DAY = 86_400_000;
const now = new Date("2026-07-07T10:00:00Z");
const d = (daysAgo: number, hour = 9) =>
  new Date(now.getTime() - daysAgo * DAY + (hour - 10) * 3_600_000);

// --- practiceStreak ---
assert.equal(practiceStreak([], now), 0, "no attempts → 0");
assert.equal(practiceStreak([d(0)], now), 1, "practiced today → 1");
assert.equal(practiceStreak([d(0), d(1), d(2)], now), 3, "three consecutive days → 3");
assert.equal(practiceStreak([d(1), d(2)], now), 2, "streak alive if last practice was yesterday");
assert.equal(practiceStreak([d(2), d(3)], now), 0, "gap of a full day kills the streak");
assert.equal(
  practiceStreak([d(0), d(0, 6), d(1)], now),
  2,
  "multiple attempts in one day count once",
);
assert.equal(practiceStreak([d(0), d(2), d(3)], now), 1, "gap resets — only today counts");

// --- recentForm ---
assert.equal(recentForm([]), null);
assert.equal(recentForm([0.8, 0.7, 0.6]), null, "needs ≥4 scored attempts");
assert.equal(recentForm([0.8, 0.8, 0.8, 0.6, 0.6, 0.6]), "improving");
assert.equal(recentForm([0.6, 0.6, 0.6, 0.8, 0.8, 0.8]), "warming-up");
assert.equal(recentForm([0.7, 0.7, 0.7, 0.7]), "steady");
assert.equal(recentForm([0.71, 0.7, 0.7, 0.7]), "steady", "±0.03 band is steady");

// --- sectionGrowth ---
const sec = (code: string, mark: string): ScoredSection => ({
  code,
  criteria: [],
  section_overall: { mark: mark as ScoredSection["section_overall"]["mark"], rationale: "" },
});
const g = sectionGrowth(
  [sec("Hx", "Above_Expectation"), sec("CR", "Meets_Expectation"), sec("Mx", "Below_Expectation")],
  [sec("Hx", "Meets_Expectation"), sec("CR", "Meets_Expectation"), sec("Mx", "Above_Expectation")],
);
assert.deepEqual(
  g.map((x) => [x.code, x.delta]),
  [
    ["Hx", "up"],
    ["CR", "same"],
    ["Mx", "down"],
  ],
);
const gFirst = sectionGrowth([sec("Hx", "Meets_Expectation")], null);
assert.equal(gFirst[0].delta, null, "no prior attempt → delta null");
const gNewSection = sectionGrowth([sec("Hx", "Meets_Expectation"), sec("Ix", "Poor")], [sec("Hx", "Meets_Expectation")]);
assert.equal(gNewSection[1].delta, null, "section absent from prior attempt → delta null");

// --- isPersonalBest ---
assert.equal(isPersonalBest(0.8, []), false, "first attempt is not a PB (nothing beaten)");
assert.equal(isPersonalBest(0.8, [0.7, 0.75]), true);
assert.equal(isPersonalBest(0.7, [0.7]), false, "ties are not PBs");
assert.equal(isPersonalBest(0.6, [0.7]), false);

console.log("growth-loop stats ✅ (streak day-math · form bands · section deltas · personal best)");
