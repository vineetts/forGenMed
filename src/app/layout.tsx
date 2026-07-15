import type { Metadata } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "forGenMed — AI OSCE practice for UWA medical students",
  description:
    "Practise complete UWA OSCE stations — history with a live AI patient, examination findings, reasoning and management — with examiner-grade marking against UWA's exact rubric: per-criterion labels, section judgements, empathy, global score and must-pass gates, evidence cited from your own transcript.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
};

const DEMO = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

// Instrument-futurism type system (design spec §1.1): display face for
// headings/microlabels, mono face for data readouts. Body stays system sans.
const fontDisplay = Space_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font-display" });
const fontMono = JetBrains_Mono({ subsets: ["latin"], display: "swap", variable: "--font-mono" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const tree = (
    // suppressHydrationWarning: next-themes stamps the class on <html> pre-paint.
    <html lang="en-AU" suppressHydrationWarning>
      <body className={`min-h-screen bg-background font-sans ${fontDisplay.variable} ${fontMono.variable}`}>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
  // In demo mode there are no Clerk keys, so skip the provider entirely.
  return DEMO ? tree : <ClerkProvider>{tree}</ClerkProvider>;
}
