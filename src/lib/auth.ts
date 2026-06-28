import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, users } from "./db";

const DEMO = process.env.DEMO_MODE === "true";
const DEMO_CLERK_ID = "demo-user";

/**
 * Resolve the platform user row for the currently signed-in Clerk user.
 * Lazily creates the row if it doesn't exist (just-in-time provisioning).
 *
 * In DEMO_MODE, Clerk is bypassed entirely and a single seeded demo user is
 * returned (self-provisioned on first call) so the app runs with no auth keys.
 */
export async function getOrCreateUser() {
  if (DEMO) {
    const existing = await db.select().from(users).where(eq(users.clerkId, DEMO_CLERK_ID));
    if (existing.length) return existing[0];
    const inserted = await db
      .insert(users)
      .values({
        clerkId: DEMO_CLERK_ID,
        email: "demo@forgenmed.local",
        displayName: "Demo Student",
        university: "usyd",
        yearOfStudy: 4,
      })
      .returning();
    return inserted[0];
  }

  const { userId } = await auth();
  if (!userId) return null;

  const existing = await db.select().from(users).where(eq(users.clerkId, userId));
  if (existing.length) return existing[0];

  const clerk = await currentUser();
  const email =
    clerk?.primaryEmailAddress?.emailAddress ??
    clerk?.emailAddresses[0]?.emailAddress ??
    "unknown@forgenmed.local";

  const inserted = await db
    .insert(users)
    .values({
      clerkId: userId,
      email,
      displayName: clerk?.firstName ? `${clerk.firstName} ${clerk.lastName ?? ""}`.trim() : null,
    })
    .returning();

  return inserted[0];
}

export async function requireUser() {
  const user = await getOrCreateUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}
