import { getAnthropic } from "../lib/anthropic";
import { buildExaminerPrompt, type ExaminerPromptInput } from "./prompts/examiner-system";
import { submitScoreTool, ScoreSubmissionSchema, type ScoreSubmission } from "./prompts/examiner-tool-schema";
import { MOCK_AI, mockExaminerScore } from "./mock";

export interface ExaminerScoreInput extends ExaminerPromptInput {
  model: string;
  byoApiKey?: string | null;
}

export interface ExaminerResult {
  score: ScoreSubmission;
  rawResponse: unknown;
  model: string;
}

export async function scoreAttempt(input: ExaminerScoreInput): Promise<ExaminerResult> {
  // Demo / no-key mode: deterministic, rubric-shaped score.
  if (MOCK_AI && !input.byoApiKey) {
    const score = mockExaminerScore(input.rubric, input.caseTitle, input.differentials);
    return { score, rawResponse: { mock: true }, model: "mock-examiner" };
  }

  const anthropic = getAnthropic({ byoApiKey: input.byoApiKey });
  const { system, user } = buildExaminerPrompt(input);

  const response = await anthropic.messages.create({
    model: input.model,
    max_tokens: 6000,
    system,
    tools: [submitScoreTool],
    tool_choice: { type: "tool", name: "submit_score" },
    messages: [{ role: "user", content: user }],
  });

  const toolUse = response.content.find((c) => c.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Examiner did not call submit_score tool.");
  }

  const parsed = ScoreSubmissionSchema.parse(toolUse.input);
  return { score: parsed, rawResponse: response, model: input.model };
}
