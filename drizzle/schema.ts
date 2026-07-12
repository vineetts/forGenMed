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
  bodySystem: text("body_system"),
  difficulty: text("difficulty").notNull(),
  year: text("year"),
  timeLimitMin: integer("time_limit_min").notNull(),
  setting: text("setting").notNull(),
  interaction: text("interaction").notNull(),
  stationPhases: text("station_phases").array().notNull(),
  candidateInstructions: text("candidate_instructions").notNull(),
  // Nullable: a small number of stations (examiner-roleplay-as-registrar,
  // e.g. the Surgery FOSCE case) have no simulated patient at all (CR6).
  patientScript: jsonb("patient_script").$type<PatientScript | null>(),
  examinerScript: jsonb("examiner_script").notNull().$type<ExaminerScript>(),
  progressionCards: jsonb("progression_cards").$type<ProgressionCards>(),
  rubric: jsonb("rubric").notNull().$type<CaseRubric>(),
  modelAnswer: jsonb("model_answer").$type<ModelAnswer>(),
  disclaimer: text("disclaimer").notNull(),
  // CR6: provenance is now a structured object (was a flat enum) — carries
  // authoring audit trail (source sheet, transcription notes, review status).
  provenance: jsonb("provenance").notNull().$type<CaseProvenance>(),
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
  // Nullable: a station with no simulated patient (CR6) has no empathy score.
  empathy: jsonb("empathy").$type<ScoredEmpathy | null>(),
  global: jsonb("global").notNull().$type<ScoredGlobal>(),
  // Only present when the case's rubric declares has_op_ps (CR7).
  opPs: jsonb("op_ps").$type<ScoredOpPs | null>(),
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
 *
 * CR7 (2026-07-11): the UWA sheet uses TWO SEPARATE scales, not one flat
 * 7-point ladder — confirmed against the physical mark sheet. Per-criterion
 * items are a checklist; the section-overall (and empathy, and op_ps) are a
 * holistic 5-point quality judgement. These are NOT interchangeable, and
 * mixing them was the pre-CR7 defect (one enum drove both).
 * ========================================================================== */

/** Per-criterion checklist mark (CR7). Explicit "not done" so every active
 *  criterion can still be "marked exactly once" without relying on absence. */
export const CHECKLIST_LABELS = ["Not_done", "Partially_done", "Done"] as const;
export type ChecklistLabel = (typeof CHECKLIST_LABELS)[number];
export const CHECKLIST_LABEL_MEANING: Record<ChecklistLabel, string> = {
  Not_done: "Not done",
  Partially_done: "Partially done",
  Done: "Done",
};

/** Section-overall / empathy / op_ps holistic quality mark (CR7, 6-point).
 *  "Not_Attempted" is real UWA FOSCE-template content (a section a candidate
 *  never reached, e.g. ran out of time before task 2) — not a placeholder;
 *  found in the FOSCE mark sheets' own `section_scale` declaration and kept
 *  rather than silently truncated to preserve the source verbatim. */
export const SECTION_SCALE_LABELS = [
  "Not_Attempted",
  "Poor",
  "Below_Expectation",
  "Meets_Expectation",
  "Above_Expectation",
  "Excellent",
] as const;
export type SectionScaleLabel = (typeof SECTION_SCALE_LABELS)[number];
export const SECTION_SCALE_LABEL_MEANING: Record<SectionScaleLabel, string> = {
  Not_Attempted: "Not Attempted",
  Poor: "Poor",
  Below_Expectation: "Below Expectation",
  Meets_Expectation: "Meets Expectation",
  Above_Expectation: "Above Expectation",
  Excellent: "Excellent",
};

/* ---- CASE_FORMAT §2: patient script ---- */
export type PatientScript = {
  persona: { name: string; role: string; manner: string };
  opening_line: string;
  volunteered: string[];
  if_asked: Record<string, string>;
  background: Record<string, string>;
  never_reveal_unprompted: string[];
  /** Things the patient will proactively ask the candidate (FOSCE-style
   *  counselling stations). Source sheets use either shape — kept as
   *  authored rather than forcing a rewrite of transcribed content. */
  patient_questions?: string[] | Record<string, string>;
};

/* ---- CASE_FORMAT §3: examiner script ---- */
export type ExaminerQuestion = { q: string; model: string[]; phase?: string };
export type ExaminerPrompt = { trigger: string; prompt: string };
export type ExaminerScript = {
  findings_release?: string | null;
  /** FOSCE stations may script zero probe questions, relying entirely on
   *  the free-flowing patient/registrar conversation for scoreable content. */
  questions: ExaminerQuestion[];
  ground_truth_diagnosis?: string;
  /** How the examiner should behave when roleplaying (e.g. as a registrar). */
  examiner_role?: string;
  /** How a scripted third party (e.g. a nurse relaying exam findings) behaves. */
  nurse_role?: string;
  /** Marking guidance surfaced to the examiner alongside the rubric. */
  scoring_note?: string;
  /** Mid-station redirects the examiner gives the candidate (e.g. time cues). */
  prompts?: ExaminerPrompt[];
};

/* ---- CASE_FORMAT §4: progression cards ---- */
export type ProgressionCardImage = { path: string; label: string };
export type ProgressionCard = {
  reveal: string;
  content: string;
  image?: string;
  images?: ProgressionCardImage[];
  /** Phase-boundary trigger (CR6/CR7 generalization of the old hardcoded
   *  Hx-only reveal): fires as a system turn when leaving this phase. */
  after_phase?: string;
  /** Fires once, immediately, when the attempt is created. */
  at_start?: boolean;
};
export type ProgressionCards = Record<string, ProgressionCard>;

/* ---- DESIGN 1 / CASE_FORMAT §5: rubric (CR7 unified model) ---- */
export type RubricCriterion = {
  id: string;
  label: string;
  cues: string[];
  /** Always "checklist" in source content — documentation, not branched on. */
  scoring?: string;
  /** Achieving this pushes the section toward Above_Expectation (FOSCE). */
  above_expectation?: boolean;
  /** Missing this is a fail-the-station critical error (mirrors gates). */
  critical?: boolean;
  /** Nested checklist items (FOSCE templates), same shape one level deep. */
  sub_items?: RubricCriterion[];
};
export type RubricSection = {
  code: string;
  label: string;
  weight: number;
  criteria: RubricCriterion[];
  // below/meets/above map onto section_scale's middle rungs (all formats);
  // poor/excellent are FOSCE's outer rungs (optional — classic sections
  // don't author separate text for them).
  overall_anchors: {
    poor?: string;
    below: string;
    meets: string;
    above: string;
    excellent?: string;
  };
};
export type RubricGate = {
  id: string;
  description: string;
  trigger: string;
  critical?: boolean;
};
export type RubricOpPs = {
  code: string;
  label: string;
  weight: number;
  anchors: { poor: string; below: string; meets: string; above: string; excellent: string };
};
export type CaseRubric = {
  checklist_scale: ChecklistLabel[];
  section_scale: SectionScaleLabel[];
  has_op_ps: boolean;
  op_ps?: RubricOpPs;
  sections: RubricSection[];
  // Nullable: no-patient stations (CR6) score no empathy.
  empathy: { code: string; weight: number; rated_by: string } | null;
  global: {
    code: string;
    weight: number | null;
    scale: string;
    half_marks: boolean;
    contributes_marks: boolean;
    purpose?: string;
    anchors?: Record<string, string>;
  };
  gates?: RubricGate[];
};

/* ---- CASE_FORMAT §6: model answer (worked example view) ---- */
export type ModelAnswer = Record<string, string>;

/* ---- CR6: structured provenance (was a flat enum) ---- */
export type CaseProvenance = {
  type: "authentic-uwa" | "ai-generated";
  source?: string;
  authenticity_notes?: string;
  reviewed_by: string;
};

/* ---- DESIGN 2: examiner structured output (persisted shape) ---- */
export type ScoredCriterion = {
  id: string;
  mark: ChecklistLabel;
  evidence_turns: number[];
  missed: string[];
  comment: string;
};
export type ScoredSection = {
  code: string;
  criteria: ScoredCriterion[];
  section_overall: { mark: SectionScaleLabel; rationale: string };
};
export type ScoredEmpathy = {
  mark: SectionScaleLabel;
  rationale: string;
  /** true when there is no real patient to rate — MVP labels it as such (DQ1). */
  inferred: boolean;
};
export type ScoredGlobal = { score: number; rationale: string };
/** Examiner verdict on a must-pass gate (BD-3). Persisted on scores.gates. */
export type ScoredGate = { id: string; tripped: boolean; rationale: string };
/** Overall Process/Performance verdict (CR6/CR7, FOSCE-template stations only). */
export type ScoredOpPs = { mark: SectionScaleLabel; rationale: string };

/* ---- Anthropic usage capture (INFR-COST-02) ---- */
export type LlmUsage = {
  input_tokens?: number;
  output_tokens?: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
};
