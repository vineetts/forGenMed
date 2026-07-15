import { cn } from "@/lib/utils";
import type { ChecklistLabel, SectionScaleLabel } from "@/lib/db";

/** Semantic family for a lit segment. Never the only signal of meaning —
 *  callers must always render `label` text alongside (WCAG: no color-only). */
export type Tone = "bad" | "mid" | "good";

const FILL: Record<Tone, string> = {
  bad: "bg-destructive",
  mid: "bg-primary",
  good: "bg-success",
};

// Soft glow on the last lit cell only, tone-matched. Needs the raw hsl() var
// (arbitrary-value Tailwind box-shadow utilities can't reference it cleanly).
const GLOW: Record<Tone, string> = {
  bad: "0 0 8px 1px hsl(var(--destructive) / 0.55)",
  mid: "0 0 8px 1px hsl(var(--primary) / 0.55)",
  good: "0 0 8px 1px hsl(var(--success) / 0.55)",
};

const CELL_SIZE = {
  sm: "h-1.5 w-3",
  md: "h-2 w-4",
} as const;

export interface SegmentMeterProps {
  /** Number of scale positions (3 for checklist, 6 for section scale). */
  total: number;
  /** 0-based index of the achieved position; cells 0..value render lit. */
  value: number;
  /** Semantic family for the lit cells. */
  tone: Tone;
  /** Human-readable mark text, rendered beside the meter (a11y: never color-only). */
  label: string;
  /** "sm" for criterion rows, "md" for section headers/cards. */
  size?: "sm" | "md";
  className?: string;
}

/** Instrument-readout mark meter (design spec §1.4) — the signature visual
 *  for a UWA mark, standing in for a plain chip. Server-safe: no hooks. */
export function SegmentMeter({ total, value, tone, label, size = "md", className }: SegmentMeterProps) {
  return (
    <div
      role="img"
      aria-label={`${label} — ${value + 1} of ${total}`}
      className={cn("inline-flex items-center gap-2", className)}
    >
      <div className="flex items-center gap-[3px]" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            style={i === value ? { boxShadow: GLOW[tone] } : undefined}
            className={cn("rounded-sm", CELL_SIZE[size], i <= value ? FILL[tone] : "bg-muted")}
          />
        ))}
      </div>
      <span className="font-mono text-xs font-semibold whitespace-nowrap">{label}</span>
    </div>
  );
}

/** Section-overall / empathy / op_ps holistic mark → tone. Mirrors the
 *  strong/weak split in SectionMarkChip (attempts/[id]/page.tsx, CR7 6-point scale). */
export function sectionTone(mark: SectionScaleLabel): Tone {
  if (mark === "Above_Expectation" || mark === "Excellent") return "good";
  if (mark === "Not_Attempted" || mark === "Poor" || mark === "Below_Expectation") return "bad";
  return "mid"; // Meets_Expectation
}

/** Per-criterion checklist mark → tone. Mirrors ChecklistMarkChip
 *  (attempts/[id]/page.tsx, CR7 3-point scale). */
export function checklistTone(mark: ChecklistLabel): Tone {
  if (mark === "Done") return "good";
  if (mark === "Not_done") return "bad";
  return "mid"; // Partially_done
}
