import Link from "next/link";
import { ArrowRight, GraduationCap, Stethoscope } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listUserAttempts } from "@/server/attempts";
import { listCases } from "@/server/cases";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { relativeTime } from "@/lib/utils";

export default async function DashboardPage() {
  const user = await requireUser();
  const [attempts, cases] = await Promise.all([listUserAttempts(user.id), listCases()]);
  const scored = attempts.filter((a) => a.status === "scored" && a.globalScore);
  const avgGlobal =
    scored.length > 0
      ? (scored.reduce((s, a) => s + (a.globalScore?.score ?? 0), 0) / scored.length).toFixed(1)
      : null;

  return (
    <div className="container py-8 space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Welcome back{user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""} 👋
          </h1>
          <p className="text-muted-foreground mt-1">UWA OSCE practice — full stations, marked like the real exam.</p>
        </div>
        <Button asChild>
          <Link href="/cases">
            Start a station <ArrowRight className="h-4 w-4 ml-1" />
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
            <CardDescription>Scored</CardDescription>
            <CardTitle className="text-3xl">{scored.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Global Score</CardDescription>
            <CardTitle className="text-3xl">{avgGlobal != null ? `${avgGlobal}/6` : "—"}</CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5" /> Recent attempts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {attempts.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Nothing yet — open a station to begin.
              </p>
            ) : (
              <ul className="divide-y">
                {attempts.slice(0, 5).map((a) => (
                  <li key={a.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={a.status === "active" ? `/stations/${a.caseId}/run/${a.id}` : `/attempts/${a.id}`}
                        className="font-medium hover:underline block truncate"
                      >
                        {a.caseTitle}
                      </Link>
                      <p className="text-xs text-muted-foreground">{relativeTime(a.startedAt)}</p>
                    </div>
                    {a.status === "scored" && a.globalScore ? (
                      <Badge>GS {a.globalScore.score}/6</Badge>
                    ) : (
                      <Badge variant="outline">{a.status}</Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5" /> Stations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {cases.slice(0, 5).map((c) => (
                <li key={c.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/cases/${c.id}`} className="font-medium hover:underline block truncate">
                      {c.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {c.specialty} · {c.timeLimitMin} min
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/cases/${c.id}`}>Open</Link>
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
