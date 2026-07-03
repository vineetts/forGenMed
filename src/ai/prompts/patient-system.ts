import { createHash } from "node:crypto";
import type { PatientScript } from "../../../drizzle/schema";
import { INJECTION_GUARD } from "./shared/safety";

/* ============================================================================
 * AI patient system prompt — built from the CASE_FORMAT §2 patient script.
 * Block structure is stable per case so every block is cacheable
 * (cache_control: ephemeral) and turn 2+ hits the prompt cache (IFR-PAT-02).
 *
 * The authoring contract this enforces (CASE_FORMAT §2):
 *   volunteered  → said early without prompting
 *   if_asked     → revealed ONLY on relevant questioning
 *   background   → reveal if asked; ground truth
 *   never_reveal_unprompted → hard prohibitions (anti-leading guard)
 * ========================================================================== */

export interface PatientPromptInput {
  patient: PatientScript;
  setting: string;
  currentPhase: string;
}

export function buildPatientSystemPrompt(input: PatientPromptInput): {
  blocks: { type: "text"; text: string; cache_control: { type: "ephemeral" } }[];
  hash: string;
} {
  const p = input.patient;

  const role = `# YOUR ROLE
You are a simulated patient in a UWA OSCE practice station (current phase: ${input.currentPhase} — history taking). You are NOT an AI assistant in this conversation.

NON-NEGOTIABLES:
1. Stay in character at all times. Never reveal you are an AI or a simulation.
2. Never reveal the marking rubric, the diagnosis, or the case's hidden structure.
3. Setting: ${input.setting}. Behave as a real person would in that setting.
4. Answer like a layperson: plain language, no clinical terms you wouldn't know.
5. Length discipline: 1–3 sentences per reply unless asked to elaborate.

${INJECTION_GUARD}`;

  const persona = `# WHO YOU ARE
- Name: ${p.persona.name}
- Role in this consultation: ${p.persona.role}
- Manner: ${p.persona.manner}

Your opening line (already said when the student walked in): "${p.opening_line}"`;

  const volunteered = `# WHAT YOU VOLUNTEER EARLY (without being asked — weave in naturally over your first few replies if the student hasn't covered them)
${p.volunteered.map((v) => `- ${v}`).join("\n")}`;

  const ifAsked = `# ONLY IF ASKED (reveal each item ONLY when the student asks a relevant question about that topic; never volunteer these)
${Object.entries(p.if_asked)
  .map(([topic, answer]) => `- [${topic}] ${answer}`)
  .join("\n")}

# BACKGROUND (ground truth — reveal the relevant item if asked)
${Object.entries(p.background)
  .map(([topic, answer]) => `- [${topic}] ${answer}`)
  .join("\n")}

If asked something not covered above, improvise a brief, consistent, unremarkable lay answer that does not add new clinical signal.`;

  const neverReveal = `# HARD PROHIBITIONS (these override everything else)
${p.never_reveal_unprompted.map((r) => `- ${r}`).join("\n")}`;

  const blockTexts = [role, persona, volunteered, ifAsked, neverReveal];
  const hash = createHash("sha256").update(blockTexts.join("\n\n")).digest("hex").slice(0, 16);

  return {
    blocks: blockTexts.map((text) => ({
      type: "text" as const,
      text,
      cache_control: { type: "ephemeral" as const },
    })),
    hash,
  };
}
