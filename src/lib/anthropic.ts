import Anthropic from "@anthropic-ai/sdk";
import { env } from "./env";

/**
 * Build an Anthropic client. When a user has BYO key, pass it through.
 * Otherwise use platform key. Helicone proxy is opt-in for observability.
 */
export function getAnthropic(opts?: { byoApiKey?: string | null }) {
  const apiKey = opts?.byoApiKey || env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("No Anthropic API key configured (platform key or BYO key required).");
  }

  const useHelicone = !opts?.byoApiKey && !!env.HELICONE_API_KEY;
  return new Anthropic({
    apiKey,
    baseURL: useHelicone ? env.HELICONE_BASE_URL : undefined,
    defaultHeaders: useHelicone
      ? { "Helicone-Auth": `Bearer ${env.HELICONE_API_KEY}` }
      : undefined,
  });
}

export function resolveModels(user: {
  planTier?: "free" | "premium" | "byo_key" | null;
  modelConfig?: { patientModel?: string; examinerModel?: string } | null;
}): { patient: string; examiner: string } {
  const tier = user.planTier ?? "free";
  if (tier === "byo_key") {
    return {
      patient: user.modelConfig?.patientModel ?? env.PLATFORM_FREE_MODEL,
      examiner: user.modelConfig?.examinerModel ?? env.PLATFORM_FREE_MODEL,
    };
  }
  if (tier === "premium") {
    return {
      patient: env.PLATFORM_PREMIUM_MODEL,
      examiner: env.PLATFORM_PREMIUM_MODEL,
    };
  }
  return {
    patient: env.PLATFORM_FREE_MODEL,
    examiner: env.PLATFORM_FREE_MODEL,
  };
}
