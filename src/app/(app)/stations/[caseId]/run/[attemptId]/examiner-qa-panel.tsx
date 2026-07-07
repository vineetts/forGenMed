"use client";

import { useRef, useState, useTransition } from "react";
import { CheckCircle2, GraduationCap, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { submitAnswerAction } from "@/actions/submit-answer";

interface ExaminerQaPanelProps {
  attemptId: string;
  phase: string;
  /** Questions the examiner asks in this phase (in order). */
  questions: { q: string; model: string[] }[];
  /** How many answers exist for THIS phase — the parent owns this count. */
  answersSoFar: number;
  disabled?: boolean;
  /** Called once per successfully persisted answer (parent appends to transcript). */
  onAnswered: (text: string) => void;
}

/**
 * The CR/Mx interaction (BD-1 / IFR-QA-01). Presents the phase's authored
 * questions one at a time; each answer persists as a phase-stamped `student`
 * transcript turn via a server action, then the parent appends it locally so
 * the transcript reflects it immediately.
 *
 * Stateless about progress on purpose: `answersSoFar` (parent-owned) decides
 * which question is current, so a remount or server refresh can never strand
 * the panel on the wrong question.
 */
export function ExaminerQaPanel(props: ExaminerQaPanelProps) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startPending] = useTransition();
  const submittingRef = useRef(false); // sync double-click guard (pending updates async)

  const current = props.answersSoFar;
  const allAnswered = current >= props.questions.length;

  function handleSubmit() {
    if (props.disabled || pending || submittingRef.current) return;
    const text = draft.trim();
    if (!text) {
      setError("Please write an answer first.");
      return;
    }
    submittingRef.current = true;
    startPending(async () => {
      try {
        const result = await submitAnswerAction(props.attemptId, text);
        if (!result.ok) {
          setError(result.error ?? "Could not submit answer.");
          return;
        }
        setError(null);
        setDraft("");
        props.onAnswered(text);
      } finally {
        submittingRef.current = false;
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
        <GraduationCap className="h-4 w-4" /> Examiner — {props.phase}
      </div>
      {props.questions.map((q, i) => {
        const answered = i < current;
        const isCurrent = !answered && i === current;
        return (
          <div
            key={i}
            className={cn(
              "rounded-lg border p-3",
              answered && "bg-success/5 border-success/20",
              isCurrent && "bg-background",
              !answered && !isCurrent && "opacity-60",
            )}
          >
            <div className="flex items-start gap-2">
              {answered ? (
                <CheckCircle2 className="h-4 w-4 mt-0.5 text-success shrink-0" />
              ) : (
                <span
                  className="mt-0.5 h-4 w-4 shrink-0 rounded-full border text-[10px] font-bold flex items-center justify-center"
                  aria-hidden
                >
                  {i + 1}
                </span>
              )}
              <p className="text-sm font-medium leading-snug">{q.q}</p>
            </div>
            {isCurrent && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSubmit();
                }}
                className="mt-2 flex gap-2 items-end"
              >
                <Textarea
                  aria-label={`Answer to: ${q.q}`}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      handleSubmit();
                    }
                  }}
                  placeholder="Your answer (Ctrl/Cmd+Enter to submit)"
                  disabled={pending || props.disabled}
                  rows={3}
                  className="resize-none flex-1"
                />
                <Button
                  type="submit"
                  aria-label="Submit answer"
                  disabled={!draft.trim() || pending || props.disabled}
                >
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            )}
          </div>
        );
      })}
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      {allAnswered && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-success" /> All questions answered — click
          Continue above.
        </p>
      )}
    </div>
  );
}
