import {
  pgTable,
  text,
  uuid,
  timestamp,
  integer,
  jsonb,
  numeric,
  boolean,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ============================================================================
 * v1.0 schema — DESIGN.md §3 (data model), exactly.
 * Rubric lives ON the case as JSONB (DESIGN 1). Transcript is a table of
 * numbered turns so examiner citations (DESIGN 2) are stable. No tenant_id.
 * ========================================================================== */

/* ============ Enums ============ */

export const userRoleEnum = pgEnum("user_role", ["student", "admin"]);

export const attemptStatusEnum = pgEnum("attempt_status", [
  "active",
  "scored",
  "abandoned",
]);

export const turnRoleEnum = pgEnum("turn_role", ["student", "patient", "system"]);

export const provenanceEnum = pgEnum("case_provenance", [
  "authentic-uwa",
  "ai-generated",
]);

export const feedbackRatingEnum = pgEnum("feedback_rating", ["fair", "unfair"]);

/* ============ Tables ============ */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clerkId: text("clerk_id").notNull().unique(),
    email: text("email").notNull(),
    displayName: text("display_name"),
    role: userRoleEnum("role").notNull().default("student"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ clerkIdx: uniqueIndex("users_clerk_id_idx").on(t.clerkId) })
);

export const cases = pgTable("cases", {
  // The stable slug from the case file (e.g. "uwa-abhealth-arf") IS the id.
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  specialty: text("specialty").notNull(),
  difficulty: text("difficulty").notNull(),
  timeLimitMin: integer("time_limit_min").notNull(),
  setting: text("setting").notNull(),
  interaction: text("interaction").notNull(),
  stationPhases: text("station_phases").array().notNull(),
  candidateInstructions: text("candidate_instructions").notNull(),
  patientScript: jsonb("patient_script").notNull().$type<PatientScript>(),
  examinerScript: jsonb("examiner_script").notNull().$type<ExaminerScript>(),
  progressionCards: jsonb("progression_cards").$type<ProgressionCards>(),
  rubric: jsonb("rubric").notNull().$type<CaseRubric>(),
  modelAnswer: jsonb("model_answer").$type<ModelAnswer>(),
  disclaimer: text("disclaimer").notNull(),
  provenance: provenanceEnum("provenance").notNull().default("authentic-uwa"),
  contentHash: text("content_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    caseId: text("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    status: attemptStatusEnum("status").notNull().default("active"),
    currentPhase: text("current_phase").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    // Scoring claim: set by the caller that wins the right to run the examiner
    // (conditional UPDATE — prevents double Sonnet spend on concurrent finish;
    // stale claims (>90s) are reclaimable so a crashed scorer never bricks it.
    scoringStartedAt: timestamp("scoring_started_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    userIdx: index("attempts_user_idx").on(t.userId),
    caseIdx: index("attempts_case_idx").on(t.caseId),
  })
);

export const transcriptTurns = pgTable(
  "transcript_turns",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => attempts.id, { onDelete: "cascade" }),
    phase: text("phase").notNull(),
    turnNo: integer("turn_no").notNull(),
    role: turnRoleEnum("role").notNull(),
    content: text("content").notNull(),
    // Anthropic usage for the call that produced this turn (patient turns only).
    usage: jsonb("usage").$type<LlmUsage>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    // Citation-stable numbering; also the atomicity guard (INFR-ATOM-01):
    // a retried write can never produce a duplicate turn.
    turnIdx: uniqueIndex("transcript_turns_attempt_turn_idx").on(t.attemptId, t.turnNo),
    attemptIdx: index("transcript_turns_attempt_idx").on(t.attemptId),
  })
);

export const scores = pgTable("scores", {
  id: uuid("id").primaryKey().defaultRandom(),
  // UNIQUE: one score per attempt — retries cannot double-write (INFR-ATOM-01).
  attemptId: uuid("attempt_id")
    .notNull()
    .unique()
    .references(() => attempts.id, { onDelete: "cascade" }),
  rawExaminerResponse: jsonb("raw_examiner_response").notNull(),
  sections: jsonb("sections").notNull().$type<ScoredSection[]>(),
  empathy: jsonb("empathy").notNull().$type<ScoredEmpathy>(),
  global: jsonb("global").notNull().$type<ScoredGlobal>(),
  topCoaching: jsonb("top_coaching").notNull().$type<string[]>(),
  // Must-pass gate outcomes per rubric.gates[]. Nullable so pre-step-4
  // attempts (with no gate scoring) render "no gate outcomes" cleanly.
  gates: jsonb("gates").$type<ScoredGate[]>(),
  // Overall must-pass outcome derived from gates (any tripped → failed).
  mustPassFailed: boolean("must_pass_failed"),
  // Analytics only — students see labels + global, never a single % (DESIGN 2).
  weightedTotalNum: numeric("weighted_total_num", { precision: 6, scale: 4 }),
  model: text("model").notNull(),
  usage: jsonb("usage").$type<LlmUsage>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const scoreFeedback = pgTable(
  "score_feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    scoreId: uuid("score_id")
      .notNull()
      .references(() => scores.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rating: feedbackRatingEnum("rating").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    onePerUser: uniqueIndex("score_feedback_score_user_idx").on(t.scoreId, t.userId),
  })
);

/* ============ Relations ============ */

export const casesRelations = relations(cases, ({ many }) => ({
  attempts: many(attempts),
}));

export const attemptsRelations = relations(attempts, ({ one, many }) => ({
  user: one(users, { fields: [attempts.userId], references: [users.id] }),
  case: one(cases, { fields: [attempts.caseId], references: [cases.id] }),
  turns: many(transcriptTurns),
  score: one(scores, { fields: [attempts.id], references: [scores.attemptId] }),
}));

export const transcriptTurnsRelations = relations(transcriptTurns, ({ one }) => ({
  attempt: one(attempts, { fields: [transcriptTurns.attemptId], references: [attempts.id] }),
}));

export const scoresRelations = relations(scores, ({ one, many }) => ({
  attempt: one(attempts, { fields: [scores.attemptId], references: [attempts.id] }),
  feedback: many(scoreFeedback),
}));

/* ============================================================================
 * JSONB shapes — mirror CASE_FORMAT.md (case content) and DESIGN.md 1–2
 * (rubric + examiner output). These are THE shared types for the whole app.
 * ========================================================================== */

/** The fixed UWA 7-point scale (DESIGN 1). */
export const SCALE_LABELS = ["PD", "D", "P", "BE", "ME", "AE", "E"] as const;
export type ScaleLabel = (typeof SCALE_LABELS)[number];

export const SCALE_LABEL_MEANING: Record<ScaleLabel, string> = {
  PD: "Partially done",
  D: "Done",
  P: "Poor",
  BE: "Below Expectations",
  ME: "Meets Expectations",
  AE: "Above Expectations",
  E: "Excellent",
};

/* ---- CASE_FORMAT §2: patient script ---- */
export type PatientScript = {
  persona: { name: string; role: string; manner: string };
  opening_line: string;
  volunteered: string[];
  if_asked: Record<string, string>;
  background: Record<string, string>;
  never_reveal_unprompted: string[];
};

/* ---- CASE_FORMAT §3: examiner script ---- */
export type ExaminerQuestion = { q: string; model: string[]; phase?: string };
export type ExaminerScript = {
  findings_release?: string;
  questions: ExaminerQuestion[];
  ground_truth_diagnosis: string;
};

/* ---- CASE_FORMAT §4: progression cards ---- */
export type ProgressionCard = { reveal: string; text: string; image?: string };
export type ProgressionCards = Record<string, ProgressionCard>;

/* ---- DESIGN 1 / CASE_FORMAT §5: rubric ---- */
export type RubricCriterion = { id: string; label: string; cues: string[] };
export type RubricSection = {
  code: string;
  label: string;
  weight: number;
  criteria: RubricCriterion[];
  overall_anchors: { below: string; meets: string; above: string };
};
export type RubricGate = { id: string; description: string; trigger: string };
export type CaseRubric = {
  scale: ScaleLabel[];
  sections: RubricSection[];
  empathy: { code: string; weight: number; rated_by: string };
  global: { code: string; weight: number; scale: string; half_marks: boolean };
  gates?: RubricGate[];
};

/* ---- CASE_FORMAT §6: model answer (worked example view) ---- */
export type ModelAnswer = Record<string, string>;

/* ---- DESIGN 2: examiner structured output (persisted shape) ---- */
export type ScoredCriterion = {
  id: string;
  mark: ScaleLabel;
  evidence_turns: number[];
  missed: string[];
  comment: string;
};
export type ScoredSection = {
  code: string;
  criteria: ScoredCriterion[];
  section_overall: { mark: ScaleLabel; rationale: string };
};
export type ScoredEmpathy = {
  mark: ScaleLabel;
  rationale: string;
  /** true when there is no real patient to rate — MVP labels it as such (DQ1). */
  inferred: boolean;
};
export type ScoredGlobal = { score: number; rationale: string };
/** Examiner verdict on a must-pass gate (BD-3). Persisted on scores.gates. */
export type ScoredGate = { id: string; tripped: boolean; rationale: string };

/* ---- Anthropic usage capture (INFR-COST-02) ---- */
export type LlmUsage = {
  input_tokens?: number;
  output_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
};
