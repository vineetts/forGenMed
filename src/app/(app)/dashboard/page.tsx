import Link from "next/link";
import { ArrowRight, Flame, GraduationCap, Stethoscope, TrendingUp, Trophy } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listUserAttempts } from "@/server/attempts";
import { listCases } from "@/server/cases";
import { practiceStreak, recentForm, sectionGrowth } from "@/lib/stats";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { relativeTime } from "@/lib/utils";

/** The training log (BD-35): streak, form, personal bests, section growth —
 *  Strava-register motivation on data we already capture, never invented marks. */
export default async function DashboardPage() {
  const user = await requireUser();
  const [attempts, cases] = await Promise.all([listUserAttempts(user.id), listCases()]);
  const scored = attempts.filter((a) => a.status === "scored" && a.globalScore);

  const streak = practiceStreak(attempts.map((a) => a.startedAt));
  const bestGlobal = scored.length ? Math.max(...scored.map((a) => a.globalScore!.score)) : null;
  const totals = scored
    .filter((a) => a.weightedTotalNum != null)
    .map((a) => parseFloat(a.weightedTotalNum!)); // newest first (list is startedAt desc)
  const form = recentForm(totals);
  const withSections = scored.filter((a) => a.sections && a.sections.length > 0);
  const growth =
    withSections.length > 0
      ? sectionGrowth(withSections[0].sections!, withSections[1]?.sections ?? null)
      : [];

  const formLabel =
    form === "improving"
      ? "Improving ↗"
      : form === "steady"
        ? "Steady →"
        : form === "warming-up"
          ? "Warming up 🌱"
          : "—";

  return (
    <div className="container py-8 space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Welcome back{user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""} 👋
          </h1>
          <p className="text-muted-foreground mt-1">
            Your training log — full stations, marked like the real exam.
          </p>
        </div>
        <Button asChild>
          <Link href="/cases">
            Start a station <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </Button>
      </div>

      {attempts.length === 0 ? (
        <Card className="border-violet-500/25 bg-gradient-to-br from-violet-500/[0.08] via-transparent to-fuchsia-500/[0.08]">
          <CardContent className="py-14 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-aurora text-white">
              <Stethoscope className="h-6 w-6" />
            </div>
            <h2 className="text-2xl font-bold">Your first station awaits</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              Eight minutes, one complete UWA station — history, findings, reasoning, management —
              marked by the examiner exactly like the real thing. Your streak starts today.
            </p>
            <Button asChild size="lg" className="rounded-full">
              <Link href="/cases">
                Take your first station <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <Flame className="h-4 w-4 text-orange-500" /> Practice streak
                </CardDescription>
                <CardTitle className="text-3xl tabular-nums">
                  {streak} <span className="text-base font-medium text-muted-foreground">day{streak === 1 ? "" : "s"}</span>
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <GraduationCap className="h-4 w-4 text-violet-500" /> Stations done
                </CardDescription>
                <CardTitle className="text-3xl tabular-nums">
                  {scored.length}
                  <span className="text-base font-medium text-muted-foreground"> scored · {attempts.length} total</span>
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <Trophy className="h-4 w-4 text-fuchsia-500" /> Best Global Score
                </CardDescription>
                <CardTitle className="text-3xl tabular-nums">
                  {bestGlobal != null ? bestGlobal : "—"}
                </CardTitle>
                {bestGlobal != null && (
                  <p className="text-[11px] text-muted-foreground">
                    on that station&apos;s own global scale
                  </p>
                )}
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription className="flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4 text-success" /> Form
                </CardDescription>
                <CardTitle className="text-2xl">{formLabel}</CardTitle>
                {form === null && (
                  <p className="text-[11px] text-muted-foreground">unlocks after 4 scored stations</p>
                )}
              </CardHeader>
            </Card>
          </div>

          {growth.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Skill growth — latest station vs the one before</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {growth.map((g) => (
                  <span
                    key={g.code}
                    className={
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold " +
                      (g.delta === "up"
                        ? "bg-success/10 text-success border-success/30"
                        : g.delta === "down"
                          ? "bg-warning/10 text-warning border-warning/30"
                          : "bg-muted text-foreground border-transparent")
                    }
                  >
                    {g.code} · {g.mark}
                    {g.delta === "up" && " ↑"}
                    {g.delta === "down" && " ↓"}
                    {g.delta === "same" && " ="}
                  </span>
                ))}
                <p className="basis-full text-xs text-muted-foreground mt-1">
                  Section-overall marks on the UWA holistic section scale (Poor → Excellent).
                  Arrows compare your latest scored station with the previous one.
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}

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
