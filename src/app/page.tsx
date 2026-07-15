import Link from "next/link";
import {
  Stethoscope,
  MessageSquare,
  Target,
  Sparkles,
  ArrowRight,
  ClipboardList,
  Layers,
  GraduationCap,
  ListChecks,
  Gauge,
  BookOpenCheck,
  ShieldCheck,
  Lock,
} from "lucide-react";
import { LandingAuthControls } from "@/components/auth-controls";
import { ThemeToggle } from "@/components/theme-toggle";
import { SegmentMeter } from "@/components/ui/segment-meter";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

// Decorative phase-rail nodes for the hero product-mock panel (design spec §2).
// Purely presentational — not derived from any real attempt/station state.
const MOCK_PHASE_NODES = [
  { code: "Hx", mark: "✓", state: "done" as const },
  { code: "CR", mark: "●", state: "current" as const },
  { code: "Mx", mark: "○", state: "upcoming" as const },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-border/60 sticky top-0 z-30 bg-background/70 backdrop-blur-xl">
        <div className="container flex h-16 items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 font-display font-semibold text-lg tracking-tight"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-aurora text-white">
              <Stethoscope className="h-[18px] w-[18px]" />
            </span>
            forGenMed
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <a href="#how-it-works" className="hover:text-foreground transition">How it works</a>
            <a href="#why-forgenmed" className="hover:text-foreground transition">Why forGenMed</a>
            <a href="#rubric" className="hover:text-foreground transition">The rubric</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LandingAuthControls />
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl dark:bg-violet-500/25"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute top-24 right-0 h-80 w-80 rounded-full bg-fuchsia-500/15 blur-3xl dark:bg-fuchsia-500/20"
          />
          {/* Faint engineering-grid backdrop, layered over the aurora blobs. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-grid mask-fade-radial"
          />
          <div className="container py-20 md:py-32 relative">
            <div className="grid gap-16 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
              <div className="max-w-3xl">
                <div
                  className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 backdrop-blur px-3.5 py-1.5 mb-8"
                  style={{ animationDelay: "0ms" }}
                >
                  <Sparkles className="h-3.5 w-3.5 text-fuchsia-500" />
                  <span className="microlabel">Free for UWA final-years — closed beta</span>
                </div>
                <h1
                  className="animate-fade-up font-display text-4xl md:text-7xl font-extrabold tracking-tight leading-[1.05]"
                  style={{ animationDelay: "80ms" }}
                >
                  The AI examiner that marks your station{" "}
                  <span className="text-aurora">like the real UWA exam.</span>
                </h1>
                <p
                  className="animate-fade-up mt-6 text-lg text-muted-foreground max-w-2xl"
                  style={{ animationDelay: "160ms" }}
                >
                  Practise the full station, alone, unlimited. Take a history from a live AI
                  patient, walk the station&apos;s phases — findings, investigations, reasoning,
                  management — then get examiner-grade marking against UWA&apos;s exact rubric,
                  with every judgement cited from your own transcript.
                </p>
                <div
                  className="animate-fade-up mt-9 flex flex-wrap items-center gap-4"
                  style={{ animationDelay: "240ms" }}
                >
                  <Link
                    href="/dashboard"
                    className="btn-shine group inline-flex items-center gap-2 rounded-full bg-aurora px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-fuchsia-500/25 transition hover:shadow-fuchsia-500/40 hover:brightness-110"
                  >
                    Start a station
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <a
                    href="#how-it-works"
                    className="rounded-full border border-border px-7 py-3.5 text-base font-semibold hover:bg-muted transition"
                  >
                    How it works
                  </a>
                </div>
                <p className="mt-6 text-sm text-muted-foreground">
                  No card. No catch. Built for one exam: yours.
                </p>
              </div>

              {/* Decorative product-mock readout. Hidden from AT and below lg —
                  a fake mini-readout, no real attempt/station data. */}
              <div aria-hidden className="hidden lg:block">
                <div className="ring-aurora mx-auto w-fit rounded-2xl p-1">
                  <div className="glass animate-float w-full max-w-sm rounded-2xl p-6">
                    {/* row 1 */}
                    <div className="flex items-center justify-between gap-3">
                      <span className="microlabel">STATION — ABHEALTH · ARF</span>
                      <span className="h-2 w-2 shrink-0 rounded-full bg-success animate-pulse-dot" />
                    </div>

                    {/* row 2: phase rail mock */}
                    <div className="mt-5 flex items-center">
                      {MOCK_PHASE_NODES.map((node, i) => (
                        <div key={node.code} className="flex flex-1 items-center last:flex-none">
                          <div className="flex flex-col items-center gap-1">
                            <span
                              className={cn(
                                "flex h-7 w-7 items-center justify-center rounded-md border font-mono text-xs",
                                node.state === "done" &&
                                  "border-success/40 bg-success/15 text-success",
                                node.state === "current" &&
                                  "border-transparent bg-aurora text-white shadow-[0_0_10px_1px_rgba(217,70,239,0.45)]",
                                node.state === "upcoming" && "border-border text-muted-foreground"
                              )}
                            >
                              {node.mark}
                            </span>
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {node.code}
                            </span>
                          </div>
                          {i < MOCK_PHASE_NODES.length - 1 && (
                            <span className="mx-1.5 h-px flex-1 bg-border" />
                          )}
                        </div>
                      ))}
                    </div>

                    {/* row 3: timer + aurora rail */}
                    <div className="mt-5">
                      <div className="font-mono text-sm font-semibold tabular-nums">05:23</div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div className="h-full w-[60%] rounded-full bg-aurora" />
                      </div>
                    </div>

                    {/* row 4: history segment meter */}
                    <div className="mt-5">
                      <div className="microlabel mb-1.5">HISTORY</div>
                      <SegmentMeter total={6} value={4} tone="good" label="Above Expectation" />
                    </div>

                    {/* row 5: global score */}
                    <div className="mt-5 flex items-center justify-between">
                      <span className="microlabel">GLOBAL SCORE</span>
                      <span className="font-mono text-2xl font-bold tabular-nums">5 / 6</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- The gap ---------- */}
        <section className="container pb-4">
          <p className="max-w-3xl text-sm md:text-base text-muted-foreground leading-relaxed border-l-2 border-fuchsia-500/40 pl-5">
            Between a generic Australia-wide question bank, a scarce peer role-play partner, and
            a stack of static PDFs, there&apos;s no affordable way to rehearse the actual
            conversation and get marked like the real thing — the student never marks their own
            work, an examiner does. That&apos;s the gap forGenMed fills.
          </p>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how-it-works" className="container py-20 md:py-28 scroll-mt-16">
          <div className="max-w-2xl mb-14">
            <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight">
              One station, start to finish
            </h2>
            <p className="mt-3 text-muted-foreground">
              Exactly the shape of the real exam — no shortcuts, no history-only slice.
            </p>
          </div>
          <div className="relative grid gap-8 md:grid-cols-4">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-5 hidden h-px bg-border md:block"
            />
            <StepCard
              step={1}
              icon={<ClipboardList className="h-5 w-5" />}
              title="Read the door note"
              body="The exact candidate instructions you'd see outside the station."
            />
            <StepCard
              step={2}
              icon={<MessageSquare className="h-5 w-5" />}
              title="Take the history"
              body="A live AI patient volunteers what a real patient would, and reveals the rest only when you ask right — never the diagnosis."
            />
            <StepCard
              step={3}
              icon={<Layers className="h-5 w-5" />}
              title="Walk every phase"
              body="Examination findings, investigations, clinical reasoning, management — whatever this station declares, in order."
            />
            <StepCard
              step={4}
              icon={<GraduationCap className="h-5 w-5" />}
              title="Get marked, properly"
              body="An AI examiner scores the whole encounter against the station's exact UWA rubric, evidence cited from your own words."
            />
          </div>
        </section>

        {/* ---------- Why forGenMed ---------- */}
        <section id="why-forgenmed" className="container py-20 md:py-28 scroll-mt-16 border-t">
          <div className="max-w-2xl mb-14">
            <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight">
              Why forGenMed
            </h2>
            <p className="mt-3 text-muted-foreground">
              Not a question bank. An examiner.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            <FeatureCard
              className="md:col-span-2"
              icon={<MessageSquare className="h-5 w-5" />}
              tint="from-violet-500/15 to-violet-500/5 text-violet-500"
              title="A patient who won't hand you the answer"
              body="The AI patient volunteers what a real patient would, reveals the rest only when you ask the right question, and never names the diagnosis."
            />
            <FeatureCard
              className="md:col-span-1"
              icon={<Target className="h-5 w-5" />}
              tint="from-fuchsia-500/15 to-fuchsia-500/5 text-fuchsia-500"
              title="UWA's exact rubric, not a generic checklist"
              body="Marked the way UWA actually marks: a done/not-done checklist per criterion, plus an independent, holistic section-quality judgement — never derived from each other."
            />
            <FeatureCard
              className="md:col-span-1"
              icon={<Stethoscope className="h-5 w-5" />}
              tint="from-orange-400/15 to-orange-400/5 text-orange-500"
              title="Debrief like a real exam"
              body="Every judgement cites your transcript. See what you missed, the model answer for the station, and the 2–3 changes that lift your mark most."
            />
            <FeatureCard
              className="md:col-span-2"
              icon={<BookOpenCheck className="h-5 w-5" />}
              tint="from-violet-500/15 to-fuchsia-500/5 text-violet-500"
              title="Eleven stations, every specialty"
              body="Aboriginal Health, Anaesthetics, Emergency, ENT, Surgery, Oncology, Palliative Care and more — the same examiner-grade marking against each station's real UWA rubric."
            />
          </div>
        </section>

        {/* ---------- Rubric fidelity ---------- */}
        <section id="rubric" className="container py-20 md:py-28 scroll-mt-16 border-t">
          <div className="max-w-2xl mb-14">
            <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight">
              Marked on two scales, because UWA uses two
            </h2>
            <p className="mt-3 text-muted-foreground">
              Real UWA mark sheets don&apos;t use one flat ladder — they separate
              &ldquo;did you do this&rdquo; from &ldquo;how well.&rdquo; We built the examiner to
              match, criterion by criterion.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="glass rounded-2xl p-7">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/15 to-violet-500/5 text-violet-500">
                <ListChecks className="h-5 w-5" />
              </div>
              <h3 className="font-display tracking-tight text-lg font-semibold mb-1">
                Per criterion — a checklist
              </h3>
              <p className="text-sm text-muted-foreground mb-5">
                Did you cover it, at all? Cited to the exact turn in your transcript.
              </p>
              <div className="mb-5">
                <SegmentMeter total={3} value={2} tone="good" label="Done" />
              </div>
              <div className="flex flex-wrap gap-2">
                {["Not done", "Partially done", "Done"].map((label) => (
                  <span
                    key={label}
                    className="rounded-full border px-3 py-1 font-mono text-[11px] font-semibold bg-background/60"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
            <div className="glass rounded-2xl p-7">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500/15 to-fuchsia-500/5 text-fuchsia-500">
                <Gauge className="h-5 w-5" />
              </div>
              <h3 className="font-display tracking-tight text-lg font-semibold mb-1">
                Section overall — a quality call
              </h3>
              <p className="text-sm text-muted-foreground mb-5">
                The examiner's independent, holistic judgement — never an average of the checklist.
              </p>
              <div className="mb-5">
                <SegmentMeter total={6} value={3} tone="mid" label="Meets Expectation" />
              </div>
              <div className="flex flex-wrap gap-2">
                {["Poor", "Below Expectation", "Meets Expectation", "Above Expectation", "Excellent"].map(
                  (label) => (
                    <span
                      key={label}
                      className="rounded-full border px-3 py-1 font-mono text-[11px] font-semibold bg-background/60"
                    >
                      {label}
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
          <p className="mt-6 text-sm text-muted-foreground max-w-2xl">
            Plus an empathy mark, a global score on the station&apos;s own scale, and any
            must-pass critical-error gates — all stored as data from the real mark sheet, never
            hardcoded.
          </p>
        </section>

        {/* ---------- Access / final CTA ---------- */}
        <section className="border-t relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-600/10 via-fuchsia-500/5 to-orange-400/10"
          />
          <div className="container py-20 md:py-28 relative">
            <div className="grid gap-10 md:grid-cols-2 md:items-center">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 backdrop-blur px-3.5 py-1.5 mb-6">
                  <ShieldCheck className="h-3.5 w-3.5 text-violet-500" />
                  <span className="microlabel">Free during the closed beta</span>
                </div>
                <h2 className="font-display text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
                  Built for one exam. Yours.
                </h2>
                <p className="mt-4 text-muted-foreground max-w-md">
                  forGenMed is free for UWA final-year students while we validate the AI examiner
                  — no card, no hidden tier. Access is allowlisted; sign in with your student
                  email to check yours.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href="/dashboard"
                    className="btn-shine group inline-flex items-center gap-2 rounded-full bg-aurora px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-fuchsia-500/25 transition hover:shadow-fuchsia-500/40 hover:brightness-110"
                  >
                    Start a station
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                  <Link
                    href="/about"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition"
                  >
                    Read more about how it works
                  </Link>
                </div>
              </div>
              <div className="glass rounded-2xl p-7 text-sm text-muted-foreground space-y-3">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-foreground" />
                  <span className="microlabel">Not on the list yet?</span>
                </div>
                <p>
                  Access is limited to a small cohort of UWA final-years while the AI examiner is
                  validated against the real rubric. Contact the team with your student email to
                  be added.
                </p>
                <p className="text-xs pt-2 border-t">
                  Educational simulation only — not a medical device, not a substitute for
                  clinical training.
                </p>
              </div>
            </div>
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

function StepCard({
  step,
  icon,
  title,
  body,
}: {
  step: number;
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  const numeral = String(step).padStart(2, "0");
  return (
    <div className="relative">
      <div className="flex items-center gap-3 mb-3">
        <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-aurora text-white">
          {icon}
        </div>
        <span className="microlabel">{numeral}</span>
      </div>
      <h3 className="font-display tracking-tight text-base font-semibold mb-1.5">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}

function FeatureCard({
  icon,
  tint,
  title,
  body,
  className,
}: {
  icon: React.ReactNode;
  tint: string;
  title: string;
  body: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "glass rounded-2xl p-6 transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-violet-500/10",
        className
      )}
    >
      <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${tint}`}>
        {icon}
      </div>
      <h3 className="font-display tracking-tight text-lg font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
    </div>
  );
}
