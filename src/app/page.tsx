import Link from "next/link";
import { Stethoscope, MessageSquare, Target, Sparkles } from "lucide-react";
import { LandingAuthControls } from "@/components/auth-controls";

export const dynamic = "force-dynamic";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
            <Stethoscope className="h-6 w-6 text-primary" />
            forGenMed
          </Link>
          <nav className="flex items-center gap-4">
            <LandingAuthControls />
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="container py-20 md:py-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1 text-xs font-medium mb-6">
              <Sparkles className="h-3 w-3 text-primary" />
              Closed beta — built for UWA final-year OSCEs
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              The AI examiner that marks your station{" "}
              <span className="text-primary">like the real UWA exam.</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              Practise the full station, alone, unlimited. Take a history from a live AI patient,
              review the examination findings, answer the examiner&apos;s reasoning and management
              probes — then get examiner-grade marking against UWA&apos;s exact rubric: the 7-point
              scale section-by-section, empathy and global scores, must-pass gates, with the
              evidence cited from your own transcript.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/dashboard"
                className="rounded-md bg-primary px-6 py-3 text-base font-medium text-primary-foreground hover:opacity-90"
              >
                Start a station
              </Link>
              <Link
                href="/about"
                className="rounded-md border px-6 py-3 text-base font-medium hover:bg-muted"
              >
                How it works
              </Link>
            </div>
          </div>
        </section>

        <section className="container pb-24">
          <div className="grid gap-6 md:grid-cols-3">
            <FeatureCard
              icon={<MessageSquare className="h-6 w-6 text-primary" />}
              title="A patient who won't hand you the answer"
              body="The AI patient volunteers what a real patient would, reveals the rest only when you ask the right question, and never names the diagnosis."
            />
            <FeatureCard
              icon={<Target className="h-6 w-6 text-primary" />}
              title="UWA's exact rubric, not a generic checklist"
              body="Marked on the real station structure: per-criterion labels (PD…E), an independent section-overall judgement, empathy, and a 0–6 global score."
            />
            <FeatureCard
              icon={<Stethoscope className="h-6 w-6 text-primary" />}
              title="Debrief like a real exam"
              body="Every judgement cites your transcript. See what you missed, the model answer for the station, and the 2–3 changes that lift your mark most."
            />
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} forGenMed. Educational simulation only — not medical advice.</p>
          <div className="flex gap-6">
            <Link href="/about" className="hover:text-foreground">About</Link>
            <Link href="/legal" className="hover:text-foreground">Terms &amp; privacy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-lg border p-6">
      <div className="mb-4">{icon}</div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
