import { SECTION_SCALE_TO_NUM } from "./scoring";
import type { SectionScaleLabel, ScoredSection } from "../../drizzle/schema";

/* ============================================================================
 * Growth-loop math (BD-35) — pure functions over data we already capture.
 * The register is "training log", not arcade: streaks, form, personal bests,
 * per-section growth. Nothing here invents marks; it only reflects them.
 * ========================================================================== */

/** UTC calendar-day key. Streaks are day-granular, timezone-approximate. */
function dayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * Consecutive practice days ending today (or yesterday — a streak isn't dead
 * until a full day is missed). 0 when the last practice is older than that.
 */
export function practiceStreak(attemptDates: Date[], now: Date = new Date()): number {
  if (attemptDates.length === 0) return 0;
  const days = new Set(attemptDates.map(dayKey));
  const MS_DAY = 86_400_000;
  // Anchor on today if practiced today, else yesterday, else no live streak.
  let anchor: Date;
  if (days.has(dayKey(now))) anchor = now;
  else if (days.has(dayKey(new Date(now.getTime() - MS_DAY)))) anchor = new Date(now.getTime() - MS_DAY);
  else return 0;

  let streak = 0;
  let cursor = anchor;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor = new Date(cursor.getTime() - MS_DAY);
  }
  return streak;
}

export type Form = "improving" | "steady" | "warming-up";

/**
 * Form over the recent scored attempts. `totals` newest-first (weighted totals
 * in [0,1]). Compares the average of the latest ≤3 against the previous ≤3;
 * needs at least 4 scored attempts to say anything.
 */
export function recentForm(totals: number[]): Form | null {
  if (totals.length < 4) return null;
  const latest = totals.slice(0, 3);
  const prior = totals.slice(3, 6);
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const delta = avg(latest) - avg(prior);
  if (delta > 0.03) return "improving";
  if (delta < -0.03) return "warming-up";
  return "steady";
}

export type SectionGrowth = {
  code: string;
  mark: SectionScaleLabel;
  delta: "up" | "down" | "same" | null; // null = no prior attempt to compare
};

/**
 * Latest section-overall mark per section vs the previous scored attempt's.
 * Sections are compared by code; a section absent from the previous attempt
 * gets delta null.
 */
export function sectionGrowth(
  latest: ScoredSection[],
  previous: ScoredSection[] | null,
): SectionGrowth[] {
  return latest.map((s) => {
    const prev = previous?.find((p) => p.code === s.code);
    const mark = s.section_overall.mark;
    if (!prev) return { code: s.code, mark, delta: null };
    const d = SECTION_SCALE_TO_NUM[mark] - SECTION_SCALE_TO_NUM[prev.section_overall.mark];
    return { code: s.code, mark, delta: d > 0 ? "up" : d < 0 ? "down" : "same" };
  });
}

/** True when `current` strictly beats every prior total (needs ≥1 prior). */
export function isPersonalBest(current: number, priors: number[]): boolean {
  if (priors.length === 0) return false;
  return current > Math.max(...priors);
}
