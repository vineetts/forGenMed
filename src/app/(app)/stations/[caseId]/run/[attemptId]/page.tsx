import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getAttemptWithCase, getTranscript } from "@/server/attempts";
import { deadline, nextPhase, questionsForPhase, runnablePhases } from "@/server/phase";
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
  // The findings card stays pinned on screen during probe phases — buried in a
  // scrolling transcript, students answered the diagnosis question without
  // ever seeing the examination findings (UX audit C2).
  const findings =
    data.attempt.currentPhase !== "Hx"
      ? (data.case.progressionCards?.examination_findings?.text ?? null)
      : null;

  return (
    <StationRunner
      // Remount per phase: a same-URL server-action redirect preserves client
      // state otherwise (stale transcript, dead refs — UX audit C1–C4).
      key={data.attempt.currentPhase}
      attemptId={attemptId}
      phase={data.attempt.currentPhase}
      phases={runnablePhases(data.case.stationPhases)}
      nextPhase={next}
      questions={phaseQuestions.map((q) => ({ q: q.q, model: q.model }))}
      answersSoFar={answersSoFar}
      findings={findings}
      persona={data.case.patientScript.persona}
      setting={data.case.setting}
      deadlineIso={deadline(data.attempt.startedAt, data.case.timeLimitMin).toISOString()}
      totalSeconds={data.case.timeLimitMin * 60}
      initialTurns={turns.map((t) => ({ turnNo: t.turnNo, role: t.role, content: t.content }))}
    />
  );
}
