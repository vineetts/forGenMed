import { notFound } from "next/navigation";
import { Clock, MapPin, Stethoscope } from "lucide-react";
import { getCaseBySlugWithStation } from "@/server/cases";
import { startAttemptAction } from "@/actions/start-attempt";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function CaseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCaseBySlugWithStation(slug);
  if (!data) notFound();

  const settingLabel = data.case.australianContext?.setting
    ? settingDisplay(data.case.australianContext.setting)
    : "Clinical setting";

  return (
    <div className="container py-8 max-w-3xl">
      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <Badge variant="secondary" className="capitalize">{data.case.system}</Badge>
          <Badge variant="outline" className="capitalize">{data.case.difficulty}</Badge>
          <Badge variant="outline">{Math.floor(data.station.timeLimitSeconds / 60)} min</Badge>
        </div>
        <h1 className="text-3xl font-bold">{data.case.title}</h1>
        {data.case.summary && (
          <p className="text-muted-foreground mt-2">{data.case.summary}</p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" /> Station Door Note
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border bg-muted/30 p-5 whitespace-pre-line text-sm leading-relaxed">
            {data.station.doorNote}
          </div>
          <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" /> {Math.floor(data.station.timeLimitSeconds / 60)} minutes
            </span>
            <span className="flex items-center gap-1">
              <Stethoscope className="h-4 w-4" /> {settingLabel}
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>How this works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            <strong>1. Read the door note above.</strong> Just like a real OSCE, plan your approach before you go in.
          </p>
          <p>
            <strong>2. Click Start — the timer begins.</strong> You'll be chatting with an AI simulated patient. They stay in character, only volunteer info when asked, and behave like a real patient with their own concerns.
          </p>
          <p>
            <strong>3. End the station when you're done</strong> (or when the timer runs out). An AI examiner will mark your transcript against the standard Australian history-taking rubric and give you specific, actionable feedback.
          </p>
        </CardContent>
      </Card>

      <form
        action={async () => {
          "use server";
          await startAttemptAction(data.station.id);
        }}
        className="mt-6"
      >
        <Button type="submit" size="lg" className="w-full">
          Start station — {Math.floor(data.station.timeLimitSeconds / 60)} minutes
        </Button>
      </form>
    </div>
  );
}

function settingDisplay(s: string): string {
  const map: Record<string, string> = {
    ed: "Emergency department",
    gp: "GP clinic",
    ward: "Hospital ward",
    clinic: "Outpatient clinic",
    telehealth: "Telehealth",
  };
  return map[s] ?? "Clinical setting";
}
