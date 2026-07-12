import type { PatientScript, CaseRubric, ChecklistLabel, SectionScaleLabel } from "../../drizzle/schema";
import { parseScaleRange } from "../lib/scoring";
import type { SubmitScore } from "./prompts/examiner-tool-schema";
import type { TranscriptForScoring } from "./prompts/examiner-system";

/* ============================================================================
 * Keyless mock mode (INFR-MOCK-01): the FULL v1.0 loop — briefing → history →
 * scoring → debrief → feedback — must work with no API key, on the new
 * CASE_FORMAT/DESIGN-2 shapes. Used for local dev and safe public demos.
 *
 * CR7 (2026-07-11): criteria and section_overall/empathy/op_ps use TWO
 * separate mark scales — the mock must not draw both from one ladder.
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

/**
 * Natural phrasings for common history topics — the raw topic keys ("social",
 * "pmh") rarely appear in how a student actually asks ("who lives at home?"),
 * which made the mock stonewall exactly the social/family questions this
 * case's rubric rewards. Multi-word aliases are checked as phrases.
 */
const TOPIC_ALIASES: Record<string, string[]> = {
  family_hx: ["family history", "in the family", "heart problems", "heart trouble", "relatives", "aunt", "uncle", "grandparent"],
  social: ["who lives", "lives at home", "at home with", "household", "housing", "bedrooms", "crowded", "siblings", "brothers", "sisters"],
  pmh: ["medical history", "health problems", "past health", "medical conditions", "hospitalis", "milestones", "development"],
  immun: ["immunis", "vaccin", "shots", "needles"],
  growth: ["weight", "height", "growing", "growth", "feeding"],
  access: ["see a doctor", "gp", "medical service", "clinic", "healthcare"],
  birth: ["born", "birth", "pregnancy", "delivery", "weeks"],
  location: ["where do you live", "which town", "what area", "far from"],
};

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
    if (words.some((w) => m.includes(w))) return answer;
    // Phrase aliases: longer = more specific, so check those first.
    const aliases = (TOPIC_ALIASES[topic] ?? []).slice().sort((a, b) => b.length - a.length);
    return aliases.some((a) => m.includes(a)) ? answer : null;
  };

  // Most-specific first: multi-word alias topics (family_hx before social —
  // "any family history of heart trouble?" must not match social's "family").
  const entries = [...Object.entries(patient.if_asked), ...Object.entries(patient.background)];
  let best: { answer: string; score: number } | null = null;
  for (const [topic, answer] of entries) {
    if (topicHit(topic, answer) === null) continue;
    const aliasLen = Math.max(
      0,
      ...(TOPIC_ALIASES[topic] ?? []).filter((a) => m.includes(a)).map((a) => a.length),
      ...topic.toLowerCase().split(/[_\s-]+/).filter((w) => w.length > 2 && m.includes(w)).map((w) => w.length),
    );
    if (!best || aliasLen > best.score) best = { answer, score: aliasLen };
  }
  if (best) return best.answer + ".";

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

/** Checklist (3-point) mark for a single criterion, scaled by section depth. */
const CHECKLIST_LADDER: ChecklistLabel[] = ["Not_done", "Partially_done", "Done"];
function checklistMarkFor(depth: number, i: number): ChecklistLabel {
  if (depth === 0) return "Not_done";
  const idx = Math.min(CHECKLIST_LADDER.length - 1, Math.floor(depth / 4) + (i % 2));
  return CHECKLIST_LADDER[idx];
}

/** Section-scale (6-point) holistic mark, scaled by section depth. */
function sectionScaleMarkFor(depth: number): SectionScaleLabel {
  if (depth === 0) return "Not_Attempted";
  return depth >= 8 ? "Above_Expectation" : "Meets_Expectation";
}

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

    const markCriteria = (c: CaseRubric["sections"][number]["criteria"][number], i: number) => ({
      id: c.id,
      mark: checklistMarkFor(depth, i),
      evidence_turns: depth === 0 ? [] : citeFor(i),
      missed: c.cues.slice(0, 1),
      comment:
        depth === 0
          ? "Not attempted — no engagement in this phase."
          : `Covered the core of "${c.label}" adequately; see cited turn(s).`,
    });

    return {
      code: s.code,
      criteria: s.criteria.flatMap((c, i) => [
        markCriteria(c, i),
        ...(c.sub_items ?? []).map((sub, j) => markCriteria(sub, i + j)),
      ]),
      section_overall: {
        mark: sectionScaleMarkFor(depth),
        rationale:
          depth >= 8
            ? `Systematic, focused ${s.code} — matches the 'above' anchor.`
            : depth === 0
              ? `Not attempted — no engagement in ${s.code}.`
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

  const [gMin, gMax] = parseScaleRange(rubric.global.scale);

  return {
    sections,
    empathy: rubric.empathy
      ? {
          mark: totalDepth === 0 ? "Not_Attempted" : totalDepth >= 6 ? "Above_Expectation" : "Meets_Expectation",
          rationale: "Warm tone; acknowledged concerns; plain language throughout.",
        }
      : undefined,
    op_ps: rubric.has_op_ps
      ? {
          mark: sectionScaleMarkFor(totalDepth),
          rationale:
            totalDepth === 0
              ? "Not attempted — no student engagement in the station."
              : "Safe, organised approach overall; positive features predominate.",
        }
      : undefined,
    global: {
      score: totalDepth === 0 ? gMin : Math.min(gMax, gMin + 1 + Math.floor(totalDepth / 4)),
      rationale: "Safe, structured encounter calibrated to a final-year candidate.",
    },
    gates,
    top_coaching: [
      "Screen the rubric's core systems-review items as a block early in the encounter.",
      "State the leading diagnosis explicitly in the clinical-reasoning phase, with close differentials.",
      "Anchor management on the rubric's must-do safety items (e.g. antibiotics, secondary prophylaxis) before extras.",
    ],
  };
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
