import { z } from "zod";

// Treat empty-string env vars (common in .env files and CI) as "unset".
const emptyToUndefined = (v: unknown) => (v === "" ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());

const schema = z.object({
  DATABASE_URL: optionalUrl,
  ANTHROPIC_API_KEY: optionalString,
  // v1.0 cost discipline (NFR-COST-01): Haiku patient / Sonnet examiner, pinned
  // via env — never tier-dependent. BYO-key/tier logic is parked (OVERVIEW §7 ⚪).
  PATIENT_MODEL: z.string().default("claude-haiku-4-5"),
  EXAMINER_MODEL: z.string().default("claude-sonnet-4-6"),
  // Comma-separated alpha allowlist (FR-AUTH-02). Empty/unset = allow any
  // signed-in user (pre-alpha convenience); set it before recruiting students.
  ALLOWLIST_EMAILS: optionalString,
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export const env = schema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  PATIENT_MODEL: process.env.PATIENT_MODEL,
  EXAMINER_MODEL: process.env.EXAMINER_MODEL,
  ALLOWLIST_EMAILS: process.env.ALLOWLIST_EMAILS,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NODE_ENV: process.env.NODE_ENV,
});

export function allowlist(): string[] | null {
  if (!env.ALLOWLIST_EMAILS) return null;
  return env.ALLOWLIST_EMAILS.split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}
