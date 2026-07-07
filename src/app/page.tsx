import Link from "next/link";
import { Stethoscope, MessageSquare, Target, Sparkles, ArrowRight } from "lucide-react";
import { LandingAuthControls } from "@/components/auth-controls";
import { ThemeToggle } from "@/components/theme-toggle";

export const dynamic = "force-dynamic";

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border/60 sticky top-0 z-30 bg-background/70 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-aurora text-white">
              <Stethoscope className="h-4.5 w-4.5 h-[18px] w-[18px]" />
            </span>
            forGenMed
          </Link>
          <nav className="flex items-center gap-2">
            <ThemeToggle />
            <LandingAuthControls />
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          {/* Aurora glow — pure decoration */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl dark:bg-violet-500/25"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute top-24 right-0 h-80 w-80 rounded-full bg-fuchsia-500/15 blur-3xl dark:bg-fuchsia-500/20"
          />
          <div className="container py-20 md:py-32 relative">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 backdrop-blur px-3.5 py-1.5 text-xs font-semibold mb-8">
                <Sparkles className="h-3.5 w-3.5 text-fuchsia-500" />
                Closed beta — built for UWA final-year OSCEs
              </div>
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight leading-[1.05]">
                The AI examiner that marks your station{" "}
                <span className="text-aurora">like the real UWA exam.</span>
              </h1>
              <p className="mt-6 text-lg text-muted-foreground max-w-2xl">
                Practise the full station, alone, unlimited. Take a history from a live AI patient,
                review the examination findings, answer the examiner&apos;s reasoning and management
                probes — then get examiner-grade marking against UWA&apos;s exact rubric: the 7-point
                scale section-by-section, empathy and global scores, must-pass gates, with the
                evidence cited from your own transcript.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  href="/dashboard"
                  className="group inline-flex items-center gap-2 rounded-full bg-aurora px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-fuchsia-500/25 transition hover:shadow-fuchsia-500/40 hover:brightness-110"
                >
                  Start a station
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/about"
                  className="rounded-full border border-border px-7 py-3.5 text-base font-semibold hover:bg-muted transition"
                >
                  How it works
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="container pb-24">
          <div className="grid gap-6 md:grid-cols-3">
            <FeatureCard
              icon={<MessageSquare className="h-5 w-5" />}
              tint="from-violet-500/15 to-violet-500/5 text-violet-500"
              title="A patient who won't hand you the answer"
              body="The AI patient volunteers what a real patient would, reveals the rest only when you ask the right question, and never names the diagnosis."
            />
            <FeatureCard
              icon={<Target className="h-5 w-5" />}
              tint="from-fuchsia-500/15 to-fuchsia-500/5 text-fuchsia-500"
              title="UWA's exact rubric, not a generic checklist"
              body="Marked on the real station structure: per-criterion labels (PD…E), an independent section-overall judgement, empathy, and a 0–6 global score."
            />
            <FeatureCard
              icon={<Stethoscope className="h-5 w-5" />}
              tint="from-orange-400/15 to-orange-400/5 text-orange-500"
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

function FeatureCard({
  icon,
  tint,
  title,
  body,
}: {
  icon: React.ReactNode;
  tint: string;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-2xl border bg-card/60 backdrop-blur p-6 transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-violet-500/10">
      <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${tint}`}>
        {icon}
      </div>
      <h3 className="text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}
