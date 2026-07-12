import { notFound } from "next/navigation";
import { Clock, MapPin, ListChecks, AlertTriangle } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getCaseById } from "@/server/cases";
import { runnablePhases } from "@/server/phase";
import { startAttemptAction } from "@/actions/start-attempt";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PendingButton } from "@/components/pending-button";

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
          {caseRow.bodySystem && <Badge variant="secondary">{caseRow.bodySystem}</Badge>}
          <Badge variant="outline" className="capitalize">{caseRow.difficulty}</Badge>
          <Badge variant="outline">{caseRow.timeLimitMin} min</Badge>
          {caseRow.year && <Badge variant="outline">{caseRow.year}</Badge>}
          {caseRow.rubric.has_op_ps && <Badge variant="outline">FOSCE / OP-PS</Badge>}
          {caseRow.stationPhases.map((p) => (
            <Badge key={p} variant={runnable.includes(p) ? "default" : "outline"}>
              {p}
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
        <PendingButton size="lg" className="w-full" disabled={!startable}>
          {startable
            ? `Start station — ${caseRow.timeLimitMin} minutes`
            : "This station isn't available yet"}
        </PendingButton>
      </form>
      <p className="text-xs text-muted-foreground mt-3">
        You will walk each phase in order — {caseRow.stationPhases.join(" → ")} — and be scored
        end-to-end against the exact UWA rubric at the finish.
      </p>
    </div>
  );
}
