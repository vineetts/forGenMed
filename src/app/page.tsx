import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { Stethoscope, MessageSquare, Target, Sparkles } from "lucide-react";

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
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="container py-20 md:py-32">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border bg-muted/50 px-3 py-1 text-xs font-medium mb-6">
              <Sparkles className="h-3 w-3 text-primary" />
              AI-powered OSCE practice for Australian med students
            </div>
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight">
              Pass your OSCE with{" "}
              <span className="text-primary">confidence, not luck.</span>
            </h1>
            <p className="mt-6 text-lg text-muted-foreground">
              Practice history-taking with a realistic AI patient. Get instant,
              examiner-grade feedback against the marking rubric your university uses.
              Built by clinicians for students at USyd, UniMelb, Monash, UNSW, UQ and beyond.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/dashboard"
                className="rounded-md bg-primary px-6 py-3 text-base font-medium text-primary-foreground hover:opacity-90"
              >
                Start your first station
              </Link>
              <Link
                href="/cases"
                className="rounded-md border px-6 py-3 text-base font-medium hover:bg-muted"
              >
                Browse cases
              </Link>
            </div>
          </div>
        </section>

        <section className="container pb-24">
          <div className="grid gap-6 md:grid-cols-3">
            <FeatureCard
              icon={<MessageSquare className="h-6 w-6 text-primary" />}
              title="Realistic AI patient"
              body="Talk to a simulated patient that stays in character, only reveals info when asked properly, and has Australian context — Medicare, GP, ED, PBS meds."
            />
            <FeatureCard
              icon={<Target className="h-6 w-6 text-primary" />}
              title="Examiner-grade scoring"
              body="Detailed feedback against a real OSCE rubric. See what you missed, what you nailed, and exactly how to improve next time."
            />
            <FeatureCard
              icon={<Stethoscope className="h-6 w-6 text-primary" />}
              title="Coaching, not just testing"
              body="Track weak areas across systems. Get personalised next-station recommendations. Build the habits that make great clinicians."
            />
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} forGenMed. Educational use only — not medical advice.</p>
          <div className="flex gap-6">
            <Link href="/about" className="hover:text-foreground">About</Link>
            <Link href="/cases" className="hover:text-foreground">Cases</Link>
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
