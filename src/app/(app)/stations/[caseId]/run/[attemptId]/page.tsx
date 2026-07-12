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
  const phases = runnablePhases(data.case.stationPhases);
  const next = nextPhase(data.case.stationPhases, data.attempt.currentPhase);
  const phaseQuestions = questionsForPhase(data.case.examinerScript, data.attempt.currentPhase);
  const answersSoFar = turns.filter(
    (t) => t.role === "student" && t.phase === data.attempt.currentPhase,
  ).length;
  // Revealed progression cards stay pinned on screen during probe phases —
  // buried in a scrolling transcript, students answered questions without
  // ever seeing the findings (UX audit C2). A card is "revealed" once its
  // trigger phase has actually been left (CR6/CR7 generalization of the old
  // single hardcoded Hx→examination_findings card — BD-42).
  const currentIdx = phases.indexOf(data.attempt.currentPhase);
  const revealedCards = Object.entries(data.case.progressionCards ?? {})
    .filter(([, card]) => {
      if (card.at_start) return true;
      if (!card.after_phase) return false;
      const afterIdx = phases.indexOf(card.after_phase);
      return afterIdx >= 0 && currentIdx >= 0 && afterIdx < currentIdx;
    })
    .map(([key, card]) => ({
      key,
      label: key.replaceAll("_", " ").replace(/^./, (c) => c.toUpperCase()),
      content: card.content,
      image: card.image,
      images: card.images,
    }));

  return (
    <StationRunner
      // Remount per phase: a same-URL server-action redirect preserves client
      // state otherwise (stale transcript, dead refs — UX audit C1–C4).
      key={data.attempt.currentPhase}
      attemptId={attemptId}
      caseId={data.case.id}
      phase={data.attempt.currentPhase}
      phases={phases}
      nextPhase={next}
      questions={phaseQuestions.map((q) => ({ q: q.q, model: q.model }))}
      answersSoFar={answersSoFar}
      revealedCards={revealedCards}
      persona={data.case.patientScript?.persona ?? null}
      setting={data.case.setting}
      deadlineIso={deadline(data.attempt.startedAt, data.case.timeLimitMin).toISOString()}
      totalSeconds={data.case.timeLimitMin * 60}
      initialTurns={turns.map((t) => ({ turnNo: t.turnNo, role: t.role, content: t.content }))}
    />
  );
}
