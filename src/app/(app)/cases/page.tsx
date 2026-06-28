import Link from "next/link";
import { listPublishedCases } from "@/server/cases";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function CasesPage() {
  const cases = await listPublishedCases();

  // Group by system for browsability
  const bySystem = cases.reduce<Record<string, typeof cases>>((acc, c) => {
    (acc[c.system] ??= []).push(c);
    return acc;
  }, {});

  return (
    <div className="container py-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold">OSCE Cases</h1>
        <p className="text-muted-foreground mt-1">
          {cases.length} history-taking case{cases.length === 1 ? "" : "s"} available. Pick one to start a timed practice station.
        </p>
      </div>

      {Object.entries(bySystem).map(([system, caseList]) => (
        <section key={system}>
          <h2 className="text-lg font-semibold capitalize mb-3">{systemLabel(system)}</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {caseList.map((c) => (
              <Card key={c.id} className="flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base leading-snug">{c.title}</CardTitle>
                    <Badge variant="outline" className="capitalize shrink-0">
                      {c.difficulty}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col justify-between gap-4">
                  <p className="text-sm text-muted-foreground line-clamp-3">{c.summary}</p>
                  <Button asChild size="sm" className="self-start">
                    <Link href={`/cases/${c.slug}`}>Open station</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ))}

      {cases.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            No cases seeded yet. Run <code className="text-foreground">pnpm seed:cases</code> after setting up your database.
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function systemLabel(s: string): string {
  const map: Record<string, string> = {
    cardio: "Cardiovascular",
    resp: "Respiratory",
    gi: "Gastrointestinal",
    neuro: "Neurology",
    msk: "Musculoskeletal",
    endo: "Endocrinology",
    renal: "Renal",
    psych: "Psychiatry",
    paeds: "Paediatrics",
    obgyn: "Obstetrics & Gynaecology",
    derm: "Dermatology",
    ent: "ENT",
    haem: "Haematology",
    infect: "Infectious Diseases",
    general: "General",
  };
  return map[s] ?? s;
}
