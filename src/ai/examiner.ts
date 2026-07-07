import { getAnthropicFor, resolveExaminerModel } from "../lib/anthropic";
import {
  buildExaminerStablePrefix,
  buildExaminerUserMessage,
  type ExaminerPromptInput,
} from "./prompts/examiner-system";
import {
  submitScoreTool,
  SubmitScoreSchema,
  validateScoreSemantics,
  type SubmitScore,
} from "./prompts/examiner-tool-schema";
import { MOCK_AI, mockExaminerScore } from "./mock";
import type { LlmUsage } from "../../drizzle/schema";
import type { KeySource } from "../lib/key-source";

/* ============================================================================
 * DESIGN 2 examiner runtime, with the INFR-RETRY-01 policy:
 *  - sync call (DQ2), 60s hard timeout per call
 *  - forced tool_use; tool input Zod-validated, then semantically validated
 *    (criterion coverage, real turn citations, integer global)
 *  - ONE retry, feeding the validation errors back to the model
 *  - any failure throws — the caller leaves the attempt retryable and no
 *    partial score is ever persisted
 * ========================================================================== */

// 50s per call so a single attempt fits inside the segment's maxDuration=60
// (BD-30). If a slow-but-invalid first call pushes the in-band retry past the
// window, the action dies and the attempt stays retryable via the manual
// "Retry scoring" button (INFR-RETRY-01) — never destructive.
const EXAMINER_TIMEOUT_MS = 50_000;
const MAX_EXAMINER_TOKENS = 4_000;
const THINKING_BUDGET = 2_048;

export interface ExaminerResult {
  score: SubmitScore;
  rawResponse: unknown;
  model: string;
  keySource: KeySource | "mock";
  usage?: LlmUsage;
}

export async function scoreAttempt(
  input: ExaminerPromptInput,
  opts?: { userId?: string },
): Promise<ExaminerResult> {
  const validTurnNos = new Set(input.transcript.map((t) => t.turnNo));

  if (MOCK_AI) {
    const score = mockExaminerScore(input.rubric, input.ranPhases, input.transcript);
    return { score, rawResponse: { mock: true }, model: "mock-examiner", keySource: "mock" };
  }

  const { client: anthropic, source: keySource } = await getAnthropicFor(opts?.userId);
  const model = resolveExaminerModel();
  const system = [
    {
      type: "text" as const,
      text: buildExaminerStablePrefix(),
      cache_control: { type: "ephemeral" as const },
    },
  ];
  const userMessage = buildExaminerUserMessage(input);

  let lastIssues: string[] = [];
  for (let attempt = 1; attempt <= 2; attempt++) {
    const retryNote =
      attempt === 1
        ? ""
        : `\n\nYour previous submission was rejected for these reasons — fix ALL of them and submit again:\n${lastIssues
            .map((i) => `- ${i}`)
            .join("\n")}`;

    const response = await anthropic.messages.create(
      {
        model,
        max_tokens: MAX_EXAMINER_TOKENS + THINKING_BUDGET,
        system,
        thinking: { type: "enabled", budget_tokens: THINKING_BUDGET },
        tools: [submitScoreTool],
        tool_choice: { type: "auto" }, // extended thinking requires non-forced tool choice
        messages: [{ role: "user", content: userMessage + retryNote }],
      },
      { timeout: EXAMINER_TIMEOUT_MS }
    );

    const toolUse = response.content.find((c) => c.type === "tool_use");
    if (!toolUse || toolUse.type !== "tool_use") {
      lastIssues = ["you did not call the submit_score tool — call it exactly once"];
      continue;
    }

    const parsed = SubmitScoreSchema.safeParse(toolUse.input);
    if (!parsed.success) {
      lastIssues = parsed.error.issues.map(
        (i) => `${i.path.join(".") || "(root)"}: ${i.message}`
      );
      continue;
    }

    const semanticIssues = validateScoreSemantics(
      parsed.data,
      input.rubric,
      input.ranPhases,
      validTurnNos
    );
    if (semanticIssues.length > 0) {
      lastIssues = semanticIssues;
      continue;
    }

    return {
      score: parsed.data,
      rawResponse: response,
      model,
      keySource,
      usage: response.usage as LlmUsage,
    };
  }

  throw new Error(`Examiner output invalid after retry: ${lastIssues.join("; ")}`);
}
