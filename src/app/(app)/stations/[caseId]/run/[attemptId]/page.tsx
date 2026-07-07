import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAttemptWithCase, getTranscript } from "@/server/attempts";
import { deadline, nextPhase, questionsForPhase } from "@/server/phase";
import { StationRunner } from "./station-runner";

// finishAttemptAction (examiner scoring, up to ~50s live) executes under this
// segment — Vercel's default duration would kill it (BD-30). 60s = Hobby ceiling.
export const maxDuration = 60;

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
  const phaseQuestions = questionsForPhase(data.case.examinerScript, data.attempt.currentPhase);
  const answersSoFar = turns.filter(
    (t) => t.role === "student" && t.phase === data.attempt.currentPhase,
  ).length;

  return (
    <StationRunner
      attemptId={attemptId}
      phase={data.attempt.currentPhase}
      nextPhase={next}
      questions={phaseQuestions.map((q) => ({ q: q.q, model: q.model }))}
      answersSoFar={answersSoFar}
      persona={data.case.patientScript.persona}
      setting={data.case.setting}
      deadlineIso={deadline(data.attempt.startedAt, data.case.timeLimitMin).toISOString()}
      initialTurns={turns.map((t) => ({ turnNo: t.turnNo, role: t.role, content: t.content }))}
    />
  );
}
