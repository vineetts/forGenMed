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
    return {
      status: "ok",
      user: await getOrCreateUser(DEMO_CLERK_ID, "demo@forgenmed.local", "Demo Student"),
    };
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

  return {
    status: "ok",
    user: await getOrCreateUser(
      userId,
      email || "unknown@forgenmed.local",
      clerk?.firstName ? `${clerk.firstName} ${clerk.lastName ?? ""}`.trim() : null,
    ),
  };
}

/**
 * Select-or-insert that survives the first-login race: a new user's first page
 * load fires several parallel server requests, each racing this path. The
 * loser's insert no-ops on UNIQUE(clerk_id) and re-selects the winner's row —
 * never a 500 on someone's very first interaction with the platform.
 */
async function getOrCreateUser(clerkId: string, email: string, displayName: string | null) {
  const existing = await db.select().from(users).where(eq(users.clerkId, clerkId));
  if (existing.length) return existing[0];

  const inserted = await db
    .insert(users)
    .values({ clerkId, email, displayName })
    .onConflictDoNothing()
    .returning();
  if (inserted.length) return inserted[0];

  const winner = await db.select().from(users).where(eq(users.clerkId, clerkId));
  if (!winner.length) throw new Error("User row vanished after conflict — check users table");
  return winner[0];
}

/** Pages/actions that require an admitted user. Throws redirects otherwise. */
export async function requireUser() {
  const result = await resolveUser();
  if (result.status === "ok") return result.user;
  const { redirect } = await import("next/navigation");
  redirect(result.status === "not_allowlisted" ? "/closed-beta" : "/sign-in");
  throw new Error("unreachable");
}
