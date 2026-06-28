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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en-AU">
        <body className="min-h-screen bg-background font-sans">{children}</body>
      </html>
    </ClerkProvider>
  );
}
