import type { PatientPromptInput } from "./prompts/patient-system";
import type { RubricSchema } from "../../drizzle/schema";
import type { ScoreSubmission } from "./prompts/examiner-tool-schema";

export const MOCK_AI = process.env.MOCK_AI === "true";

/** Minimal structural shape the patient stream consumer relies on.
 *  Loose enough that Anthropic's MessageStream events are assignable too. */
export type PatientStreamEvent = { type: string; delta?: { type?: string; text?: string } };

/* ----------------------------- Patient ----------------------------- */

export async function* mockPatientStream(
  input: PatientPromptInput,
  studentMessage: string
): AsyncGenerator<PatientStreamEvent> {
  const reply = buildPatientReply(input, studentMessage);
  // Emit in word-sized chunks to simulate token streaming in the UI.
  const tokens = reply.match(/\S+\s*/g) ?? [reply];
  for (const text of tokens) {
    yield { type: "content_block_delta", delta: { type: "text_delta", text } };
    await sleep(18);
  }
}

function buildPatientReply(input: PatientPromptInput, msg: string): string {
  const m = msg.toLowerCase();
  const hpc = (input.clinical.hpc ?? {}) as Record<string, string | string[]>;
  const p = input.patient;
  const has = (...keys: string[]) => keys.some((k) => m.includes(k));

  if (has("hello", "hi ", "hi,", "hiya", "good morning", "good afternoon", "my name", "i'm dr", "i am dr", "introduce", "nice to meet"))
    return `Oh, hello doctor. Thanks for seeing me — I'm ${p.name}.${p.affect ? ` I'm feeling a bit ${firstClause(p.affect)}.` : ""}`;

  if (has("what brings", "what's wrong", "whats wrong", "how can i help", "why are you here", "what happened", "what's going on", "tell me what", "what seems", "what's been"))
    return `Well, ${describeComplaint(hpc)}`;

  if (
    has("where", "whereabouts", "point to", "location", "which part", "which side") &&
    !has("anywhere", "go anywhere", "radiat", "spread", "move", "travel")
  )
    return `${capitalize(lc(s(hpc.site, "it's hard to pin down exactly")))}.`;

  if (has("when did", "how long", "start", "come on", "began", "begin", "first notice"))
    return `${capitalize(onsetPhrase(s(hpc.onset, "it came on a little while ago")))}.`;

  if (has("what's it like", "whats it like", "describe", "sharp", "dull", "character", "what does it feel", "type of pain", "kind of"))
    return `It's ${lc(s(hpc.character, "honestly a bit hard to describe"))}.`;

  if (has("radiat", "spread", "move", "go anywhere", "travel", "anywhere else"))
    return s(hpc.radiation) ? `Yeah, ${lc(s(hpc.radiation))}.` : "No, it pretty much stays in the one spot.";

  if (has("other symptom", "anything else", "associated", "nausea", "sweat", "short of breath", "breathless", "along with", "notice anything"))
    return s(hpc.associated) ? `Now that you mention it — ${lc(s(hpc.associated))}.` : "No, nothing else that I've really noticed.";

  if (has("worse", "better", "bring it on", "reliev", "ease", "aggravat", "exacerbat", "trigger", "anything make"))
    return `${capitalize(lc(s(hpc.exacerbating, "I haven't really worked out what changes it")))}.`;

  if (has("scale", "out of 10", "out of ten", "how bad", "how severe", "severity", "rate it", "rate the"))
    return `I'd say it's ${lc(s(hpc.severity, "pretty bad, honestly"))}.`;

  if (has("medical history", "past medical", "any conditions", "diagnosed", "health problems", "any illness", "ongoing"))
    return input.clinical.pmhx?.length ? `I've got ${joinNicely(input.clinical.pmhx)}.` : "No, I've been pretty healthy up till now.";

  if (has("medication", "tablets", "pills", "any drugs", "taking anything", "medicine", "puffer", "inhaler", "preventer", "reliever"))
    return input.clinical.drugs?.length
      ? `I take ${joinNicely(input.clinical.drugs.map((d) => `${d.name}${d.dose ? ` ${d.dose}` : ""}`))}.`
      : "No, I don't take anything regular.";

  if (has("allerg")) return input.clinical.allergies?.length ? `${input.clinical.allergies.join(", ")}.` : "No allergies that I know of.";

  if (has("family", "father", "mother", "dad", "mum", "runs in", "hereditary", "parents", "siblings"))
    return input.clinical.fhx ? `${capitalize(input.clinical.fhx)}.` : "Nothing much in the family that I'm aware of.";

  if (has("smoke", "smoking", "cigarette")) return input.clinical.shx?.smoking ? `${capitalize(input.clinical.shx.smoking)}.` : "No, I've never smoked.";
  if (has("drink", "alcohol", "booze")) return input.clinical.shx?.alcohol ? `${capitalize(input.clinical.shx.alcohol)}.` : "Just socially, nothing much.";
  if (has("work", "job", "occupation", "for a living", "employ")) return input.clinical.shx?.occupation ? `I'm ${withArticle(input.clinical.shx.occupation)}.` : "I work full time.";
  if (has("live with", "living", "home", "who's at home", "support")) return input.clinical.shx?.home ? `${capitalize(input.clinical.shx.home)}.` : "I live at home, I manage okay.";

  if (has("worried", "concern", "scared", "afraid", "frighten", "what's worrying"))
    return p.ice?.concerns ? `Honestly? ${capitalize(p.ice.concerns)}.` : "I suppose I'm just worried because I don't know what it is.";
  if (has("hoping", "expect", "what would you like", "looking for", "want me to", "want from"))
    return p.ice?.expectations ? `${capitalize(p.ice.expectations)}.` : "I just want to know what's wrong and to feel better.";
  if (has("idea", "what do you think it", "reckon", "caused by", "think is causing"))
    return p.ice?.ideas ? `I was wondering if ${lc(p.ice.ideas)}.` : "I really don't know, doctor — that's why I'm here.";

  if (has("thank", "appreciate", "that's all", "anything you", "questions for me"))
    return "No, thank you doctor. I appreciate you taking the time.";

  return "Hmm, I'm not quite sure what you mean, doctor — could you ask me that a different way?";
}

/* ----------------------------- Examiner ----------------------------- */

const SAMPLE_QUOTES = [
  "Where exactly is the pain?",
  "When did this first start?",
  "Can you describe what it feels like?",
  "Does it move or spread anywhere?",
  "Is there anything that makes it better or worse?",
  "Have you ever had this before?",
  "Are you taking any medications?",
  "Do you have any allergies?",
  "Does anything like this run in the family?",
  "Do you smoke or drink at all?",
  "What's worrying you most about this?",
  "Is there anything you were hoping we'd do today?",
];

export function mockExaminerScore(
  rubric: RubricSchema,
  caseTitle: string,
  differentials?: { dx: string }[]
): ScoreSubmission {
  const sectionScores = rubric.sections.map((sec, i) => {
    const criteria = sec.criteria.map((c, j) => {
      const r = (i * 7 + j * 3) % 10;
      const verdict = r < 6 ? "hit" : r < 8 ? "partial" : "miss";
      return {
        criterionId: c.id,
        verdict: verdict as "hit" | "partial" | "miss",
        evidence: verdict === "miss" ? undefined : SAMPLE_QUOTES[(i + j) % SAMPLE_QUOTES.length],
        turnNumber: verdict === "miss" ? undefined : ((i + j) % 6) + 1,
      };
    });
    const maxPoints = sec.criteria.reduce((a, c) => a + c.points, 0);
    const scoredPoints =
      Math.round(
        sec.criteria.reduce((a, c, j) => {
          const v = criteria[j].verdict;
          return a + (v === "hit" ? c.points : v === "partial" ? c.points / 2 : 0);
        }, 0) * 10
      ) / 10;
    return { sectionId: sec.id, scoredPoints, maxPoints, comments: sectionComment(sec.label), criteria };
  });

  const totalMax = sectionScores.reduce((a, s2) => a + s2.maxPoints, 0);
  const totalScored = sectionScores.reduce((a, s2) => a + s2.scoredPoints, 0);
  const overallPercent = totalMax ? Math.round((100 * totalScored) / totalMax) : 70;
  const globalRating = overallPercent >= 75 ? "good" : overallPercent >= 60 ? "pass" : "borderline";

  return {
    overallPercent,
    globalRating,
    sectionScores,
    communication: {
      openQuestions: 4,
      empathy: 3,
      signposting: 3,
      jargon: 4,
      structure: 4,
      notes:
        "Warm, professional manner with a logical structure. You opened well but narrowed to closed questions quite early — give the patient more room to tell their story first.",
    },
    differentialsConsidered: (differentials ?? []).slice(0, 3).map((d) => d.dx),
    coachingTips: [
      "When the patient hinted at what was worrying them, you moved on — next time pause and explicitly explore their ideas, concerns and expectations.",
      "Your red-flag screening was light. Build a habit of always asking the 2–3 'can't-miss' questions for this presentation early.",
      "You used a couple of closed questions before establishing the story — start each section with an open question, then funnel down.",
      "Signpost your transitions ('I'd now like to ask about your past health…') so the patient can follow where you're heading.",
    ],
    examinerSummary: `A safe, well-structured attempt at "${caseTitle}". You covered the core of the presenting complaint and built good rapport. Tightening your red-flag screening and exploring the patient's concerns more explicitly would push you into the higher band.`,
  };
}

function sectionComment(label: string): string {
  return `Reasonable coverage of ${lc(label)} — a few elements were missed or only partly explored.`;
}

/* ----------------------------- helpers ----------------------------- */

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function s(v: string | string[] | undefined, fallback = ""): string {
  if (v == null) return fallback;
  return Array.isArray(v) ? v.join(", ") : v;
}

function lc(x: string): string {
  return x ? x.charAt(0).toLowerCase() + x.slice(1) : x;
}

function capitalize(x: string): string {
  return x ? x.charAt(0).toUpperCase() + x.slice(1) : x;
}

function firstClause(x: string): string {
  return lc(x.split(/[,;]/)[0].trim());
}

function withArticle(x: string): string {
  const lcx = lc(x);
  return `${/^[aeiou]/i.test(lcx) ? "an" : "a"} ${lcx}`;
}

function joinNicely(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function onsetPhrase(onset: string): string {
  const l = lc(onset);
  return /^(started|came|began|about|a |an |\d|three|two|one)/i.test(l) ? l : `it started ${l}`;
}

function describeComplaint(hpc: Record<string, string | string[]>): string {
  const character = s(hpc.character);
  const site = s(hpc.site);
  const onset = s(hpc.onset);
  const bits: string[] = [];
  if (character || site) {
    bits.push(`I've got this ${lc(character) || "discomfort"}`.trim() + (site ? ` — ${lc(site)}` : ""));
  } else {
    bits.push("I just haven't been feeling right");
  }
  if (onset) bits.push(onsetPhrase(onset));
  return `${bits.join(", ")}.`;
}
