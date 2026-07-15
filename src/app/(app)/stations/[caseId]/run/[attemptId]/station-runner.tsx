"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  ArrowRight,
  Check,
  ClipboardList,
  Clock,
  GraduationCap,
  ImageOff,
  Loader2,
  Send,
  Square,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { cn, formatDuration } from "@/lib/utils";
import { advanceAttemptAction } from "@/actions/advance-attempt";
import { finishAttemptAction } from "@/actions/finish-attempt";
import { ExaminerQaPanel } from "./examiner-qa-panel";

type Turn = { turnNo: number; role: "student" | "patient" | "system"; content: string };
type Persona = { name: string; role: string; manner: string };
export type RevealedCard = {
  key: string;
  label: string;
  content: string;
  image?: string;
  images?: { path: string; label: string }[];
};

export interface StationRunnerProps {
  attemptId: string;
  /** Drives the case-images API route (content/cases/<caseId>/images/...). */
  caseId: string;
  phase: string;
  /** All runnable phases of this station, in order (drives the stepper). */
  phases: string[];
  /** Next runnable phase, or `null` if the current phase is terminal (button → finish). */
  nextPhase: string | null;
  /** Examiner probe questions surfaced during the current phase (CR/Mx). Empty during Hx. */
  questions: { q: string; model: string[] }[];
  /** Number of student turns already stamped with `phase` (drives QA-panel answered-state). */
  answersSoFar: number;
  /** Progression cards already revealed by this point in the attempt, pinned on screen. */
  revealedCards: RevealedCard[];
  /** Null for examiner-roleplay-as-registrar stations (CR6) — no simulated patient. */
  persona: Persona | null;
  setting: string;
  deadlineIso: string;
  /** Whole-station time budget in seconds (the progress bar's denominator). */
  totalSeconds: number;
  initialTurns: Turn[];
}

export function StationRunner(props: StationRunnerProps) {
  const deadlineMs = new Date(props.deadlineIso).getTime();
  const isHx = props.phase === "Hx" && props.persona !== null;
  const canAdvance = props.nextPhase !== null;

  const [turns, setTurns] = useState<Turn[]>(props.initialTurns);
  const [answeredCount, setAnsweredCount] = useState(props.answersSoFar);
  const [input, setInput] = useState("");
  const [chatError, setChatError] = useState<string | null>(null);
  const [streaming, setStreaming] = useState(false);
  // null until mounted — computing from Date.now() during render causes a
  // server/client hydration mismatch on the clock text.
  const [remaining, setRemaining] = useState<number | null>(null);
  const [finishingUI, setFinishingUI] = useState(false);
  const [pending, startPending] = useTransition();
  const submittedRef = useRef(false);
  const sendingRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const firstScrollRef = useRef(true);

  // Station-wide countdown (IFR-PHASE-03); expiry forces a non-destructive finish.
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.round((deadlineMs - Date.now()) / 1000));
      setRemaining(left);
      return left;
    };
    tick();
    const t = setInterval(() => {
      if (tick() <= 0) {
        clearInterval(t);
        forceFinish();
      }
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A same-route revalidation (e.g. after a probe answer persists) delivers a
  // longer initialTurns — adopt it so the transcript never lags the server.
  useEffect(() => {
    if (props.initialTurns.length > turns.length) setTurns(props.initialTurns);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.initialTurns]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      // Land AT the latest content on mount (findings + probe visible), only
      // animate for subsequent turns.
      behavior: firstScrollRef.current ? "auto" : "smooth",
    });
    firstScrollRef.current = false;
  }, [turns, streaming]);

  // Timer expiry always ends the station regardless of phase.
  function forceFinish() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setFinishingUI(true);
    startPending(async () => {
      await finishAttemptAction(props.attemptId);
    });
  }

  // The primary phase-button: advance to the next phase if one exists, else finish.
  function handleAdvanceOrFinish() {
    if (submittedRef.current) return;
    // Leaving unanswered examiner probes behind is one-way — scored as not
    // attempted. Make it deliberate, never accidental.
    if (props.questions.length > answeredCount) {
      const n = props.questions.length - answeredCount;
      const ok = window.confirm(
        `You haven't answered ${n === 1 ? "the examiner's question" : `${n} examiner questions`} for this phase — ` +
          `${canAdvance ? "continuing" : "finishing"} will mark ${n === 1 ? "it" : "them"} as not attempted. Proceed?`,
      );
      if (!ok) return;
    }
    submittedRef.current = true;
    if (!canAdvance) setFinishingUI(true);
    startPending(async () => {
      if (canAdvance) {
        await advanceAttemptAction(props.attemptId);
      } else {
        await finishAttemptAction(props.attemptId);
      }
    });
  }

  async function send() {
    const text = input.trim();
    if (!text || sendingRef.current || streaming || submittedRef.current || !isHx) return;
    if (remaining !== null && remaining <= 0) return;
    sendingRef.current = true;
    setChatError(null);
    setInput("");
    setStreaming(true);

    const nextNo = (turns[turns.length - 1]?.turnNo ?? 0) + 1;
    const optimistic: Turn[] = [
      { turnNo: nextNo, role: "student", content: text },
      { turnNo: nextNo + 1, role: "patient", content: "" },
    ];
    setTurns((t) => [...t, ...optimistic]);

    try {
      const res = await fetch("/api/patient/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: props.attemptId, message: text }),
      });
      if (!res.ok || !res.body) {
        // Nothing persisted server-side — drop the optimistic turns and say why.
        const body = await res.json().catch(() => null);
        setTurns((t) => t.slice(0, -2));
        setInput(text); // give the student their message back
        setChatError(body?.error ?? "Could not reach the patient — please try again.");
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setTurns((t) => {
          const copy = [...t];
          copy[copy.length - 1] = { ...copy[copy.length - 1], content: acc };
          return copy;
        });
      }
    } catch {
      setTurns((t) => {
        const copy = [...t];
        copy[copy.length - 1] = {
          ...copy[copy.length - 1],
          content: "[Connection dropped — please ask again]",
        };
        return copy;
      });
    } finally {
      setStreaming(false);
      sendingRef.current = false;
    }
  }

  const pct = remaining === null ? 100 : Math.min(100, (remaining / props.totalSeconds) * 100);
  const low = remaining !== null && remaining < 60;
  const expired = remaining !== null && remaining <= 0;
  // Minute tick overlay on the progress rail (design spec §4) — only when the
  // station's time budget divides evenly into whole minutes.
  const totalMinutes = props.totalSeconds / 60;
  const showMinuteTicks = Number.isInteger(totalMinutes) && totalMinutes >= 2;

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)]">
      {/* Full-screen wait state: the examiner call can take up to a minute live. */}
      {finishingUI && (
        <div className="fixed inset-0 z-50 bg-background/95 flex flex-col items-center justify-center gap-4 px-6 text-center">
          <GraduationCap className="h-10 w-10 text-primary" />
          <p className="text-xl font-semibold">
            {expired ? "Time's up — station complete." : "Station complete."}
          </p>
          <p className="text-sm text-muted-foreground max-w-sm">
            The examiner is marking your transcript now — this can take up to a minute.
            Please don&apos;t close this page; your debrief opens automatically.
          </p>
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}

      <div className="glass">
        <div className="container py-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <Clock className={cn("h-5 w-5", low ? "text-destructive" : "text-muted-foreground")} />
            <span
              className={cn(
                "text-xl sm:text-2xl font-mono font-bold tabular-nums",
                low && "text-destructive animate-pulse",
              )}
            >
              {remaining === null ? "–:––" : formatDuration(remaining)}
            </span>
          </div>
          <div className="relative flex-1 basis-32 min-w-24">
            <Progress
              aria-label="Time remaining"
              value={pct}
              className={cn("h-2 w-full", low ? "[&>div]:bg-destructive" : "[&>div]:bg-aurora")}
            />
            {showMinuteTicks && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full"
                style={{
                  backgroundImage: `repeating-linear-gradient(to right, transparent 0, transparent calc(${100 / totalMinutes}% - 1px), hsl(var(--foreground) / 0.18) calc(${100 / totalMinutes}% - 1px), hsl(var(--foreground) / 0.18) ${100 / totalMinutes}%)`,
                }}
              />
            )}
          </div>
          <PhaseStepper phases={props.phases} current={props.phase} />
          <Button
            variant={canAdvance ? "default" : "destructive"}
            size="sm"
            className="ml-auto"
            onClick={handleAdvanceOrFinish}
            disabled={pending}
          >
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : canAdvance ? (
              <ArrowRight className="h-4 w-4" />
            ) : (
              <Square className="h-4 w-4" />
            )}
            {canAdvance ? `Continue to ${props.nextPhase}` : "Finish station"}
          </Button>
        </div>
      </div>

      {props.persona && (
        <div className="border-b bg-muted/30">
          <div className="container py-2 text-sm text-muted-foreground flex items-center gap-2">
            <User className="h-4 w-4" />
            <span className="font-medium text-foreground">{props.persona.name}</span>
            <span>— {props.persona.role}</span>
            <span className="hidden md:inline">· {props.setting}</span>
          </div>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto" aria-live="polite">
        <div className="container py-6 max-w-3xl space-y-4">
          {turns.map((t, i) => (
            <Bubble
              key={`${t.turnNo}-${i}`}
              turn={t}
              personaName={props.persona?.name ?? "Examiner"}
              streaming={streaming && i === turns.length - 1 && t.role === "patient"}
            />
          ))}
        </div>
      </div>

      <div className="glass">
        <div className="container py-3 max-w-3xl space-y-2">
          {!isHx && props.revealedCards.length > 0 && (
            <div className="space-y-2">
              {props.revealedCards.map((card) => (
                <details
                  key={card.key}
                  open
                  className="rounded-lg border border-primary/30 bg-primary/5 text-sm"
                >
                  <summary className="cursor-pointer select-none px-3 py-2 font-semibold flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-primary shrink-0" />
                    {card.label}
                    <span className="ml-auto text-xs font-normal text-muted-foreground">
                      tap to collapse
                    </span>
                  </summary>
                  <div className="px-3 pb-3 space-y-2">
                    <p className="leading-relaxed whitespace-pre-line">{card.content}</p>
                    {card.image && (
                      <CardImage caseId={props.caseId} path={card.image} label={card.label} />
                    )}
                    {card.images?.map((img) => (
                      <CardImage key={img.path} caseId={props.caseId} path={img.path} label={img.label} />
                    ))}
                  </div>
                </details>
              ))}
            </div>
          )}

          {chatError && (
            <p role="alert" className="text-sm text-destructive">
              {chatError}
            </p>
          )}

          {isHx ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              className="flex gap-2 items-end"
            >
              <Textarea
                aria-label={`Message to ${props.persona?.name ?? "the patient"}`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={`Speak to ${props.persona?.name ?? "the patient"}… (Enter to send)`}
                disabled={streaming || expired || pending}
                rows={2}
                className="resize-none flex-1"
              />
              <Button
                type="submit"
                size="lg"
                aria-label="Send message"
                disabled={!input.trim() || streaming || expired || pending}
              >
                {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </form>
          ) : props.questions.length > 0 ? (
            <ExaminerQaPanel
              attemptId={props.attemptId}
              phase={props.phase}
              questions={props.questions}
              answersSoFar={answeredCount}
              disabled={expired || pending}
              onAnswered={(text) => {
                setAnsweredCount((c) => c + 1);
                setTurns((t) => [
                  ...t,
                  { turnNo: (t[t.length - 1]?.turnNo ?? 0) + 1, role: "student", content: text },
                ]);
              }}
            />
          ) : (
            <p className="text-sm text-muted-foreground py-3 text-center">
              No examiner probes for phase &ldquo;{props.phase}&rdquo; — click{" "}
              <span className="font-medium">
                {canAdvance ? `Continue to ${props.nextPhase}` : "Finish station"}
              </span>{" "}
              above to proceed.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/** Where the student is in the station: done → current → upcoming. */
function PhaseStepper({ phases, current }: { phases: string[]; current: string }) {
  const idx = phases.indexOf(current);
  return (
    <div
      className="flex items-center"
      aria-label={`Station phase ${idx + 1} of ${phases.length}: ${current}`}
    >
      {phases.map((p, i) => (
        <div key={p} className="flex items-center">
          <span
            className={cn(
              "inline-flex h-6 min-w-6 items-center justify-center gap-0.5 rounded-md border px-1.5 font-mono text-[11px] font-semibold",
              i < idx && "bg-success/15 text-success border-success/30",
              i === idx && "bg-aurora text-white border-transparent shadow-md shadow-fuchsia-500/40",
              i > idx && "bg-transparent text-muted-foreground border-border",
            )}
          >
            {i < idx && <Check className="h-3 w-3" />}
            {p}
          </span>
          {i < phases.length - 1 && (
            <span
              aria-hidden="true"
              className={cn("h-px w-3 sm:w-5", i < idx ? "bg-success/40" : "bg-border")}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function Bubble({
  turn,
  personaName,
  streaming,
}: {
  turn: Turn;
  personaName: string;
  streaming: boolean;
}) {
  if (turn.role === "system") return <SystemCard turn={turn} />;
  const isStudent = turn.role === "student";
  return (
    <div className={cn("flex flex-col gap-1", isStudent ? "items-end" : "items-start")}>
      <span className="text-xs text-muted-foreground px-1">
        T{turn.turnNo} · {isStudent ? "You" : personaName}
      </span>
      <div
        className={cn(
          "rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line max-w-[85%]",
          isStudent
            ? "bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white rounded-tr-sm"
            : "bg-muted rounded-tl-sm"
        )}
      >
        {turn.content || (streaming && <Dots />)}
      </div>
    </div>
  );
}

/**
 * System turns carry either examination-findings text (injected at the Hx
 * boundary) or the examiner's next probe question. They render as a distinct
 * card so they don't read as "patient said this".
 */
function SystemCard({ turn }: { turn: Turn }) {
  return (
    <div className="relative overflow-hidden rounded-lg border border-primary/30 bg-primary/5 p-3 pl-4 max-w-[95%] mx-auto">
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-0.5 bg-aurora" />
      <div className="flex items-start gap-2">
        <ClipboardList className="h-4 w-4 mt-0.5 text-primary shrink-0" />
        <div className="text-sm leading-relaxed whitespace-pre-line">
          <div className="microlabel mb-1">T{turn.turnNo} · Examiner</div>
          {turn.content}
        </div>
      </div>
    </div>
  );
}

/**
 * A case-content image (CT/X-ray/MRI), served from content/cases/<id>/images
 * via the case-images API route. BD-41: not every case has a sourced image
 * for every declared finding — a broken/missing image renders a clear
 * fallback instead of a broken-image icon or silent omission, and this is
 * general-purpose (any case missing an image hits the same path).
 */
function CardImage({ caseId, path, label }: { caseId: string; path: string; label: string }) {
  const [failed, setFailed] = useState(false);
  const src = `/api/cases/${caseId}/images/${path.replace(/^images\//, "")}`;

  if (failed) {
    return (
      <div className="rounded-md border border-dashed p-3 text-xs text-muted-foreground flex items-center gap-2">
        <ImageOff className="h-4 w-4 shrink-0" />
        Image not yet available for &ldquo;{label}&rdquo; — see the findings text above.
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- served from a dynamic content/cases/ route, not public/
    <img src={src} alt={label} className="rounded-md border max-w-full h-auto" onError={() => setFailed(true)} />
  );
}

function Dots() {
  return (
    <span className="inline-flex gap-1 items-center py-1">
      {[0, 150, 300].map((d) => (
        <span
          key={d}
          className="h-1.5 w-1.5 rounded-full bg-foreground/40 animate-bounce"
          style={{ animationDelay: `${d}ms` }}
        />
      ))}
    </span>
  );
}
