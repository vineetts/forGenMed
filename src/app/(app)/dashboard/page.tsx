import Link from "next/link";
import { Stethoscope, ArrowRight, TrendingUp } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listUserAttempts } from "@/server/attempts";
import { listPublishedCases } from "@/server/cases";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { relativeTime } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireUser();
  const [attempts, suggestedCases] = await Promise.all([
    listUserAttempts(user.id),
    listPublishedCases(),
  ]);

  const completedAttempts = attempts.filter((a) => a.completed && a.overallPercent != null);
  const avgScore = completedAttempts.length
    ? Math.round(
        completedAttempts.reduce((s, a) => s + (a.overallPercent ?? 0), 0) /
          completedAttempts.length
      )
    : null;

  return (
    <div className="container py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">
            Welcome back{user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}
          </h1>
          <p className="text-muted-foreground mt-1">Let's get you ready for OSCE day.</p>
        </div>
        <Button asChild>
          <Link href="/cases">
            Start a new station <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Stations attempted</CardDescription>
            <CardTitle className="text-3xl">{attempts.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Stations completed</CardDescription>
            <CardTitle className="text-3xl">{completedAttempts.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average score</CardDescription>
            <CardTitle className="text-3xl">
              {avgScore != null ? `${avgScore}%` : "—"}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" /> Recent attempts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {attempts.length === 0 ? (
              <EmptyState />
            ) : (
              <ul className="divide-y">
                {attempts.slice(0, 5).map((a) => (
                  <li key={a.id} className="py-3 flex items-center justify-between">
                    <div className="min-w-0">
                      <Link
                        href={`/attempts/${a.id}`}
                        className="font-medium hover:underline truncate block"
                      >
                        {a.caseTitle}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {relativeTime(a.startedAt)} · {a.caseSystem}
                      </p>
                    </div>
                    <div className="text-right">
                      {a.overallPercent != null ? (
                        <Badge variant={ratingVariant(a.globalRating)}>{a.overallPercent}%</Badge>
                      ) : (
                        <Badge variant="outline">In progress</Badge>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5" /> Suggested cases
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {suggestedCases.slice(0, 5).map((c) => (
                <li key={c.id} className="py-3 flex items-center justify-between">
                  <div>
                    <Link
                      href={`/cases/${c.slug}`}
                      className="font-medium hover:underline block"
                    >
                      {c.title}
                    </Link>
                    <p className="text-xs text-muted-foreground capitalize">
                      {c.system} · {c.difficulty}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/cases/${c.slug}`}>Start</Link>
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ratingVariant(rating: string | null): "success" | "warning" | "destructive" | "secondary" {
  if (rating === "excellent" || rating === "good" || rating === "pass") return "success";
  if (rating === "borderline") return "warning";
  if (rating === "clear_fail") return "destructive";
  return "secondary";
}

function EmptyState() {
  return (
    <div className="text-center py-8 text-muted-foreground">
      <p className="mb-4">No attempts yet — pick a case to get started.</p>
      <Button asChild>
        <Link href="/cases">Browse cases</Link>
      </Button>
    </div>
  );
}
