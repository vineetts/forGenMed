import { z } from "zod";

export const PatientYamlSchema = z.object({
  name: z.string(),
  age: z.number().int().min(0).max(120),
  gender: z.enum(["male", "female", "non-binary", "other"]),
  occupation: z.string().optional(),
  suburb: z.string().optional(),
  register: z.enum(["lay", "medical"]).optional(),
  affect: z.string().optional(),
  ice: z
    .object({
      ideas: z.string().optional(),
      concerns: z.string().optional(),
      expectations: z.string().optional(),
    })
    .optional(),
});

export const HpcYamlSchema = z
  .object({
    site: z.string().optional(),
    onset: z.string().optional(),
    character: z.string().optional(),
    radiation: z.string().optional(),
    associated: z.union([z.string(), z.array(z.string())]).optional(),
    timing: z.string().optional(),
    exacerbating: z.string().optional(),
    severity: z.string().optional(),
  })
  .passthrough();

export const ClinicalYamlSchema = z.object({
  hpc: HpcYamlSchema.optional(),
  pmhx: z.array(z.string()).optional(),
  drugs: z
    .array(
      z.object({
        name: z.string(),
        dose: z.string().optional(),
      })
    )
    .optional(),
  allergies: z.array(z.string()).optional(),
  fhx: z.string().optional(),
  shx: z
    .object({
      smoking: z.string().optional(),
      alcohol: z.string().optional(),
      recreational: z.string().optional(),
      occupation: z.string().optional(),
      diet: z.string().optional(),
      travel: z.string().optional(),
      atsi: z
        .enum([
          "identifies_aboriginal",
          "identifies_torres_strait",
          "identifies_both",
          "not_identified",
          "prefer_not_to_say",
        ])
        .optional(),
      home: z.string().optional(),
      sexual: z.string().optional(),
    })
    .optional(),
  ros: z.record(z.string()).optional(),
});

export const DifferentialSchema = z.object({
  dx: z.string(),
  likelihood: z.enum(["low", "medium", "high"]),
  why: z.string().optional(),
});

export const StationYamlSchema = z.object({
  type: z.literal("history_taking"),
  time_limit_seconds: z.number().int().positive().default(480),
  door_note: z.string(),
});

export const AustralianYamlSchema = z.object({
  setting: z.enum(["ed", "gp", "ward", "clinic", "telehealth"]).optional(),
  bulk_billed: z.boolean().optional(),
  pbs_relevant: z.boolean().optional(),
  notes: z.string().optional(),
});

export const CaseYamlSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/, "lowercase, hyphens only"),
  title: z.string(),
  system: z.enum([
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
  ]),
  difficulty: z.enum(["junior", "intermediate", "senior"]),
  summary: z.string().optional(),
  station: StationYamlSchema,
  patient: PatientYamlSchema,
  clinical: ClinicalYamlSchema,
  red_flags: z.array(z.string()).optional(),
  differentials: z.array(DifferentialSchema).optional(),
  hidden_agenda: z.string().optional(),
  australian: AustralianYamlSchema.optional(),
  rubric: z.string().default("standard_history_v1"),
});

export type CaseYaml = z.infer<typeof CaseYamlSchema>;
