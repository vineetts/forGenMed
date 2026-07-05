/* ============================================================================
 * DESIGN 5 / CR2 — Anthropic key source (managed | BYO).
 *
 * SERVER-ONLY. This module reads `process.env.ANTHROPIC_API_KEY` and MUST NEVER
 * be imported by a client component. Next.js won't bundle it into the client
 * unless someone forces it — the seam guarantee (NT-BYOKEY / NFR-SEC-05).
 *
 * Contract (CR2):
 *   - `managed` — a platform-side key held in env; the default and only path
 *     a student needs (BD-5). For the alpha this is Vineet's own key (BD-6).
 *   - `byo` — a user-supplied key held server-side. NOT wired to a store in
 *     MVP (BD-5); the store hook is a no-op so the branch is deliberately
 *     inert. When post-alpha adds a settings UI + encrypted store, plug it in
 *     via `__setByoLookupForTest` in tests and its production twin.
 *
 * Never log or return `apiKey` anywhere except into the Anthropic client.
 * ========================================================================== */

export type KeySource = "managed" | "byo";
export interface ResolvedKey {
  source: KeySource;
  apiKey: string;
}

type ByoLookup = (userId?: string) => Promise<string | null>;

let byoLookup: ByoLookup = async () => null;

/**
 * Test-only hook to exercise the BYO branch of `resolveKey`. Real callers
 * MUST NOT touch this — flip the module state at startup only from tests.
 */
export function __setByoLookupForTest(fn: ByoLookup): void {
  if (process.env.NODE_ENV === "production") {
    throw new Error("__setByoLookupForTest called in production");
  }
  byoLookup = fn;
}
export function __resetByoLookupForTest(): void {
  byoLookup = async () => null;
}

/**
 * Resolve the Anthropic key to use for this user. BYO wins when present;
 * managed is the default. Throws only when NEITHER is available (a
 * misconfiguration).
 */
export async function resolveKey(userId?: string): Promise<ResolvedKey> {
  const byoKey = await byoLookup(userId);
  if (byoKey) return { source: "byo", apiKey: byoKey };
  const managed = process.env.ANTHROPIC_API_KEY;
  if (!managed) {
    throw new Error(
      "No Anthropic key available. Set ANTHROPIC_API_KEY (managed) or run with MOCK_AI=true for the keyless mock.",
    );
  }
  return { source: "managed", apiKey: managed };
}
