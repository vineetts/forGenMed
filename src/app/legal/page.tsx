import Link from "next/link";

/** Closed-beta Terms + Privacy (NFR-SEC-04, NFR-REG). Plain-language, alpha-scoped. */
export default function LegalPage() {
  return (
    <div className="container max-w-3xl py-12 space-y-8">
      <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
        ← Back home
      </Link>

      <section className="space-y-3">
        <h1 className="text-3xl font-bold">Closed-beta terms</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">
          forGenMed is an <strong className="text-foreground">educational exam-practice tool</strong> for
          medical students. It simulates OSCE stations for revision purposes only. It is{" "}
          <strong className="text-foreground">not a medical device, not diagnostic software, and not
          clinical decision support</strong>; nothing it produces is medical advice, and it must never
          be used to inform the care of a real patient. Case content is authored for teaching;
          AI-generated feedback can be wrong. Access during the beta is free, personal, and may be
          changed or withdrawn at any time.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-2xl font-bold">Privacy</h2>
        <ul className="text-sm leading-relaxed text-muted-foreground list-disc list-inside space-y-2">
          <li>
            <strong className="text-foreground">What we store:</strong> your email and name (for login and
            the beta allowlist), your practice transcripts, scores, timings, and your fair/unfair
            feedback — kept server-side to run the product and improve the examiner.
          </li>
          <li>
            <strong className="text-foreground">AI processing:</strong> your typed utterances are sent to
            Anthropic (Claude) to generate the patient and examiner responses, with zero-retention /
            no-training settings. Don&apos;t include personal details about yourself or others in the chat.
          </li>
          <li>
            <strong className="text-foreground">No real patients:</strong> all cases are authored teaching
            scenarios. Never enter real patient information.
          </li>
          <li>
            <strong className="text-foreground">Your rights:</strong> ask us to export or delete your data
            at any time (Privacy Act 1988 / APPs apply).
          </li>
        </ul>
      </section>

      <p className="text-xs text-muted-foreground">
        Questions or data requests: contact the team via your beta invitation channel.
      </p>
    </div>
  );
}
