"use client";

import Link from "next/link";
import { RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Route-group error boundary: a server-action throw mid-exam must never strand
 * the student on Next's default error screen. Their transcript is safe
 * server-side — say so, and give them a way back.
 */
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container py-16 max-w-lg text-center space-y-4">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">
        Don&apos;t worry — everything you&apos;ve done in your station is saved on the server. Try
        again, or head to your history to resume the attempt.
      </p>
      <div className="flex items-center justify-center gap-3">
        <Button onClick={reset}>
          <RefreshCcw className="h-4 w-4 mr-1" /> Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/attempts">My attempts</Link>
        </Button>
      </div>
    </div>
  );
}
