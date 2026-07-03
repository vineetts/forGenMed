import Anthropic from "@anthropic-ai/sdk";
import { env } from "./env";

export function getAnthropic() {
  if (!env.ANTHROPIC_API_KEY) {
    throw new Error(
      "ANTHROPIC_API_KEY is not set. Set it (or run with MOCK_AI=true for the keyless mock)."
    );
  }
  return new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
}

/** Haiku for the patient — believable is enough (OVERVIEW §6). */
export function resolvePatientModel(): string {
  return env.PATIENT_MODEL;
}

/** Sonnet for the examiner — the moat gets the quality spend (OVERVIEW §6). */
export function resolveExaminerModel(): string {
  return env.EXAMINER_MODEL;
}
