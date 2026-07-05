import { getAnthropicFor, resolvePatientModel } from "../lib/anthropic";
import { buildPatientSystemPrompt, type PatientPromptInput } from "./prompts/patient-system";
import { wrapStudentUtterance } from "./prompts/shared/safety";
import { MOCK_AI, mockPatientStream, type PatientStreamEvent } from "./mock";
import type { LlmUsage } from "../../drizzle/schema";
import type { KeySource } from "../lib/key-source";

export interface PatientTurnInput {
  caseInput: PatientPromptInput;
  /** Prior conversation, oldest first (patient opening line included). */
  history: { role: "student" | "patient" | "system"; content: string }[];
  studentMessage: string;
  /** User whose key source will drive the call (CR2). Optional in mock mode. */
  userId?: string;
}

export interface PatientStreamHandle {
  stream: AsyncIterable<PatientStreamEvent>;
  promptHash: string;
  model: string;
  /** Which key source drove the call ("managed" | "byo" | "mock"). */
  keySource: KeySource | "mock";
  /** Resolves once the stream ends; undefined in mock mode. */
  usage: () => LlmUsage | undefined;
}

const MAX_PATIENT_TOKENS = 600; // INFR-COST-01 cap

export async function streamPatientResponse(input: PatientTurnInput): Promise<PatientStreamHandle> {
  if (MOCK_AI) {
    return {
      stream: mockPatientStream(input.caseInput.patient, input.studentMessage),
      promptHash: "mock",
      model: "mock-patient",
      keySource: "mock",
      usage: () => undefined,
    };
  }

  const { client: anthropic, source: keySource } = await getAnthropicFor(input.userId);
  const model = resolvePatientModel();
  const { blocks, hash } = buildPatientSystemPrompt(input.caseInput);

  const messages = [
    ...input.history
      .filter((t) => t.role !== "system")
      .map((t) => ({
        role: t.role === "student" ? ("user" as const) : ("assistant" as const),
        content: t.role === "student" ? wrapStudentUtterance(t.content) : t.content,
      })),
    { role: "user" as const, content: wrapStudentUtterance(input.studentMessage) },
  ];

  let usage: LlmUsage | undefined;
  const raw = anthropic.messages.stream({
    model,
    max_tokens: MAX_PATIENT_TOKENS,
    system: blocks,
    messages,
  });

  // Capture usage from the final message once the stream completes.
  raw
    .finalMessage()
    .then((m) => {
      usage = m.usage as LlmUsage;
    })
    .catch(() => {});

  return {
    stream: raw as unknown as AsyncIterable<PatientStreamEvent>,
    promptHash: hash,
    model,
    keySource,
    usage: () => usage,
  };
}
