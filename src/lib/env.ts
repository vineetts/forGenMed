import { z } from "zod";

// Treat empty-string env vars (common in .env files and CI) as "unset".
const emptyToUndefined = (v: unknown) => (v === "" ? undefined : v);
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());

const schema = z.object({
  DATABASE_URL: optionalUrl,
  ANTHROPIC_API_KEY: optionalString,
  HELICONE_API_KEY: optionalString,
  HELICONE_BASE_URL: z.string().url().default("https://anthropic.helicone.ai"),
  PLATFORM_FREE_MODEL: z.string().default("claude-haiku-4-5"),
  PLATFORM_PREMIUM_MODEL: z.string().default("claude-sonnet-4-6"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export const env = schema.parse({
  DATABASE_URL: process.env.DATABASE_URL,
  ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
  HELICONE_API_KEY: process.env.HELICONE_API_KEY,
  HELICONE_BASE_URL: process.env.HELICONE_BASE_URL,
  PLATFORM_FREE_MODEL: process.env.PLATFORM_FREE_MODEL,
  PLATFORM_PREMIUM_MODEL: process.env.PLATFORM_PREMIUM_MODEL,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NODE_ENV: process.env.NODE_ENV,
});
