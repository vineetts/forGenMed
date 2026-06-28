import Link from "next/link";

export const dynamic = "force-dynamic";

export default function AboutPage() {
  return (
    <div className="container max-w-3xl py-12">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
        ← Back home
      </Link>
      <h1 className="text-4xl font-bold mt-4 mb-6">About forGenMed</h1>
      <div className="prose prose-slate max-w-none">
        <p className="text-lg text-muted-foreground">
          forGenMed exists because Australian medical students don't get enough
          repeatable OSCE practice. Hospital sessions are limited, peer practice
          is hit-or-miss, and most international OSCE prep platforms miss the
          local context — Medicare, PBS, ED vs ER, cultural safety.
        </p>
        <h2>What we believe</h2>
        <ul>
          <li><strong>Practice should be available 24/7.</strong> A good week of clinic shouldn't be the only chance to practise a thyroid history.</li>
          <li><strong>Feedback beats grading.</strong> A score is useless without "here's the specific moment you missed the red flag, and here's how to ask differently next time."</li>
          <li><strong>Patients are people, not symptom lists.</strong> Our simulated patients have ICE, hidden agendas, and personalities. Just like the real exam.</li>
          <li><strong>Australian context matters.</strong> If you can't reflexively say "Karvea" or ask about Aboriginality respectfully, you'll wobble on exam day.</li>
        </ul>
        <h2>How it works</h2>
        <ol>
          <li>Pick a case from the library.</li>
          <li>Read the door note, then start the timer.</li>
          <li>Take a history from the AI patient — they only volunteer information when asked properly.</li>
          <li>End the station. The AI examiner marks your transcript against a real Australian history-taking rubric and gives you 3–5 specific coaching tips.</li>
          <li>Track your weak areas across systems on your dashboard.</li>
        </ol>
        <p className="text-sm text-muted-foreground mt-8 border-t pt-4">
          For educational practice only — not medical advice. Built by clinicians and students for clinicians and students.
        </p>
      </div>
    </div>
  );
}
