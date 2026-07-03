import Link from "next/link";
import { Lock } from "lucide-react";

/** Shown to authenticated users whose email is not on the alpha allowlist (FR-AUTH-02). */
export default function ClosedBetaPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md text-center space-y-4">
        <Lock className="h-10 w-10 mx-auto text-muted-foreground" />
        <h1 className="text-2xl font-bold">forGenMed is in closed beta</h1>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Access is currently limited to a small group of UWA final-year students while we
          validate the AI examiner. Your account isn&apos;t on the list yet — if you think it
          should be, contact the team with the email address you signed up with.
        </p>
        <Link href="/" className="text-sm text-primary hover:underline">
          Back to the home page
        </Link>
      </div>
    </div>
  );
}
