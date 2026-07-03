import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "forGenMed — AI OSCE practice for UWA medical students",
  description:
    "Take a history from a live AI patient and get examiner-grade marking against UWA's exact OSCE rubric — per-criterion labels, section judgements, empathy and global score, with evidence cited from your own transcript.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
};

const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const tree = (
    <html lang="en-AU">
      <body className="min-h-screen bg-background font-sans">{children}</body>
    </html>
  );
  // In demo mode there are no Clerk keys, so skip the provider entirely.
  return DEMO ? tree : <ClerkProvider>{tree}</ClerkProvider>;
}
