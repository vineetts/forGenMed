import Link from "next/link";
import { notFound } from "next/navigation";
import { eq, and } from "drizzle-orm";
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  GraduationCap,
  Lightbulb,
  MessageSquareQuote,
  RefreshCcw,
  Sparkles,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import {
  db,
  scoreFeedback,
  CHECKLIST_LABEL_MEANING,
  SECTION_SCALE_LABEL_MEANING,
  type ChecklistLabel,
  type SectionScaleLabel,
} from "@/lib/db";
import { getAttemptWithCase, getScore, getTranscript, listUserAttempts } from "@/server/attempts";
import { isPersonalBest } from "@/lib/stats";
import { retryScoringAction } from "@/actions/finish-attempt";
import { PendingButton } from "@/components/pending-button";
import { ScoreReveal } from "@/components/score-reveal";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { FeedbackWidget } from "./feedback-widget";

// retryScoringAction (examiner scoring, up to ~50s live) executes under this
// segment — Vercel's default duration would kill it (BD-30). 60s = Hobby ceiling.
export const maxDuration = 60;

/** DEBRIEF (DESIGN 4): labels not false-precision %, holistic-over-criteria,
 *  ES labelled inferred, GS 0–6, model-answer worked example, fairness pulse. */
export default async function DebriefPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const data = await getAttemptWithCase(id, user.id);
  if (!data) notFound();

  const score = await getScore(id);
  if (!score)
    return (
      <ScoringPendingOrFailed
        attemptId={id}
        caseId={data.case.id}
        title={data.case.title}
        ended={!!data.attempt.endedAt}
      />
    );

  const rubric = data.case.rubric;
  // What was actually assessed = the sections the examiner scored (a station
  // finished mid-Hx was not assessed on CR/Mx, whatever the case declares).
  const ran = score.sections.map((s) => s.code);
  const turns = await getTranscript(id);

  // Personal best (BD-35): did this attempt beat every prior scored attempt
  // at THIS station? Celebration only — the marks themselves are untouched.
  const priorTotals = (await listUserAttempts(user.id))
    .filter((a) => a.caseId === data.case.id && a.id !== id && a.weightedTotalNum != null)
    .map((a) => parseFloat(a.weightedTotalNum!));
  const personalBest =
    score.weightedTotalNum != null &&
    isPersonalBest(parseFloat(score.weightedTotalNum), priorTotals);
  const gs = score.global.score;
  const tierLine =
    gs >= 5
      ? "Outstanding station. 🔥"
      : gs === 4
        ? "Strong, pass-level performance. 💪"
        : "Growth station — the coaching below is what moves the needle. 🌱";
  const turnText = new Map(turns.map((t) => [t.turnNo, t.content] as const));
  const [existingFeedback] = await db
    .select()
    .from(scoreFeedback)
    .where(and(eq(scoreFeedback.scoreId, score.id), eq(scoreFeedback.userId, user.id)));

  return (
    <div className="container py-8 max-w-4xl space-y-6">
      <div>
        <div className="text-sm text-muted-foreground mb-1">Examiner debrief</div>
        <h1 className="text-3xl font-bold">{data.case.title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {data.case.specialty} · phases assessed: {ran.join(", ")}
        </p>
      </div>

      {/* Global + Empathy + Op/PS — the examiner's independent holistic impressions */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="border-violet-500/25 bg-gradient-to-br from-violet-500/[0.07] via-transparent to-fuchsia-500/[0.07]">
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4" /> Global Score (examiner&apos;s independent impression)
              {!rubric.global.contributes_marks && (
                <Badge variant="outline" className="ml-1">standard-setting only — not counted in the total</Badge>
              )}
            </CardDescription>
            <CardTitle className="text-4xl">
              <ScoreReveal
                score={score.global.score}
                max={Number(rubric.global.scale.split("-")[1]) || score.global.score}
                personalBest={personalBest}
              />
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-1.5">
            <p className="font-semibold text-foreground">{tierLine}</p>
            <p>{score.global.rationale}</p>
          </CardContent>
        </Card>
        {score.empathy && (
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" /> Empathy
                {score.empathy.inferred && (
                  <Badge variant="outline" className="ml-1">inferred by examiner from transcript</Badge>
                )}
              </CardDescription>
              <CardTitle className="text-4xl">
                <SectionMarkChip mark={score.empathy.mark} large />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{score.empathy.rationale}</CardContent>
          </Card>
        )}
        {score.opPs && (
          <Card>
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" /> Overall Process/Performance
              </CardDescription>
              <CardTitle className="text-4xl">
                <SectionMarkChip mark={score.opPs.mark} large />
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{score.opPs.rationale}</CardContent>
          </Card>
        )}
      </div>

      {/* Coaching */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-warning" /> Highest-value improvements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3">
            {score.topCoaching.map((tip, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning text-xs font-bold">
                  {i + 1}
                </span>
                {tip}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Sections: holistic first, criteria beneath */}
      <Card>
        <CardHeader>
          <CardTitle>Section marks</CardTitle>
          <CardDescription className="space-y-1">
            <span className="block">
              Section overall (holistic quality): {(Object.entries(SECTION_SCALE_LABEL_MEANING) as [SectionScaleLabel, string][])
                .map(([l, m]) => `${l.replaceAll("_", " ")} = ${m}`)
                .join(" · ")}
            </span>
            <span className="block">
              Criterion detail (checklist): {(Object.entries(CHECKLIST_LABEL_MEANING) as [ChecklistLabel, string][])
                .map(([l, m]) => `${l.replaceAll("_", " ")} = ${m}`)
                .join(" · ")}
            </span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {score.sections.map((s) => {
            const def = rubric.sections.find((d) => d.code === s.code);
            return (
              <div key={s.code} className="rounded-lg border p-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div className="font-semibold">
                      {def?.label ?? s.code}{" "}
                      <span className="text-xs text-muted-foreground">
                        (weight {(def?.weight ?? 0) * 100}%)
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{s.section_overall.rationale}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground mb-1">Section overall</div>
                    <SectionMarkChip mark={s.section_overall.mark} large />
                  </div>
                </div>

                <Accordion type="single" collapsible className="mt-3">
                  <AccordionItem value="criteria" className="border-0">
                    <AccordionTrigger className="text-sm py-2">
                      Criterion detail ({s.criteria.length})
                    </AccordionTrigger>
                    <AccordionContent>
                      <ul className="space-y-4">
                        {s.criteria.map((c) => {
                          const cdef = def?.criteria.find((d) => d.id === c.id);
                          return (
                            <li key={c.id} className="text-sm">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-medium">
                                  {c.id} {cdef?.label ?? ""}
                                </span>
                                <ChecklistMarkChip mark={c.mark} />
                              </div>
                              <p className="text-muted-foreground mt-1">{c.comment}</p>
                              {c.evidence_turns.length > 0 && (
                                <div className="mt-1 space-y-1">
                                  {c.evidence_turns
                                    .filter((t) => (turnText.get(t) ?? "").length > 0)
                                    .map((t) => (
                                      <p key={t} className="text-xs text-muted-foreground flex gap-1">
                                        <MessageSquareQuote className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                                        <span>
                                          T{t}: “{(turnText.get(t) ?? "").slice(0, 140)}
                                          {(turnText.get(t)?.length ?? 0) > 140 ? "…" : ""}”
                                        </span>
                                      </p>
                                    ))}
                                </div>
                              )}
                              {c.missed.length > 0 && (
                                <ul className="mt-1 list-disc list-inside text-xs text-destructive/90">
                                  {c.missed.map((m, i) => (
                                    <li key={i}>Missed: {m}</li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>
            );
          })}

          {(rubric.gates?.length ?? 0) === 0 ? (
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" /> No critical-error gates on this station.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Must-pass gates
              </div>
              {rubric.gates!.map((g) => {
                const outcome = score.gates?.find((v) => v.id === g.id);
                if (!outcome) {
                  return (
                    <div key={g.id} className="text-xs text-muted-foreground flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                      <span>Not evaluated — {g.description}</span>
                    </div>
                  );
                }
                return (
                  <div
                    key={g.id}
                    className={`flex items-start gap-2 rounded-md border p-2 text-sm ${
                      outcome.tripped
                        ? "border-destructive/40 bg-destructive/5 text-destructive"
                        : "border-success/30 bg-success/5 text-success"
                    }`}
                  >
                    {outcome.tripped ? (
                      <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider">
                        {outcome.tripped ? "Critical error" : "Cleared"}
                      </div>
                      <div className="font-semibold">Gate: {g.description}</div>
                      <p className="text-xs mt-0.5 opacity-90">{outcome.rationale}</p>
                    </div>
                  </div>
                );
              })}
              {score.mustPassFailed === true && (
                <p className="text-xs text-destructive font-semibold flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" /> Overall must-pass outcome: FAILED
                  — one or more critical gates tripped.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Model answer — the MVP worked-example view (per-attempt, not a library) */}
      {data.case.modelAnswer && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpenCheck className="h-5 w-5" /> Model answer — how an excellent candidate does this station
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(data.case.modelAnswer).map(([k, v]) => (
              <div key={k}>
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                  {k.replaceAll("_", " ")}
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line">{v}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Fairness pulse */}
      <FeedbackWidget
        scoreId={score.id}
        attemptId={id}
        existing={existingFeedback ? { rating: existingFeedback.rating, comment: existingFeedback.comment } : null}
      />

      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-muted-foreground max-w-md">{data.case.disclaimer}</p>
        <div className="flex gap-3">
          <Button asChild variant="outline">
            <Link href="/cases">More stations</Link>
          </Button>
          <Button asChild>
            <Link href={`/cases/${data.case.id}`}>Retry this station</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Per-criterion checklist mark (CR7, 3-point: did the candidate do this, at all). */
function ChecklistMarkChip({ mark, large }: { mark: ChecklistLabel; large?: boolean }) {
  const strong = mark === "Done";
  const weak = mark === "Not_done";
  return (
    <span
      title={CHECKLIST_LABEL_MEANING[mark]}
      className={
        "inline-flex items-center rounded-full border font-semibold " +
        (large ? "px-3 py-1 text-base " : "px-2 py-0.5 text-xs ") +
        (strong
          ? "bg-success/15 text-success border-success/30"
          : weak
            ? "bg-destructive/10 text-destructive border-destructive/30"
            : "bg-primary/10 text-primary border-primary/30")
      }
    >
      {mark.replaceAll("_", " ")}
    </span>
  );
}

/** Section-overall / empathy / op_ps holistic quality mark (CR7, 6-point). */
function SectionMarkChip({ mark, large }: { mark: SectionScaleLabel; large?: boolean }) {
  const strong = mark === "Above_Expectation" || mark === "Excellent";
  const weak = mark === "Not_Attempted" || mark === "Poor" || mark === "Below_Expectation";
  return (
    <span
      title={SECTION_SCALE_LABEL_MEANING[mark]}
      className={
        "inline-flex items-center rounded-full border font-semibold " +
        (large ? "px-3 py-1 text-base " : "px-2 py-0.5 text-xs ") +
        (strong
          ? "bg-success/15 text-success border-success/30"
          : weak
            ? "bg-destructive/10 text-destructive border-destructive/30"
            : "bg-primary/10 text-primary border-primary/30")
      }
    >
      {mark.replaceAll("_", " ")}
    </span>
  );
}

function ScoringPendingOrFailed({
  attemptId,
  caseId,
  title,
  ended,
}: {
  attemptId: string;
  caseId: string;
  title: string;
  ended: boolean;
}) {
  return (
    <div className="container py-12 max-w-2xl">
      <h1 className="text-3xl font-bold mb-2">{title}</h1>
      <Card className="mt-6">
        <CardContent className="py-10 text-center space-y-4">
          {ended ? (
            <>
              <p className="text-muted-foreground">
                The examiner hasn&apos;t produced a score for this attempt yet (the scoring call may
                have failed). Your transcript is safe — scoring can be retried.
              </p>
              <form
                action={async () => {
                  "use server";
                  await retryScoringAction(attemptId);
                }}
              >
                <PendingButton>
                  <RefreshCcw className="h-4 w-4 mr-1" /> Retry scoring
                </PendingButton>
              </form>
            </>
          ) : (
            <>
              <p className="text-muted-foreground">This attempt is still in progress.</p>
              <Button asChild>
                <Link href={`/stations/${caseId}/run/${attemptId}`}>Resume station</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
