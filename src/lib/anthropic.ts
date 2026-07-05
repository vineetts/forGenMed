import Anthropic from "@anthropic-ai/sdk";
import { env } from "./env";
import { resolveKey, type KeySource } from "./key-source";

/**
 * Anthropic client for a given user. Consults the CR2 key-source seam
 * (`resolveKey`) so BYO users automatically get their own key when the BYO
 * store is wired post-alpha. Managed is the default for the alpha (BD-5).
 * Returns the resolved source alongside the client so callers can log
 * source-attribution without ever touching the key material.
 */
export async function getAnthropicFor(
  userId?: string,
): Promise<{ client: Anthropic; source: KeySource }> {
  const { source, apiKey } = await resolveKey(userId);
  return { client: new Anthropic({ apiKey }), source };
}

/** Legacy accessor — managed only. Kept for scripts that don't have a user. */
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
