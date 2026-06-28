import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listUserAttempts } from "@/server/attempts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { relativeTime, formatDuration } from "@/lib/utils";

export default async function AttemptsHistoryPage() {
  const user = await requireUser();
  const attempts = await listUserAttempts(user.id);

  return (
    <div className="container py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-2">Attempt history</h1>
      <p className="text-muted-foreground mb-6">All of your practice attempts in one place.</p>

      {attempts.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground mb-4">No attempts yet.</p>
            <Button asChild>
              <Link href="/cases">Start your first station</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y">
              {attempts.map((a) => (
                <li key={a.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      href={a.completed ? `/attempts/${a.id}` : `/cases/${a.caseSlug}`}
                      className="font-medium hover:underline block truncate"
                    >
                      {a.caseTitle}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {relativeTime(a.startedAt)} · {a.caseSystem}
                      {a.timeUsedSeconds != null && ` · ${formatDuration(a.timeUsedSeconds)}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {a.overallPercent != null ? (
                      <Badge>{a.overallPercent}%</Badge>
                    ) : a.completed ? (
                      <Badge variant="outline">No score</Badge>
                    ) : (
                      <Badge variant="warning">In progress</Badge>
                    )}
                    <Button asChild variant="ghost" size="sm">
                      <Link href={a.completed ? `/attempts/${a.id}` : `/cases/${a.caseSlug}`}>
                        {a.completed ? "View" : "Resume"}
                      </Link>
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
