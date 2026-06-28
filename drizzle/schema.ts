import {
  pgTable,
  text,
  uuid,
  timestamp,
  integer,
  jsonb,
  boolean,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

/* ============ Enums ============ */

export const universityEnum = pgEnum("university", [
  "usyd",
  "unimelb",
  "monash",
  "unsw",
  "uq",
  "uwa",
  "adelaide",
  "deakin",
  "flinders",
  "griffith",
  "uon",
  "uts",
  "wsu",
  "other",
]);

export const systemEnum = pgEnum("clinical_system", [
  "cardio",
  "resp",
  "gi",
  "neuro",
  "msk",
  "endo",
  "renal",
  "psych",
  "paeds",
  "obgyn",
  "derm",
  "ent",
  "haem",
  "infect",
  "general",
]);

export const difficultyEnum = pgEnum("difficulty", [
  "junior",
  "intermediate",
  "senior",
]);

export const stationTypeEnum = pgEnum("station_type", [
  "history_taking",
  // future: examination, communication, procedural, data_interpretation, counselling
]);

export const caseStatusEnum = pgEnum("case_status", ["draft", "published", "retired"]);

export const globalRatingEnum = pgEnum("global_rating", [
  "clear_fail",
  "borderline",
  "pass",
  "good",
  "excellent",
]);

export const planTierEnum = pgEnum("plan_tier", ["free", "premium", "byo_key"]);

/* ============ Tables ============ */

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clerkId: text("clerk_id").notNull().unique(),
    email: text("email").notNull(),
    displayName: text("display_name"),
    university: universityEnum("university"),
    yearOfStudy: integer("year_of_study"),
    planTier: planTierEnum("plan_tier").notNull().default("free"),
    modelConfig: jsonb("model_config").$type<{
      patientModel?: string;
      examinerModel?: string;
      byoApiKeyEncrypted?: string;
    }>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    clerkIdx: uniqueIndex("users_clerk_id_idx").on(t.clerkId),
  })
);

export const cases = pgTable(
  "cases",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    system: systemEnum("system").notNull(),
    difficulty: difficultyEnum("difficulty").notNull(),
    summary: text("summary"),
    patientProfile: jsonb("patient_profile").notNull().$type<PatientProfile>(),
    clinicalFacts: jsonb("clinical_facts").notNull().$type<ClinicalFacts>(),
    redFlags: jsonb("red_flags").$type<string[]>().default([]),
    differentials: jsonb("differentials").$type<Differential[]>().default([]),
    hiddenAgenda: text("hidden_agenda"),
    australianContext: jsonb("australian_context").$type<AustralianContext>(),
    sourceYamlHash: text("source_yaml_hash"),
    status: caseStatusEnum("status").notNull().default("draft"),
    authorId: uuid("author_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    systemIdx: index("cases_system_idx").on(t.system),
    statusIdx: index("cases_status_idx").on(t.status),
  })
);

export const rubrics = pgTable(
  "rubrics",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    version: integer("version").notNull().default(1),
    stationType: stationTypeEnum("station_type").notNull(),
    schema: jsonb("schema").notNull().$type<RubricSchema>(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    typeDefaultIdx: index("rubrics_type_default_idx").on(t.stationType, t.isDefault),
  })
);

export const stations = pgTable(
  "stations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    caseId: uuid("case_id")
      .notNull()
      .references(() => cases.id, { onDelete: "cascade" }),
    stationType: stationTypeEnum("station_type").notNull(),
    doorNote: text("door_note").notNull(),
    timeLimitSeconds: integer("time_limit_seconds").notNull().default(480),
    rubricId: uuid("rubric_id")
      .notNull()
      .references(() => rubrics.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({ caseIdx: index("stations_case_idx").on(t.caseId) })
);

export const attempts = pgTable(
  "attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    stationId: uuid("station_id")
      .notNull()
      .references(() => stations.id, { onDelete: "cascade" }),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
    completed: boolean("completed").notNull().default(false),
    timeUsedSeconds: integer("time_used_seconds"),
    transcript: jsonb("transcript").$type<TranscriptTurn[]>().default([]),
    patientModel: text("patient_model"),
    patientSystemPromptHash: text("patient_system_prompt_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => ({
    userIdx: index("attempts_user_idx").on(t.userId),
    stationIdx: index("attempts_station_idx").on(t.stationId),
  })
);

export const scores = pgTable("scores", {
  id: uuid("id").primaryKey().defaultRandom(),
  attemptId: uuid("attempt_id")
    .notNull()
    .unique()
    .references(() => attempts.id, { onDelete: "cascade" }),
  rubricId: uuid("rubric_id")
    .notNull()
    .references(() => rubrics.id),
  rubricVersion: integer("rubric_version").notNull(),
  overallPercent: integer("overall_percent").notNull(),
  globalRating: globalRatingEnum("global_rating").notNull(),
  sectionScores: jsonb("section_scores").notNull().$type<SectionScore[]>(),
  communication: jsonb("communication").$type<CommunicationScore>(),
  differentialsConsidered: jsonb("differentials_considered").$type<string[]>().default([]),
  coachingTips: jsonb("coaching_tips").$type<string[]>().default([]),
  examinerModel: text("examiner_model").notNull(),
  examinerRawResponse: jsonb("examiner_raw_response"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const scoreFeedback = pgTable("score_feedback", {
  id: uuid("id").primaryKey().defaultRandom(),
  scoreId: uuid("score_id")
    .notNull()
    .references(() => scores.id, { onDelete: "cascade" }),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  rating: text("rating", { enum: ["fair", "unfair"] }).notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/* ============ Relations ============ */

export const casesRelations = relations(cases, ({ many, one }) => ({
  stations: many(stations),
  author: one(users, { fields: [cases.authorId], references: [users.id] }),
}));

export const stationsRelations = relations(stations, ({ one, many }) => ({
  case: one(cases, { fields: [stations.caseId], references: [cases.id] }),
  rubric: one(rubrics, { fields: [stations.rubricId], references: [rubrics.id] }),
  attempts: many(attempts),
}));

export const attemptsRelations = relations(attempts, ({ one }) => ({
  user: one(users, { fields: [attempts.userId], references: [users.id] }),
  station: one(stations, { fields: [attempts.stationId], references: [stations.id] }),
  score: one(scores, { fields: [attempts.id], references: [scores.attemptId] }),
}));

export const scoresRelations = relations(scores, ({ one, many }) => ({
  attempt: one(attempts, { fields: [scores.attemptId], references: [attempts.id] }),
  rubric: one(rubrics, { fields: [scores.rubricId], references: [rubrics.id] }),
  feedback: many(scoreFeedback),
}));

/* ============ JSONB shapes ============ */

export type PatientProfile = {
  name: string;
  age: number;
  gender: "male" | "female" | "non-binary" | "other";
  occupation?: string;
  suburb?: string;
  register?: "lay" | "medical";
  affect?: string;
  ice?: { ideas?: string; concerns?: string; expectations?: string };
};

export type ClinicalFacts = {
  hpc?: Record<string, string | string[]>;
  pmhx?: string[];
  drugs?: { name: string; dose?: string }[];
  allergies?: string[];
  fhx?: string;
  shx?: {
    smoking?: string;
    alcohol?: string;
    recreational?: string;
    occupation?: string;
    diet?: string;
    travel?: string;
    atsi?: "identifies_aboriginal" | "identifies_torres_strait" | "identifies_both" | "not_identified" | "prefer_not_to_say";
    home?: string;
    sexual?: string;
  };
  ros?: Record<string, string>;
};

export type Differential = {
  dx: string;
  likelihood: "low" | "medium" | "high";
  why?: string;
};

export type AustralianContext = {
  bulkBilled?: boolean;
  pbsRelevant?: boolean;
  setting?: "ed" | "gp" | "ward" | "clinic" | "telehealth";
  notes?: string;
};

export type TranscriptTurn = {
  role: "patient" | "student";
  content: string;
  ts: string; // ISO
  msSinceStart: number;
};

export type RubricSchema = {
  sections: RubricSection[];
  globalRatingScale: readonly ("clear_fail" | "borderline" | "pass" | "good" | "excellent")[];
};

export type RubricSection = {
  id: string;
  label: string;
  weight: number;
  mustPass?: boolean;
  criteria: RubricCriterion[];
};

export type RubricCriterion = {
  id: string;
  label: string;
  points: number;
  hint?: string;
};

export type SectionScore = {
  sectionId: string;
  label: string;
  score: number;
  max: number;
  comments?: string;
  hits: { criterionId: string; evidence?: string }[];
  partials: { criterionId: string; evidence?: string }[];
  misses: { criterionId: string }[];
};

export type CommunicationScore = {
  openQuestions: number;
  empathy: number;
  signposting: number;
  jargon: number;
  structure: number;
  notes?: string;
};
