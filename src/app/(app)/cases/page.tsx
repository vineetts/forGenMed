import { requireUser } from "@/lib/auth";
import { listCases } from "@/server/cases";
import { CaseBrowser } from "./case-browser";

export default async function CasesPage() {
  await requireUser();
  const rows = await listCases();
  return (
    <div className="container py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">UWA OSCE stations</h1>
        <p className="text-muted-foreground mt-1">
          {rows.length} station{rows.length === 1 ? "" : "s"} available. Search or filter, then
          open a station to see the candidate instructions.
        </p>
      </div>
      <CaseBrowser cases={rows} />
    </div>
  );
}
