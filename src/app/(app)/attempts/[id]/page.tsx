import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { CheckCircle2, XCircle, MinusCircle, Trophy, MessageSquare, Lightbulb, Target } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { db, scores, type SectionScore, type RubricSchema } from "@/lib/db";
import { getAttemptWithCase } from "@/server/attempts";
import { getStationById } from "@/server/cases";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion";
import { cn, formatDuration } from "@/lib/utils";

export default async function AttemptScorecardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser();
  const data = await getAttemptWithCase(id, user.id);
  if (!data) notFound();

  const stationData = await getStationById(data.station.id);
  if (!stationData) notFound();

  const scoreRows = await db.select().from(scores).where(eq(scores.attemptId, id));
  const score = scoreRows[0];

  if (!score) {
    return <PendingOrFailed attemptId={id} caseTitle={data.case.title} completed={data.attempt.completed} />;
  }

  const rubric = stationData.rubric.schema as RubricSchema;
  const sections = score.sectionScores as SectionScore[];

  return (
    <div className="container py-8 max-w-4xl space-y-6">
      <div>
        <div className="text-sm text-muted-foreground mb-1">Scorecard</div>
        <h1 className="text-3xl font-bold">{data.case.title}</h1>
        <p className="text-muted-foreground mt-1">
          Time used: {formatDuration(data.attempt.timeUsedSeconds ?? 0)} of {formatDuration(stationData.station.timeLimitSeconds)}
        </p>
      </div>

      {/* Headline score */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <CardDescription>Overall</CardDescription>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-5xl font-bold">{score.overallPercent}%</span>
                <GlobalRatingBadge rating={score.globalRating} />
              </div>
            </div>
            <Trophy className={cn("h-10 w-10", iconColor(score.globalRating))} />
          </div>
        </CardHeader>
      </Card>

      {/* Coaching tips */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-warning" /> Coaching tips
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {(score.coachingTips as string[]).map((tip, i) => (
              <li key={i} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning text-xs font-bold">
                  {i + 1}
                </span>
                <span className="text-sm leading-relaxed">{tip}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Section breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" /> Section breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="w-full">
            {sections.map((s) => {
              const sectionDef = rubric.sections.find((r) => r.id === s.sectionId);
              const pct = s.max > 0 ? Math.round((s.score / s.max) * 100) : 0;
              return (
                <AccordionItem key={s.sectionId} value={s.sectionId}>
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center gap-4 flex-1 pr-4">
                      <div className="flex-1 text-left">
                        <div className="font-medium">{s.label}</div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {s.score} / {s.max} points · {pct}%
                          {sectionDef?.mustPass && " · Must pass"}
                        </div>
                      </div>
                      <div className="w-24 hidden sm:block">
                        <Progress value={pct} className="h-1.5" />
                      </div>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-sm text-muted-foreground mb-3 italic">{s.comments}</p>
                    <ul className="space-y-2">
                      {sectionDef?.criteria.map((c) => {
                        const isHit = s.hits.find((h) => h.criterionId === c.id);
                        const isPartial = s.partials.find((p) => p.criterionId === c.id);
                        const isMiss = s.misses.find((m) => m.criterionId === c.id);
                        return (
                          <li key={c.id} className="flex gap-3 text-sm">
                            {isHit ? (
                              <CheckCircle2 className="h-5 w-5 text-success shrink-0 mt-0.5" />
                            ) : isPartial ? (
                              <MinusCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                            ) : isMiss ? (
                              <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                            ) : (
                              <MinusCircle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0">
                              <span>{c.label}</span>
                              {(isHit?.evidence || isPartial?.evidence) && (
                                <div className="text-xs text-muted-foreground mt-0.5 italic">
                                  "{isHit?.evidence ?? isPartial?.evidence}"
                                </div>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </CardContent>
      </Card>

      {/* Communication */}
      {score.communication && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" /> Communication
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2">
              <CommItem label="Open questions" value={score.communication.openQuestions} />
              <CommItem label="Empathy" value={score.communication.empathy} />
              <CommItem label="Signposting" value={score.communication.signposting} />
              <CommItem label="Avoiding jargon" value={score.communication.jargon} />
              <CommItem label="Structure" value={score.communication.structure} />
            </div>
            {score.communication.notes && (
              <p className="text-sm text-muted-foreground mt-4 italic">{score.communication.notes}</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Differentials */}
      {(score.differentialsConsidered as string[]).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Differentials you explored</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {(score.differentialsConsidered as string[]).map((d) => (
                <Badge key={d} variant="secondary">{d}</Badge>
              ))}
            </div>
            {data.case.differentials && data.case.differentials.length > 0 && (
              <div className="mt-4 pt-4 border-t">
                <div className="text-xs text-muted-foreground mb-2">Differentials the examiner expected:</div>
                <div className="flex flex-wrap gap-2">
                  {data.case.differentials.map((d) => (
                    <Badge key={d.dx} variant="outline">{d.dx}</Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <div className="flex gap-3">
        <Button asChild variant="outline">
          <Link href="/cases">Browse more cases</Link>
        </Button>
        <Button asChild>
          <Link href={`/cases/${data.case.slug}`}>Try this case again</Link>
        </Button>
      </div>
    </div>
  );
}

function GlobalRatingBadge({ rating }: { rating: string }) {
  const map: Record<string, { label: string; variant: "success" | "warning" | "destructive" | "secondary" }> = {
    excellent: { label: "Excellent", variant: "success" },
    good: { label: "Good", variant: "success" },
    pass: { label: "Pass", variant: "success" },
    borderline: { label: "Borderline", variant: "warning" },
    clear_fail: { label: "Clear fail", variant: "destructive" },
  };
  const m = map[rating] ?? { label: rating, variant: "secondary" };
  return <Badge variant={m.variant} className="text-sm px-3 py-1">{m.label}</Badge>;
}

function iconColor(rating: string): string {
  if (rating === "excellent" || rating === "good") return "text-success";
  if (rating === "pass") return "text-primary";
  if (rating === "borderline") return "text-warning";
  return "text-destructive";
}

function CommItem({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5 px-3 rounded-md bg-muted/40">
      <span className="text-sm">{label}</span>
      <div className="flex items-center gap-2">
        <Progress value={(value / 5) * 100} className="h-1.5 w-16" />
        <span className="text-sm font-mono w-8 text-right">{value}/5</span>
      </div>
    </div>
  );
}

function PendingOrFailed({ attemptId, caseTitle, completed }: { attemptId: string; caseTitle: string; completed: boolean }) {
  return (
    <div className="container py-12 max-w-2xl">
      <h1 className="text-3xl font-bold mb-2">{caseTitle}</h1>
      <Card className="mt-6">
        <CardContent className="py-10 text-center">
          {completed ? (
            <>
              <p className="text-muted-foreground mb-4">
                Scoring is unavailable for this attempt. This usually happens when no student turns were recorded, or the examiner call failed.
              </p>
              <Button asChild>
                <Link href="/cases">Try another case</Link>
              </Button>
            </>
          ) : (
            <p className="text-muted-foreground">Attempt {attemptId} is still in progress.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
