"use client";

import { useState, useTransition } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { submitFeedbackAction } from "@/actions/submit-feedback";

/** FR-FB: the examiner-trust pulse. One verdict per user per score. */
export function FeedbackWidget({
  scoreId,
  attemptId,
  existing,
}: {
  scoreId: string;
  attemptId: string;
  existing: { rating: "fair" | "unfair"; comment: string | null } | null;
}) {
  const [rating, setRating] = useState<"fair" | "unfair" | null>(null);
  const [comment, setComment] = useState("");
  const [pending, start] = useTransition();

  if (existing) {
    return (
      <Card>
        <CardContent className="py-4 text-sm text-muted-foreground">
          You rated this marking <span className="font-semibold text-foreground">{existing.rating}</span>
          {existing.comment ? <> — “{existing.comment}”</> : null}. Thanks — this signal directly
          tunes the examiner.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Was this marking fair?</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={rating === "fair" ? "default" : "outline"}
            size="sm"
            onClick={() => setRating("fair")}
          >
            <ThumbsUp className="h-4 w-4 mr-1" /> Fair
          </Button>
          <Button
            type="button"
            variant={rating === "unfair" ? "destructive" : "outline"}
            size="sm"
            onClick={() => setRating("unfair")}
          >
            <ThumbsDown className="h-4 w-4 mr-1" /> Unfair
          </Button>
        </div>
        <Textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional: what did the examiner get right or wrong?"
          rows={2}
        />
        <Button
          type="button"
          size="sm"
          disabled={!rating || pending}
          onClick={() =>
            start(async () => {
              if (rating) await submitFeedbackAction(scoreId, attemptId, rating, comment);
            })
          }
        >
          {pending ? "Sending…" : "Submit"}
        </Button>
      </CardContent>
    </Card>
  );
}
