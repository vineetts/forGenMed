import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, users } from "./db";

/**
 * Resolve the platform user row for the currently signed-in Clerk user.
 * Lazily creates the row if it doesn't exist (just-in-time provisioning).
 */
export async function getOrCreateUser() {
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
