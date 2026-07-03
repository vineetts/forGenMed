"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Clock, Loader2, Send, Square, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn, formatDuration } from "@/lib/utils";
import { finishAttemptAction } from "@/actions/finish-attempt";

type Turn = { turnNo: number; role: "student" | "patient" | "system"; content: string };

export interface StationRunnerProps {
  attemptId: string;
  phase: string;
  persona: { name: string; role: string; manner: string };
  setting: string;
  deadlineIso: string;
  initialTurns: Turn[];
}

export function StationRunner(props: StationRunnerProps) {
  const deadlineMs = new Date(props.deadlineIso).getTime();
  const total = Math.max(1, Math.round((deadlineMs - Date.now()) / 1000));

  const [turns, setTurns] = useState<Turn[]>(props.initialTurns);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [remaining, setRemaining] = useState(
    Math.max(0, Math.round((deadlineMs - Date.now()) / 1000))
  );
  const [finishing, startFinishing] = useTransition();
  const finishedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Station-wide countdown (IFR-PHASE-03); expiry forces a non-destructive finish.
  useEffect(() => {
    const t = setInterval(() => {
      const left = Math.max(0, Math.round((deadlineMs - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 0) {
        clearInterval(t);
        handleFinish();
      }
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns, streaming]);

  function handleFinish() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    startFinishing(async () => {
      await finishAttemptAction(props.attemptId);
    });
  }

  async function send() {
    const text = input.trim();
    if (!text || streaming || finishedRef.current || remaining <= 0) return;
    setInput("");
    setStreaming(true);

    const nextNo = (turns[turns.length - 1]?.turnNo ?? 0) + 1;
    setTurns((t) => [
      ...t,
      { turnNo: nextNo, role: "student", content: text },
      { turnNo: nextNo + 1, role: "patient", content: "" },
    ]);

    try {
      const res = await fetch("/api/patient/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: props.attemptId, message: text }),
      });
      if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);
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
    }
  }

  const pct = (remaining / total) * 100;
  const low = remaining < 60;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      <div className="border-b bg-background">
        <div className="container py-3 flex items-center gap-4">
          <div className="flex items-center gap-2 min-w-[110px]">
            <Clock className={cn("h-5 w-5", low ? "text-destructive" : "text-muted-foreground")} />
            <span className={cn("text-2xl font-mono font-bold tabular-nums", low && "text-destructive")}>
              {formatDuration(remaining)}
            </span>
          </div>
          <Progress value={pct} className={cn("flex-1 h-2", low && "[&>div]:bg-destructive")} />
          <Badge variant="secondary">Phase: {props.phase}</Badge>
          <Button variant="destructive" size="sm" onClick={handleFinish} disabled={finishing}>
            {finishing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
            I&apos;ve finished my history
          </Button>
        </div>
      </div>

      <div className="border-b bg-muted/30">
        <div className="container py-2 text-sm text-muted-foreground flex items-center gap-2">
          <User className="h-4 w-4" />
          <span className="font-medium text-foreground">{props.persona.name}</span>
          <span>— {props.persona.role}</span>
          <span className="hidden md:inline">· {props.setting}</span>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="container py-6 max-w-3xl space-y-4">
          {turns.map((t, i) => (
            <Bubble
              key={`${t.turnNo}-${i}`}
              turn={t}
              personaName={props.persona.name}
              streaming={streaming && i === turns.length - 1 && t.role === "patient"}
            />
          ))}
        </div>
      </div>

      <div className="border-t bg-background">
        <div className="container py-3 max-w-3xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="flex gap-2 items-end"
          >
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={`Speak to ${props.persona.name}… (Enter to send)`}
              disabled={streaming || remaining <= 0 || finishing}
              rows={2}
              className="resize-none flex-1"
            />
            <Button type="submit" size="lg" disabled={!input.trim() || streaming || remaining <= 0 || finishing}>
              {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      </div>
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
  const isStudent = turn.role === "student";
  return (
    <div className={cn("flex flex-col gap-1", isStudent ? "items-end" : "items-start")}>
      <span className="text-xs text-muted-foreground px-1">
        T{turn.turnNo} · {isStudent ? "You" : personaName}
      </span>
      <div
        className={cn(
          "rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line max-w-[85%]",
          isStudent ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted rounded-tl-sm"
        )}
      >
        {turn.content || (streaming && <Dots />)}
      </div>
    </div>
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
