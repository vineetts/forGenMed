"use client";

import { useState, useTransition } from "react";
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
  /** How many student answers already exist for THIS phase (drives "answered" state). */
  answersSoFar: number;
  disabled?: boolean;
}

/**
 * The CR/Mx interaction (BD-1 / IFR-QA-01). The runner uses this panel
 * instead of the patient chat when the current phase is not Hx. Questions
 * were injected as `system` transcript turns by advance-attempt.ts; here we
 * present them read-only alongside a textarea that persists each answer as
 * a `student` transcript turn stamped with the current phase.
 *
 * Layout: one question at a time (top-to-bottom, current unanswered first).
 * Already-answered questions collapse to a check-marked stub — the parent
 * transcript view carries the full detail.
 */
export function ExaminerQaPanel(props: ExaminerQaPanelProps) {
  const [current, setCurrent] = useState(Math.min(props.answersSoFar, props.questions.length - 1));
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startPending] = useTransition();

  const allAnswered = props.answersSoFar >= props.questions.length;

  function handleSubmit(idx: number) {
    if (props.disabled || pending) return;
    const text = draft.trim();
    if (!text) {
      setError("Please write an answer first.");
      return;
    }
    startPending(async () => {
      const result = await submitAnswerAction(props.attemptId, text);
      if (!result.ok) {
        setError(result.error ?? "Could not submit answer.");
        return;
      }
      setError(null);
      setDraft("");
      setCurrent(idx + 1);
    });
  }

  return (
    <div className="space-y-3">
      <div className="text-xs uppercase tracking-wider text-muted-foreground flex items-center gap-2">
        <GraduationCap className="h-4 w-4" /> Examiner — {props.phase}
      </div>
      {props.questions.map((q, i) => {
        const answered = i < props.answersSoFar;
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
                  handleSubmit(i);
                }}
                className="mt-2 flex gap-2 items-end"
              >
                <Textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      handleSubmit(i);
                    }
                  }}
                  placeholder="Your answer (Ctrl/Cmd+Enter to submit)"
                  disabled={pending || props.disabled}
                  rows={3}
                  className="resize-none flex-1"
                />
                <Button type="submit" disabled={!draft.trim() || pending || props.disabled}>
                  {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </form>
            )}
          </div>
        );
      })}
      {error && <p className="text-xs text-destructive">{error}</p>}
      {allAnswered && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <CheckCircle2 className="h-3.5 w-3.5 text-success" /> All questions answered — click Continue above.
        </p>
      )}
    </div>
  );
}
