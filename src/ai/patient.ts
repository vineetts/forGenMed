import { getAnthropic } from "../lib/anthropic";
import { buildPatientSystemPrompt, type PatientPromptInput } from "./prompts/patient-system";
import { wrapStudentUtterance } from "./prompts/shared/safety";
import type { TranscriptTurn } from "../../drizzle/schema";

export interface PatientStreamInput {
  caseInput: PatientPromptInput;
  transcript: TranscriptTurn[];
  studentMessage: string;
  model: string;
  byoApiKey?: string | null;
}

export async function streamPatientResponse(input: PatientStreamInput) {
  const anthropic = getAnthropic({ byoApiKey: input.byoApiKey });
  const { blocks, hash } = buildPatientSystemPrompt(input.caseInput);

  const history = input.transcript.map((t) => ({
    role: t.role === "student" ? ("user" as const) : ("assistant" as const),
    content: t.role === "student" ? wrapStudentUtterance(t.content) : t.content,
  }));

  const messages = [
    ...history,
    { role: "user" as const, content: wrapStudentUtterance(input.studentMessage) },
  ];

  const stream = anthropic.messages.stream({
    model: input.model,
    max_tokens: 600,
    system: blocks,
    messages,
  });

  return { stream, promptHash: hash };
}
