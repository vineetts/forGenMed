import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "forGenMed — AI OSCE practice for UWA medical students",
  description:
    "Practise complete UWA OSCE stations — history with a live AI patient, examination findings, reasoning and management — with examiner-grade marking against UWA's exact rubric: per-criterion labels, section judgements, empathy, global score and must-pass gates, evidence cited from your own transcript.",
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
