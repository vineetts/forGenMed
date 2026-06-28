import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { zodToJsonSchema } from "./zod-to-json";

export const HitMissEnum = z.enum(["hit", "partial", "miss"]);

export const CriterionVerdict = z.object({
  criterionId: z.string(),
  verdict: HitMissEnum,
  evidence: z.string().optional().describe("Verbatim quote from the student's utterance if hit/partial."),
  turnNumber: z.number().int().optional().describe("Turn number in the transcript where this was demonstrated."),
});

export const SectionVerdict = z.object({
  sectionId: z.string(),
  scoredPoints: z.number().min(0),
  maxPoints: z.number().min(0),
  comments: z.string().describe("1–2 sentence summary of how the student performed on this section."),
  criteria: z.array(CriterionVerdict),
});

export const CommunicationSchema = z.object({
  openQuestions: z.number().min(0).max(5).describe("0–5: appropriate use of open questions early in interview."),
  empathy: z.number().min(0).max(5).describe("0–5: empathy demonstrated; cue pickup."),
  signposting: z.number().min(0).max(5).describe("0–5: signposted transitions between sections."),
  jargon: z.number().min(0).max(5).describe("0–5: avoided unexplained medical jargon (5 = no unexplained jargon)."),
  structure: z.number().min(0).max(5).describe("0–5: logical, organised flow."),
  notes: z.string().describe("Brief overall communication summary."),
});

export const ScoreSubmissionSchema = z.object({
  overallPercent: z.number().min(0).max(100),
  globalRating: z.enum(["clear_fail", "borderline", "pass", "good", "excellent"]),
  sectionScores: z.array(SectionVerdict),
  communication: CommunicationSchema,
  differentialsConsidered: z.array(z.string()).describe("Differentials the student explicitly explored. Empty array if none."),
  coachingTips: z
    .array(z.string())
    .min(3)
    .max(5)
    .describe("3–5 specific, actionable coaching tips based on this attempt. Reference what they actually said or didn't say."),
  examinerSummary: z.string().describe("2–3 sentence holistic summary written for the student."),
});

export type ScoreSubmission = z.infer<typeof ScoreSubmissionSchema>;

export const submitScoreTool: Anthropic.Tool = {
  name: "submit_score",
  description:
    "Submit the OSCE examiner score for this attempt. Provide section-by-section verdicts citing verbatim student utterances and turn numbers where criteria were met.",
  input_schema: zodToJsonSchema(ScoreSubmissionSchema) as Anthropic.Tool.InputSchema,
};
