import { notFound } from "next/navigation";
import { Clock, MapPin, ListChecks, AlertTriangle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCaseById } from "@/server/cases";
import { runnablePhases } from "@/server/phase";
import { startAttemptAction } from "@/actions/start-attempt";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

/** BRIEFING (DESIGN 4): the candidate door note, station stats, disclaimer. */
export default async function BriefingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();
  const { id } = await params;
  const caseRow = await getCaseById(id);
  if (!caseRow) notFound();

  const runnable = runnablePhases(caseRow.stationPhases);
  const startable = runnable.length > 0;

  return (
    <div className="container py-8 max-w-3xl">
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Badge variant="secondary">{caseRow.specialty}</Badge>
          <Badge variant="outline" className="capitalize">{caseRow.difficulty}</Badge>
          <Badge variant="outline">{caseRow.timeLimitMin} min</Badge>
          {caseRow.stationPhases.map((p) => (
            <Badge key={p} variant={runnable.includes(p) ? "default" : "outline"}>
              {p}
              {!runnable.includes(p) && " (soon)"}
            </Badge>
          ))}
        </div>
        <h1 className="text-3xl font-bold">{caseRow.title}</h1>
        <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
          <MapPin className="h-4 w-4" /> {caseRow.setting}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-5 w-5" /> Candidate instructions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border bg-muted/30 p-5 whitespace-pre-line text-sm leading-relaxed">
            {caseRow.candidateInstructions}
          </div>
          <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" /> {caseRow.timeLimitMin} minutes, whole station
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="mt-4 flex items-start gap-2 rounded-md border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-warning" />
        <span>{caseRow.disclaimer}</span>
      </div>

      <form
        action={async () => {
          "use server";
          await startAttemptAction(id);
        }}
        className="mt-6"
      >
        <Button type="submit" size="lg" className="w-full" disabled={!startable}>
          {startable
            ? `Start station — ${caseRow.timeLimitMin} minutes`
            : "This case's phases aren't available in this version yet"}
        </Button>
      </form>
      <p className="text-xs text-muted-foreground mt-3">
        v1.0 runs the history phase. Later phases ({caseRow.stationPhases.filter((p) => !runnable.includes(p)).join(", ") || "—"})
        light up in future versions — this case is never truncated, phases are added.
      </p>
    </div>
  );
}
