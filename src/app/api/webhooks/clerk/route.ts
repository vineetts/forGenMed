import { NextRequest } from "next/server";

/**
 * Stub Clerk webhook handler. JIT user provisioning happens via `getOrCreateUser`,
 * so this endpoint just acknowledges. Wire `svix` verification when we add deletion sync.
 */
export async function POST(_req: NextRequest) {
  return new Response("ok", { status: 200 });
}
