"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { requireUser } from "../lib/auth";
import { db, attempts, scores } from "../lib/db";
import { getAttemptWithCase } from "../server/attempts";
import { getStationById } from "../server/cases";
import { scoreAttempt } from "../ai/examiner";
import { resolveModels } from "../lib/anthropic";

export async function endAttemptAction(attemptId: string, timeUsedSeconds: number) {
  const user = await requireUser();
  const data = await getAttemptWithCase(attemptId, user.id);
  if (!data) throw new Error("Attempt not found");

  // Mark attempt complete
  await db
    .update(attempts)
    .set({
      endedAt: new Date(),
      completed: true,
      timeUsedSeconds,
    })
    .where(eq(attempts.id, attemptId));

  // Run examiner if we have any student turns
  const stationData = await getStationById(data.station.id);
  if (!stationData) throw new Error("Station not found");

  const transcript = (data.attempt.transcript ?? []) as Array<{
    role: "patient" | "student";
    content: string;
    ts: string;
    msSinceStart: number;
  }>;

  const hasStudentTurn = transcript.some((t) => t.role === "student");

  if (hasStudentTurn) {
    const models = resolveModels({
      planTier: user.planTier,
      modelConfig: user.modelConfig,
    });
    const byo = user.modelConfig?.byoApiKeyEncrypted ?? null;

    try {
      const result = await scoreAttempt({
        caseTitle: data.case.title,
        doorNote: stationData.station.doorNote,
        clinical: data.case.clinicalFacts,
        redFlags: data.case.redFlags ?? undefined,
        differentials: data.case.differentials ?? undefined,
        rubric: stationData.rubric.schema,
        rubricName: stationData.rubric.name,
        transcript,
        timeUsedSeconds,
        timeLimitSeconds: stationData.station.timeLimitSeconds,
        model: models.examiner,
        byoApiKey: byo,
      });

      await db.insert(scores).values({
        attemptId,
        rubricId: stationData.rubric.id,
        rubricVersion: stationData.rubric.version,
        overallPercent: Math.round(result.score.overallPercent),
        globalRating: result.score.globalRating,
        sectionScores: result.score.sectionScores.map((s) => ({
          sectionId: s.sectionId,
          label: stationData.rubric.schema.sections.find((sec) => sec.id === s.sectionId)?.label ?? s.sectionId,
          score: s.scoredPoints,
          max: s.maxPoints,
          comments: s.comments,
          hits: s.criteria
            .filter((c) => c.verdict === "hit")
            .map((c) => ({ criterionId: c.criterionId, evidence: c.evidence })),
          partials: s.criteria
            .filter((c) => c.verdict === "partial")
            .map((c) => ({ criterionId: c.criterionId, evidence: c.evidence })),
          misses: s.criteria
            .filter((c) => c.verdict === "miss")
            .map((c) => ({ criterionId: c.criterionId })),
        })),
        communication: result.score.communication,
        differentialsConsidered: result.score.differentialsConsidered,
        coachingTips: result.score.coachingTips,
        examinerModel: result.model,
        examinerRawResponse: result.rawResponse as object,
      });
    } catch (err) {
      console.error("Examiner scoring failed:", err);
      // Fall through — user can retry from scorecard page in future
    }
  }

  redirect(`/attempts/${attemptId}`);
}
