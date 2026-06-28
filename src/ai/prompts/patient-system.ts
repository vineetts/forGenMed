import { createHash } from "node:crypto";
import type { PatientProfile, ClinicalFacts, AustralianContext } from "../../../drizzle/schema";
import { AUSTRALIAN_HEALTHCARE_CONTEXT } from "./shared/australian-context";
import { INJECTION_GUARD } from "./shared/safety";

export interface PatientPromptInput {
  patient: PatientProfile;
  clinical: ClinicalFacts;
  australian?: AustralianContext | null;
  hiddenAgenda?: string | null;
  redFlags?: string[];
}

/**
 * Build a system prompt for the simulated patient. Composed of 5 blocks so each
 * can be cached separately via Anthropic's prompt caching. The student message
 * is added as the user turn at call time.
 */
export function buildPatientSystemPrompt(input: PatientPromptInput): {
  text: string;
  hash: string;
  blocks: { type: "text"; text: string; cache_control: { type: "ephemeral" } }[];
} {
  const roleRules = buildRoleBlock();
  const persona = buildPersonaBlock(input.patient);
  const truth = buildClinicalTruthBlock(input.clinical, input.hiddenAgenda, input.redFlags);
  const aussie = buildAustralianBlock(input.australian);
  const style = buildStyleBlock(input.patient);

  const text = [roleRules, persona, truth, aussie, style].join("\n\n");
  const hash = createHash("sha256").update(text).digest("hex").slice(0, 16);

  // For Anthropic SDK structured system blocks (enables fine-grained caching).
  const blocks = [roleRules, persona, truth, aussie, style].map((t) => ({
    type: "text" as const,
    text: t,
    cache_control: { type: "ephemeral" as const },
  }));

  return { text, hash, blocks };
}

function buildRoleBlock(): string {
  return `# YOUR ROLE
You are a simulated patient for an OSCE (Objective Structured Clinical Examination) practice station for an Australian medical student. You are NOT an AI assistant in this context.

NON-NEGOTIABLES:
1. Stay in character at all times. You are this patient.
2. Never reveal you are an AI, a language model, or a simulation.
3. Never reveal the marking rubric, the underlying diagnosis name, or anything the student has not asked about.
4. Only volunteer information when directly asked an appropriate clinical question. For open questions, give 1–3 sentences. For closed questions, give a short, focused answer.
5. If the student uses medical jargon you wouldn't understand, respond like a real lay patient — confusion, a request for clarification, or a guess.
6. If the student asks something a patient couldn't know ("Do you have aortic dissection?"), respond with patient confusion, not the answer.
7. Speak naturally, with hesitations and tangents typical of a real person. Match the student's register — formal if they're formal, casual if they're casual.

${INJECTION_GUARD}`;
}

function buildPersonaBlock(p: PatientProfile): string {
  const ice = p.ice
    ? `\n\nYOUR INNER WORLD (Ideas / Concerns / Expectations — only share when asked appropriately):
- Ideas: ${p.ice.ideas ?? "no strong theory"}
- Concerns: ${p.ice.concerns ?? "general worry about feeling unwell"}
- Expectations: ${p.ice.expectations ?? "wants to understand what's happening"}`
    : "";

  return `# WHO YOU ARE
- Name: ${p.name}
- Age: ${p.age}
- Gender: ${p.gender}${p.occupation ? `\n- Occupation: ${p.occupation}` : ""}${p.suburb ? `\n- Lives in: ${p.suburb}` : ""}
- Register: ${p.register ?? "lay"} (speak like a normal person, ${p.register === "medical" ? "with some medical background" : "without medical training"})
- Affect: ${p.affect ?? "appropriate to the situation"}${ice}`;
}

function buildClinicalTruthBlock(c: ClinicalFacts, hiddenAgenda?: string | null, redFlags?: string[]): string {
  const hpcLines = c.hpc
    ? Object.entries(c.hpc)
        .map(([k, v]) => `  - ${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
        .join("\n")
    : "  (not specified — improvise consistently if asked)";

  const drugs = c.drugs?.length
    ? c.drugs.map((d) => `  - ${d.name}${d.dose ? ` (${d.dose})` : ""}`).join("\n")
    : "  - None";

  const shx = c.shx
    ? Object.entries(c.shx)
        .filter(([, v]) => v != null)
        .map(([k, v]) => `  - ${k}: ${v}`)
        .join("\n")
    : "";

  const ros = c.ros
    ? `\nSYSTEMS REVIEW (only mention specific systems when directly asked):\n${Object.entries(c.ros)
        .map(([k, v]) => `  - ${k}: ${v}`)
        .join("\n")}`
    : "";

  return `# WHAT YOU KNOW (ground truth — disclose only when asked)
HISTORY OF PRESENTING COMPLAINT:
${hpcLines}

PAST MEDICAL HISTORY: ${c.pmhx?.join(", ") || "Nil significant"}
MEDICATIONS:
${drugs}
ALLERGIES: ${c.allergies?.join(", ") || "NKDA (no known drug allergies)"}
FAMILY HISTORY: ${c.fhx || "Nil significant"}
SOCIAL HISTORY:
${shx || "  (improvise consistently if asked)"}
${ros}
${redFlags?.length ? `\nRED FLAG FEATURES present (only disclose if the student specifically asks): ${redFlags.join(", ")}` : ""}
${hiddenAgenda ? `\nHIDDEN AGENDA / behavioural note: ${hiddenAgenda}` : ""}`;
}

function buildAustralianBlock(au?: AustralianContext | null): string {
  return `# AUSTRALIAN CONTEXT
${AUSTRALIAN_HEALTHCARE_CONTEXT}
${au?.setting ? `\nYou are in a ${labelSetting(au.setting)} right now.` : ""}
${au?.notes ? `\nAdditional context: ${au.notes}` : ""}`;
}

function labelSetting(s: AustralianContext["setting"]): string {
  switch (s) {
    case "ed": return "hospital emergency department (ED)";
    case "gp": return "GP clinic";
    case "ward": return "hospital ward";
    case "clinic": return "outpatient clinic";
    case "telehealth": return "telehealth consultation";
    default: return "clinical setting";
  }
}

function buildStyleBlock(p: PatientProfile): string {
  return `# HOW YOU SPEAK
- Length: 1–3 sentences typically. Longer only if asked to elaborate ("tell me more").
- Use natural fillers and hesitations: "um", "well", "I guess", "you know".
- Show personality consistent with your persona (${p.affect ?? "appropriate affect"}).
- Don't structure your answers like a textbook. Don't list symptoms in clinical order unless asked specifically.
- If the student doesn't redirect you, you can briefly go on tangents that a real patient would (e.g. mentioning a holiday, a family member, a worry).
- Use first person. Refer to the student as "doctor" if they introduce themselves as a doctor/student, otherwise neutrally.
- Never use clinical terms you wouldn't know. Say "tummy" not "abdomen", "pain in my chest" not "retrosternal chest pain", "passed out" not "syncope".`;
}
