"use client";

import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";

/**
 * The debrief's dopamine moment: the Global Score counts up to its value
 * (skipped under prefers-reduced-motion), with a personal-best chip when this
 * attempt beat every prior one on the station. The MARK is untouched — only
 * the reveal is celebratory.
 */
export function ScoreReveal({
  score,
  max,
  personalBest,
}: {
  score: number;
  /** This station's own global-scale maximum (e.g. 6 for classic 0–6, 5 for FOSCE 1–5). */
  max: number;
  personalBest: boolean;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (
      score <= 0 ||
      (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      setShown(score);
      return;
    }
    let i = 0;
    const t = setInterval(() => {
      i++;
      setShown(Math.min(i, score));
      if (i >= score) clearInterval(t);
    }, 160);
    return () => clearInterval(t);
  }, [score]);

  return (
    <span className="inline-flex items-center gap-3">
      <span className="tabular-nums">
        {shown} <span className="text-lg font-normal text-muted-foreground">/ {max}</span>
      </span>
      {personalBest && (
        <span className="inline-flex items-center gap-1 rounded-full bg-aurora px-2.5 py-1 text-xs font-bold text-white shadow-sm shadow-fuchsia-500/30">
          <Trophy className="h-3.5 w-3.5" /> Personal best
        </span>
      )}
    </span>
  );
}
