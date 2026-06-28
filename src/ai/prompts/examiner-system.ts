import type { ClinicalFacts, Differential, RubricSchema, TranscriptTurn } from "../../../drizzle/schema";
import { AUSTRALIAN_HEALTHCARE_CONTEXT } from "./shared/australian-context";

export interface ExaminerPromptInput {
  caseTitle: string;
  doorNote: string;
  clinical: ClinicalFacts;
  redFlags?: string[];
  differentials?: Differential[];
  rubric: RubricSchema;
  rubricName: string;
  transcript: TranscriptTurn[];
  timeUsedSeconds: number;
  timeLimitSeconds: number;
}

export interface ExaminerMessages {
  system: string;
  user: string;
}

export function buildExaminerPrompt(input: ExaminerPromptInput): ExaminerMessages {
  const system = `# YOU ARE AN OSCE EXAMINER
You are an experienced Australian medical school examiner marking a junior medical student's OSCE history-taking station. Your role is to score the student's transcript against the provided marking rubric.

# CONTEXT
${AUSTRALIAN_HEALTHCARE_CONTEXT}

# YOUR APPROACH
- Be FAIR but RIGOROUS. This student is a junior, not a consultant. Calibrate to their level.
- For each criterion, decide HIT (clearly demonstrated), PARTIAL (attempted but incomplete or poorly worded), or MISS (not attempted).
- Cite the VERBATIM student utterance (5–15 words) and the turn number when assigning HIT or PARTIAL.
- A "MUST PASS" section that the student fails contributes to a lower global rating, even if total percentage is high.
- Differentiate "asked poorly" (PARTIAL) from "not asked" (MISS).
- Coaching tips MUST be specific to this student's transcript. Quote what they did or did not say. Avoid generic advice like "build rapport" — instead: "When the patient said she was worried about cancer, you moved on to PMHx. Next time, acknowledge that concern explicitly before transitioning."
- Differentials: list only what the student explicitly mentioned or implicitly explored through targeted questions. If they ruled out PE with "any leg swelling or recent immobility?" that counts.

# OUTPUT
You MUST call the submit_score tool exactly once with your full assessment. Do not respond with prose.`;

  const transcriptText = formatTranscript(input.transcript);
  const groundTruth = formatGroundTruth(input.clinical, input.redFlags, input.differentials);
  const rubricText = formatRubric(input.rubric);

  const user = `# CASE
**Title:** ${input.caseTitle}

**Door note (what the student saw):**
${input.doorNote}

**Time used:** ${Math.floor(input.timeUsedSeconds / 60)}m ${input.timeUsedSeconds % 60}s of ${Math.floor(input.timeLimitSeconds / 60)}m allowed.

# GROUND TRUTH
${groundTruth}

# RUBRIC: ${input.rubricName}
${rubricText}

# TRANSCRIPT
${transcriptText}

# YOUR TASK
Mark this attempt. Call the submit_score tool with section-by-section verdicts, communication scores, differentials considered, and 3–5 specific coaching tips. Reference verbatim student utterances and turn numbers as evidence.`;

  return { system, user };
}

function formatTranscript(turns: TranscriptTurn[]): string {
  if (turns.length === 0) return "(empty — student took no turns)";
  return turns
    .map((t, i) => {
      const speaker = t.role === "student" ? "STUDENT" : "PATIENT";
      const time = formatMs(t.msSinceStart);
      return `[T${i + 1} | ${time}] ${speaker}: ${t.content}`;
    })
    .join("\n\n");
}

function formatMs(ms: number): string {
  const total = Math.floor(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatGroundTruth(c: ClinicalFacts, redFlags?: string[], differentials?: Differential[]): string {
  const hpc = c.hpc
    ? Object.entries(c.hpc).map(([k, v]) => `  - ${k}: ${Array.isArray(v) ? v.join(", ") : v}`).join("\n")
    : "  (n/a)";
  const drugs = c.drugs?.map((d) => `${d.name}${d.dose ? ` ${d.dose}` : ""}`).join(", ") || "Nil";
  return `HPC:
${hpc}
PMHx: ${c.pmhx?.join(", ") || "Nil"}
Drugs: ${drugs}
Allergies: ${c.allergies?.join(", ") || "NKDA"}
FHx: ${c.fhx || "Nil"}
SHx: ${c.shx ? Object.entries(c.shx).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("; ") : "(n/a)"}
${redFlags?.length ? `\nRed flags: ${redFlags.join(", ")}` : ""}
${differentials?.length ? `\nDifferentials clinician expects student to consider:\n${differentials.map((d) => `  - ${d.dx} (${d.likelihood}${d.why ? `: ${d.why}` : ""})`).join("\n")}` : ""}`;
}

function formatRubric(r: RubricSchema): string {
  return r.sections
    .map(
      (s) =>
        `## ${s.label} (id: ${s.id}, weight: ${s.weight}${s.mustPass ? ", MUST PASS" : ""})\n` +
        s.criteria.map((c) => `  - [${c.id}] ${c.label} (${c.points}pt)${c.hint ? ` — ${c.hint}` : ""}`).join("\n")
    )
    .join("\n\n");
}
