"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { CaseRubric, CaseProvenance } from "@/lib/db";

/** FR-CASES-02 (closes discrepancy D-2): free-text search + specialty/difficulty filters. */
export type CaseListItem = {
  id: string;
  title: string;
  specialty: string;
  bodySystem: string | null;
  difficulty: string;
  year: string | null;
  timeLimitMin: number;
  setting: string;
  stationPhases: string[];
  rubric: CaseRubric;
  provenance: CaseProvenance;
};

export function CaseBrowser({ cases }: { cases: CaseListItem[] }) {
  const [q, setQ] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const [difficulty, setDifficulty] = useState("all");

  const specialties = useMemo(() => [...new Set(cases.map((c) => c.specialty))].sort(), [cases]);
  const difficulties = useMemo(() => [...new Set(cases.map((c) => c.difficulty))].sort(), [cases]);

  const filtered = cases.filter((c) => {
    const text = `${c.title} ${c.specialty} ${c.bodySystem ?? ""} ${c.setting}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (specialty !== "all" && c.specialty !== specialty) return false;
    if (difficulty !== "all" && c.difficulty !== difficulty) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search stations…"
            className="w-full h-10 rounded-md border border-input bg-background pl-9 pr-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <select
          value={specialty}
          onChange={(e) => setSpecialty(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="all">All specialties</option>
          {specialties.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="h-10 rounded-md border border-input bg-background px-3 text-sm capitalize"
        >
          <option value="all">All difficulties</option>
          {difficulties.map((d) => (
            <option key={d} value={d} className="capitalize">{d}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((c) => (
          <Card key={c.id} className="flex flex-col">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <CardTitle className="text-base leading-snug">{c.title}</CardTitle>
                <Badge variant="outline" className="capitalize shrink-0">{c.difficulty}</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {c.specialty}
                {c.bodySystem ? ` · ${c.bodySystem}` : ""}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {c.year && <Badge variant="secondary" className="text-[10px]">{c.year}</Badge>}
                {c.rubric.has_op_ps && (
                  <Badge variant="secondary" className="text-[10px]">FOSCE / OP-PS</Badge>
                )}
                {c.provenance.type === "authentic-uwa" ? (
                  <Badge variant="outline" className="text-[10px]">authentic UWA</Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px]">AI-generated</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-between gap-4">
              <div className="text-sm text-muted-foreground space-y-1">
                <p>{c.setting}</p>
                <p className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5" /> {c.timeLimitMin} min ·{" "}
                  <span className="text-xs">phases: {c.stationPhases.join(" → ")}</span>
                </p>
              </div>
              <Button asChild size="sm" className="self-start">
                <Link href={`/cases/${c.id}`}>Open station</Link>
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {filtered.length === 0 && (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No stations match — clear the search or filters.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
