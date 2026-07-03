import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, users } from "./db";
import { allowlist } from "./env";

const DEMO = process.env.DEMO_MODE === "true";
const DEMO_CLERK_ID = "demo-user";

export type AuthResult =
  | { status: "ok"; user: typeof users.$inferSelect }
  | { status: "unauthenticated" }
  | { status: "not_allowlisted"; email: string };

/**
 * Resolve the platform user for the current session.
 * - DEMO_MODE: a single stub student (keyless local/demo runs) — FR-AUTH-03.
 * - Otherwise Clerk, then the alpha allowlist (FR-AUTH-02): if ALLOWLIST_EMAILS
 *   is set and the email isn't on it, the user is authenticated but not admitted.
 */
export async function resolveUser(): Promise<AuthResult> {
  if (DEMO) {
    const existing = await db.select().from(users).where(eq(users.clerkId, DEMO_CLERK_ID));
    if (existing.length) return { status: "ok", user: existing[0] };
    const inserted = await db
      .insert(users)
      .values({
        clerkId: DEMO_CLERK_ID,
        email: "demo@forgenmed.local",
        displayName: "Demo Student",
      })
      .returning();
    return { status: "ok", user: inserted[0] };
  }

  const { userId } = await auth();
  if (!userId) return { status: "unauthenticated" };

  const clerk = await currentUser();
  const email = (
    clerk?.primaryEmailAddress?.emailAddress ??
    clerk?.emailAddresses[0]?.emailAddress ??
    ""
  ).toLowerCase();

  const list = allowlist();
  if (list && !list.includes(email)) return { status: "not_allowlisted", email };

  const existing = await db.select().from(users).where(eq(users.clerkId, userId));
  if (existing.length) return { status: "ok", user: existing[0] };

  const inserted = await db
    .insert(users)
    .values({
      clerkId: userId,
      email: email || "unknown@forgenmed.local",
      displayName: clerk?.firstName
        ? `${clerk.firstName} ${clerk.lastName ?? ""}`.trim()
        : null,
    })
    .returning();
  return { status: "ok", user: inserted[0] };
}

/** Pages/actions that require an admitted user. Throws redirects otherwise. */
export async function requireUser() {
  const result = await resolveUser();
  if (result.status === "ok") return result.user;
  const { redirect } = await import("next/navigation");
  redirect(result.status === "not_allowlisted" ? "/closed-beta" : "/sign-in");
  throw new Error("unreachable");
}
