import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "forGenMed — AI OSCE Practice for Australian Medical Students",
  description:
    "Practice OSCE history-taking stations with an AI simulated patient. Detailed examiner feedback, Australian clinical context, coaching tips. Built for med students at Sydney, Melbourne, Monash, UNSW, UQ and beyond.",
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
