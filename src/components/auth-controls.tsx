"use client";

import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";

const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

/** Top-right controls for the marketing landing header. */
export function LandingAuthControls() {
  if (DEMO) {
    return (
      <>
        <Link href="/dashboard" className="text-sm font-medium hover:text-primary">
          Dashboard
        </Link>
        <DemoBadge />
      </>
    );
  }
  return (
    <>
      <SignedOut>
        <SignInButton mode="modal">
          <button className="text-sm font-medium hover:text-primary">Sign in</button>
        </SignInButton>
        <Link
          href="/sign-up"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
        >
          Start practising
        </Link>
      </SignedOut>
      <SignedIn>
        <Link href="/dashboard" className="text-sm font-medium hover:text-primary">
          Dashboard
        </Link>
        <UserButton afterSignOutUrl="/" />
      </SignedIn>
    </>
  );
}

/** Avatar/menu for the authenticated app header. */
export function AppAuthControls() {
  if (DEMO) return <DemoUser />;
  return <UserButton afterSignOutUrl="/" />;
}

function DemoUser() {
  return (
    <div className="flex items-center gap-2">
      <DemoBadge />
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-semibold">
        DS
      </div>
    </div>
  );
}

function DemoBadge() {
  return (
    <span className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
      Demo
    </span>
  );
}
