import Link from "next/link";

export const dynamic = "force-dynamic";

export default function AboutPage() {
  return (
    <div className="container max-w-3xl py-12">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
        ← Back home
      </Link>
      <h1 className="text-4xl font-bold mt-4 mb-6">About forGenMed</h1>
      <div className="space-y-4 text-muted-foreground leading-relaxed">
        <p>
          UWA final-year students prepare for high-stakes OSCEs with a handful of static PDFs,
          scarce peer role-play, and expensive weekend courses. There&apos;s no affordable way to
          <em> rehearse the actual conversation</em> and get examiner-grade feedback. forGenMed
          fills that gap.
        </p>
        <h2 className="text-xl font-semibold text-foreground">How a station works</h2>
        <ol className="list-decimal list-inside space-y-2">
          <li>Read the candidate instructions — exactly as they&apos;d appear on the door.</li>
          <li>Take a history from the AI patient. They volunteer what a real patient would; the rest you have to ask for. They will never name the diagnosis.</li>
          <li>Walk the station&apos;s remaining phases: review the examination findings, then answer the examiner&apos;s clinical-reasoning and management questions — just like the real integrated station.</li>
          <li>Finish (or run out of time — your transcript is safe either way).</li>
          <li>An AI examiner marks the whole encounter against the station&apos;s <strong className="text-foreground">exact UWA rubric</strong>: each criterion on the 7-point scale with cited evidence, an independent section-overall judgement, an empathy mark, a 0–6 global score, and any must-pass critical-error gates.</li>
          <li>Study the debrief: what you missed, the model answer, and the few changes that matter most. Then tell us if the marking felt fair — that signal tunes the examiner.</li>
        </ol>
        <h2 className="text-xl font-semibold text-foreground">What it is (and isn&apos;t)</h2>
        <p>
          forGenMed is an educational exam-practice tool. It is not a medical device, not
          diagnostic software and never a substitute for clinical training. Cases are authored
          teaching scenarios; verify clinical content against current guidelines.
        </p>
        <p className="text-sm border-t pt-4">
          Currently in closed beta with UWA final-year students, running one complete flagship
          station end-to-end — history, examination findings, clinical reasoning and management —
          with more stations following as the format is proven.
        </p>
      </div>
    </div>
  );
}
