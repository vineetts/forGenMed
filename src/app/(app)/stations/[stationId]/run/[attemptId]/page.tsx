import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAttemptWithCase } from "@/server/attempts";
import { getStationById } from "@/server/cases";
import { StationRunner } from "./station-runner";
import type { TranscriptTurn } from "../../../../../../../drizzle/schema";

export default async function StationRunPage({
  params,
}: {
  params: Promise<{ stationId: string; attemptId: string }>;
}) {
  const { stationId, attemptId } = await params;
  const user = await requireUser();
  const data = await getAttemptWithCase(attemptId, user.id);
  if (!data) notFound();
  if (data.attempt.stationId !== stationId) notFound();

  // If already completed, jump to the scorecard
  if (data.attempt.completed) {
    redirect(`/attempts/${attemptId}`);
  }

  const stationData = await getStationById(stationId);
  if (!stationData) notFound();

  return (
    <StationRunner
      attemptId={attemptId}
      patientName={data.case.patientProfile.name}
      doorNote={stationData.station.doorNote}
      timeLimitSeconds={stationData.station.timeLimitSeconds}
      initialTranscript={(data.attempt.transcript ?? []) as TranscriptTurn[]}
      startedAt={data.attempt.startedAt.toISOString()}
    />
  );
}
