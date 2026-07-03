import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listUserAttempts } from "@/server/attempts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { relativeTime } from "@/lib/utils";

export default async function AttemptsHistoryPage() {
  const user = await requireUser();
  const rows = await listUserAttempts(user.id);

  return (
    <div className="container py-8 max-w-4xl">
      <h1 className="text-3xl font-bold mb-2">Your attempts</h1>
      <p className="text-muted-foreground mb-6">Every station you&apos;ve taken, newest first.</p>

      {rows.length === 0 ? (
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
              {rows.map((a) => (
                <li key={a.id} className="p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <Link
                      href={a.status === "active" ? `/stations/${a.caseId}/run/${a.id}` : `/attempts/${a.id}`}
                      className="font-medium hover:underline block truncate"
                    >
                      {a.caseTitle}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {relativeTime(a.startedAt)} · {a.specialty}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {a.status === "scored" && a.globalScore ? (
                      <Badge>GS {a.globalScore.score}/6</Badge>
                    ) : a.status === "active" ? (
                      <Badge variant="warning">In progress</Badge>
                    ) : (
                      <Badge variant="outline">{a.status}</Badge>
                    )}
                    <Button asChild variant="ghost" size="sm">
                      <Link href={a.status === "active" ? `/stations/${a.caseId}/run/${a.id}` : `/attempts/${a.id}`}>
                        {a.status === "active" ? "Resume" : "Debrief"}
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
