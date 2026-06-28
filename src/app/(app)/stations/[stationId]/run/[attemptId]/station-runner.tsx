"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { Send, Square, Clock, User, Stethoscope, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn, formatDuration } from "@/lib/utils";
import { endAttemptAction } from "@/actions/end-attempt";
import type { TranscriptTurn } from "../../../../../../../drizzle/schema";

export interface StationRunnerProps {
  attemptId: string;
  patientName: string;
  doorNote: string;
  timeLimitSeconds: number;
  initialTranscript: TranscriptTurn[];
  startedAt: string;
}

type Message = { role: "patient" | "student"; content: string };

export function StationRunner(props: StationRunnerProps) {
  const start = new Date(props.startedAt).getTime();
  const elapsedAtMount = Math.floor((Date.now() - start) / 1000);
  const initialRemaining = Math.max(0, props.timeLimitSeconds - elapsedAtMount);

  const [messages, setMessages] = useState<Message[]>(
    props.initialTranscript.map((t) => ({ role: t.role, content: t.content }))
  );
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [remaining, setRemaining] = useState(initialRemaining);
  const [showDoorNote, setShowDoorNote] = useState(messages.length === 0);
  const [ending, startEnding] = useTransition();

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const endedRef = useRef(false);

  // Timer countdown
  useEffect(() => {
    if (endedRef.current) return;
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          if (!endedRef.current) handleEnd();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll on new content
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, streaming]);

  async function send() {
    const text = input.trim();
    if (!text || streaming || endedRef.current) return;

    const msSinceStart = (props.timeLimitSeconds - remaining) * 1000;
    setInput("");
    setStreaming(true);
    setShowDoorNote(false);

    // Optimistic student bubble + placeholder patient bubble
    setMessages((m) => [
      ...m,
      { role: "student", content: text },
      { role: "patient", content: "" },
    ]);

    try {
      const res = await fetch("/api/patient/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId: props.attemptId, message: text, msSinceStart }),
      });

      if (!res.ok || !res.body) {
        throw new Error(`Stream failed: ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        setMessages((m) => {
          const copy = [...m];
          copy[copy.length - 1] = { role: "patient", content: acc };
          return copy;
        });
      }
    } catch (err) {
      console.error(err);
      setMessages((m) => {
        const copy = [...m];
        copy[copy.length - 1] = {
          role: "patient",
          content: "[Connection error — please try again]",
        };
        return copy;
      });
    } finally {
      setStreaming(false);
    }
  }

  function handleEnd() {
    if (endedRef.current) return;
    endedRef.current = true;
    const timeUsedSeconds = props.timeLimitSeconds - remaining;
    startEnding(async () => {
      await endAttemptAction(props.attemptId, timeUsedSeconds);
    });
  }

  const timePct = (remaining / props.timeLimitSeconds) * 100;
  const lowTime = remaining < 60;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Header strip with timer + end button */}
      <div className="border-b bg-background">
        <div className="container py-3 flex items-center gap-4">
          <div className="flex items-center gap-2 min-w-[120px]">
            <Clock className={cn("h-5 w-5", lowTime ? "text-destructive" : "text-muted-foreground")} />
            <span className={cn("text-2xl font-mono font-bold tabular-nums", lowTime && "text-destructive")}>
              {formatDuration(remaining)}
            </span>
          </div>
          <Progress value={timePct} className={cn("flex-1 h-2", lowTime && "[&>div]:bg-destructive")} />
          <Button
            variant="destructive"
            size="sm"
            onClick={handleEnd}
            disabled={ending || endedRef.current}
          >
            {ending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
            End station
          </Button>
        </div>
      </div>

      {/* Conversation area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="container py-6 max-w-3xl space-y-4">
          {showDoorNote && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="pt-6">
                <div className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
                  Station instructions
                </div>
                <div className="whitespace-pre-line text-sm leading-relaxed">{props.doorNote}</div>
                <p className="text-xs text-muted-foreground mt-4 italic">
                  Knock on the door (say hello) to begin.
                </p>
              </CardContent>
            </Card>
          )}

          {messages.map((m, i) => (
            <ChatBubble key={i} role={m.role} content={m.content} patientName={props.patientName} streaming={streaming && i === messages.length - 1 && m.role === "patient"} />
          ))}
        </div>
      </div>

      {/* Input bar */}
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
              placeholder="Speak to the patient... (Enter to send, Shift+Enter for new line)"
              disabled={streaming || remaining === 0 || endedRef.current}
              rows={2}
              className="resize-none flex-1"
            />
            <Button
              type="submit"
              disabled={!input.trim() || streaming || remaining === 0 || endedRef.current}
              size="lg"
            >
              {streaming ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

function ChatBubble({
  role,
  content,
  patientName,
  streaming,
}: {
  role: "patient" | "student";
  content: string;
  patientName: string;
  streaming: boolean;
}) {
  const isStudent = role === "student";
  return (
    <div className={cn("flex gap-3", isStudent ? "flex-row-reverse" : "flex-row")}>
      <div
        className={cn(
          "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
          isStudent ? "bg-primary text-primary-foreground" : "bg-muted"
        )}
      >
        {isStudent ? <Stethoscope className="h-4 w-4" /> : <User className="h-4 w-4" />}
      </div>
      <div className={cn("flex flex-col gap-1 max-w-[80%]", isStudent ? "items-end" : "items-start")}>
        <span className="text-xs text-muted-foreground px-1">
          {isStudent ? "You" : patientName}
        </span>
        <div
          className={cn(
            "rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line",
            isStudent
              ? "bg-primary text-primary-foreground rounded-tr-sm"
              : "bg-muted rounded-tl-sm"
          )}
        >
          {content || (streaming && <TypingDots />)}
          {streaming && content && <span className="inline-block w-1 h-4 ml-0.5 bg-foreground/40 animate-pulse" />}
        </div>
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <span className="inline-flex gap-1 items-center py-1">
      <span className="h-1.5 w-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: "0ms" }} />
      <span className="h-1.5 w-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: "150ms" }} />
      <span className="h-1.5 w-1.5 rounded-full bg-foreground/40 animate-bounce" style={{ animationDelay: "300ms" }} />
    </span>
  );
}
