import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAttemptWithCase, getTranscript } from "@/server/attempts";
import { deadline, nextPhase } from "@/server/phase";
import { StationRunner } from "./station-runner";

export default async function StationRunPage({
  params,
}: {
  params: Promise<{ caseId: string; attemptId: string }>;
}) {
  const { caseId, attemptId } = await params;
  const user = await requireUser();

  const data = await getAttemptWithCase(attemptId, user.id);
  if (!data || data.case.id !== caseId) notFound();
  if (data.attempt.status === "scored") redirect(`/attempts/${attemptId}`);

  const turns = await getTranscript(attemptId);
  const next = nextPhase(data.case.stationPhases, data.attempt.currentPhase);

  return (
    <StationRunner
      attemptId={attemptId}
      phase={data.attempt.currentPhase}
      nextPhase={next}
      persona={data.case.patientScript.persona}
      setting={data.case.setting}
      deadlineIso={deadline(data.attempt.startedAt, data.case.timeLimitMin).toISOString()}
      initialTurns={turns.map((t) => ({ turnNo: t.turnNo, role: t.role, content: t.content }))}
    />
  );
}
