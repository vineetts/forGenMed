import type { cases, ExaminerScript, ExaminerQuestion } from "../../drizzle/schema";
import { EXECUTABLE_PHASES } from "../../content/cases/_schema";

/* ============================================================================
 * DESIGN 4 — phase state machine.
 * BRIEFING → PHASE[i] → … → SCORING → DEBRIEF
 * A station walks the phases its case declares, filtered to the phases the
 * engine can execute (widened in step 1 to include Ex/Ix/CR/Mx per CR1).
 * ========================================================================== */

export type CaseRow = typeof cases.$inferSelect;

/** The declared phases this engine version can actually run, in case order. */
export function runnablePhases(stationPhases: string[]): string[] {
  const executable = new Set<string>(EXECUTABLE_PHASES);
  return stationPhases.filter((p) => executable.has(p));
}

export function firstPhase(stationPhases: string[]): string | null {
  return runnablePhases(stationPhases)[0] ?? null;
}

/** The phase after `current`, or null → next stop is SCORING. */
export function nextPhase(stationPhases: string[], current: string): string | null {
  const run = runnablePhases(stationPhases);
  const i = run.indexOf(current);
  if (i === -1) return null;
  return run[i + 1] ?? null;
}

/** Station-wide deadline (DESIGN 4: timer runs across the whole station). */
export function deadline(startedAt: Date, timeLimitMin: number): Date {
  return new Date(startedAt.getTime() + timeLimitMin * 60_000);
}

export function isExpired(startedAt: Date, timeLimitMin: number, now = new Date()): boolean {
  return now.getTime() >= deadline(startedAt, timeLimitMin).getTime();
}

/**
 * Questions the examiner asks during a given phase (BD-1 — scripted probes).
 * Selects `examiner.questions[]` entries whose `phase` matches. Questions
 * without a `phase` field are unphased — treated as post-station wrap-up,
 * not surfaced by the phase runner.
 */
export function questionsForPhase(
  examinerScript: ExaminerScript,
  phase: string,
): ExaminerQuestion[] {
  return examinerScript.questions.filter((q) => q.phase === phase);
}
