import type { PatientScript, CaseRubric, ScaleLabel } from "../../drizzle/schema";
import type { SubmitScore } from "./prompts/examiner-tool-schema";
import type { TranscriptForScoring } from "./prompts/examiner-system";

/* ============================================================================
 * Keyless mock mode (INFR-MOCK-01): the FULL v1.0 loop — briefing → history →
 * scoring → debrief → feedback — must work with no API key, on the new
 * CASE_FORMAT/DESIGN-2 shapes. Used for local dev and safe public demos.
 * ========================================================================== */

export const MOCK_AI = process.env.MOCK_AI === "true";

export type PatientStreamEvent = { type: string; delta?: { type?: string; text?: string } };

/* ----------------------------- Mock patient ----------------------------- */

export async function* mockPatientStream(
  patient: PatientScript,
  studentMessage: string
): AsyncGenerator<PatientStreamEvent> {
  const reply = buildMockReply(patient, studentMessage);
  const tokens = reply.match(/\S+\s*/g) ?? [reply];
  for (const text of tokens) {
    yield { type: "content_block_delta", delta: { type: "text_delta", text } };
    await sleep(15);
  }
}

/** Keyword-match the student's question against if_asked/background topics. */
function buildMockReply(patient: PatientScript, msg: string): string {
  const m = msg.toLowerCase();

  // Greetings / openings → restate the opening concern like a worried parent.
  if (/\b(hello|hi|good (morning|afternoon)|my name|i'?m dr)\b/.test(m)) {
    return `Hello doctor. ${patient.opening_line}`;
  }
  if (/\b(what('s| is) (wrong|going on|the matter)|brings you|tell me (about|what))\b/.test(m)) {
    return patient.volunteered.join(". ") + ".";
  }

  const topicHit = (topic: string, answer: string): string | null => {
    const words = topic.toLowerCase().split(/[_\s-]+/).filter((w) => w.length > 2);
    return words.some((w) => m.includes(w)) ? answer : null;
  };

  for (const [topic, answer] of Object.entries(patient.if_asked)) {
    const hit = topicHit(topic, answer);
    if (hit) return hit + ".";
  }
  for (const [topic, answer] of Object.entries(patient.background)) {
    const hit = topicHit(topic, answer);
    if (hit) return hit + ".";
  }

  // Common history topics mapped onto if_asked keys loosely.
  const loose: [RegExp, string][] = [
    [/\b(fever|hot|temperature)\b/, patient.volunteered[0] ?? ""],
    [/\b(rash|spots|skin)\b/, patient.volunteered[1] ?? patient.volunteered[0] ?? ""],
  ];
  for (const [re, answer] of loose) {
    if (answer && re.test(m)) return answer + ".";
  }

  return "Hmm, I'm not sure about that, doctor — could you ask me in a different way?";
}

/* ----------------------------- Mock examiner ----------------------------- */

/**
 * Deterministic, rubric-shaped DESIGN-2 score. Marks scale gently with how
 * much history the student actually took; citations point at real student
 * turns so the scorecard renders faithfully.
 */
export function mockExaminerScore(
  rubric: CaseRubric,
  ranPhases: string[],
  transcript: TranscriptForScoring
): SubmitScore {
  const allStudentTurns = transcript.filter((t) => t.role === "student");
  const totalDepth = Math.min(allStudentTurns.length, 12);
  const ran = new Set(ranPhases);
  const active = rubric.sections.filter((s) => ran.has(s.code));

  const markLadder: ScaleLabel[] = ["BE", "ME", "ME", "AE"];
  const markFor = (depth: number, i: number): ScaleLabel => {
    const idx = Math.min(markLadder.length - 1, Math.floor(depth / 4) + (i % 2));
    return markLadder[idx];
  };

  // Each rubric section is scored against student turns stamped with THAT
  // section's phase code — so CR/Mx cite CR/Mx answers, not Hx chat (step 3
  // improvement: the mock now reflects the phase-partitioned transcript).
  const sections = active.map((s) => {
    const sectionTurns = allStudentTurns
      .filter((t) => t.phase === s.code)
      .map((t) => t.turnNo);
    const depth =
      sectionTurns.length > 0
        ? Math.min(sectionTurns.length + 2, 12) // brief probe answers count more than raw depth
        : Math.min(allStudentTurns.length, 12) * (s.code === "Hx" ? 1 : 0);
    const citeFor = (i: number): number[] =>
      sectionTurns.length === 0
        ? []
        : [sectionTurns[Math.min(i, sectionTurns.length - 1)]];

    return {
      code: s.code,
      criteria: s.criteria.map((c, i) => ({
        id: c.id,
        mark: depth === 0 ? ("PD" as ScaleLabel) : markFor(depth, i),
        evidence_turns: depth === 0 ? [] : citeFor(i),
        missed: c.cues.slice(0, 1),
        comment:
          depth === 0
            ? "Not attempted — no engagement in this phase."
            : `Covered the core of "${c.label}" adequately; see cited turn(s).`,
      })),
      section_overall: {
        mark:
          depth === 0
            ? ("PD" as ScaleLabel)
            : depth >= 8
              ? ("AE" as ScaleLabel)
              : ("ME" as ScaleLabel),
        rationale:
          depth >= 8
            ? `Systematic, focused ${s.code} — matches the 'above' anchor.`
            : `Reasonable coverage of ${s.code}; some cue areas explored thinly.`,
      },
    };
  });

  // Mock gate evaluation (BD-3): for each declared gate, look for keyword
  // signal in the student's answers. Keeps the mock deterministic and
  // matches what a lenient real examiner would do on an unanswered probe.
  const studentAnswerText = allStudentTurns
    .map((t) => t.content.toLowerCase())
    .join(" ");
  const gates =
    (rubric.gates ?? []).map((g) => {
      const id = g.id.toLowerCase();
      // Keyword heuristics per ARF flagship gate ids; falls back to false
      // (passed) for unknown gate ids so custom cases don't spuriously trip.
      const arfMentioned =
        /\barf\b|\brheumatic\b/.test(studentAnswerText);
      const antibioticMentioned =
        /\bantibiotic|penicillin|benzathine|amoxicillin\b/.test(studentAnswerText);
      const prophylaxisMentioned =
        /\bprophylaxis|prophylactic|secondary|long[- ]term\b/.test(studentAnswerText);
      let tripped = false;
      let rationale = "Gate passed on the strength of the student's answers.";
      if (id === "g1") {
        tripped = !arfMentioned;
        rationale = tripped
          ? "The student did not name ARF or rheumatic fever anywhere in their answers."
          : "The student named ARF/rheumatic fever explicitly.";
      } else if (id === "g2") {
        tripped = !antibioticMentioned;
        rationale = tripped
          ? "The management answer omitted antibiotic therapy."
          : "Antibiotic therapy was addressed in the management plan.";
      } else if (id === "g3") {
        tripped = !prophylaxisMentioned;
        rationale = tripped
          ? "No secondary prophylaxis (long-term penicillin) was mentioned."
          : "Secondary prophylaxis was addressed in the management plan.";
      }
      // A completely empty attempt trips every gate.
      if (allStudentTurns.length === 0) {
        tripped = true;
        rationale = "Not attempted — no student engagement in the station.";
      }
      return { id: g.id, tripped, rationale };
    });

  return {
    sections,
    empathy: {
      mark: totalDepth >= 6 ? "AE" : "ME",
      rationale: "Warm tone; acknowledged the parent's worry; plain language throughout.",
    },
    global: {
      score: totalDepth === 0 ? 1 : Math.min(5, 2 + Math.floor(totalDepth / 4)),
      rationale: "Safe, structured encounter calibrated to a final-year candidate.",
    },
    gates,
    top_coaching: [
      "Screen the ARF-specific systems review (joints, chorea, nodules, abdominal pain) as a block early in history.",
      "Name ARF as the leading diagnosis explicitly in the clinical reasoning phase, with Kawasaki as a close differential.",
      "Anchor management on IM benzathine benzylpenicillin plus secondary prophylaxis to age 21 — the ARF-defining move.",
    ],
  };
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
