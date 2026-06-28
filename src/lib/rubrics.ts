import type { RubricSchema } from "../../drizzle/schema";

/**
 * Standard Australian history-taking rubric v1. Built from common elements across
 * USyd, UNSW, Monash, UniMelb, UQ. Per-university overrides land in Phase 2.
 */
export const STANDARD_HISTORY_RUBRIC_V1: RubricSchema = {
  globalRatingScale: ["clear_fail", "borderline", "pass", "good", "excellent"] as const,
  sections: [
    {
      id: "introduction",
      label: "Introduction & Consent",
      weight: 5,
      mustPass: true,
      criteria: [
        { id: "intro_name_role", label: "Introduces self with name and role", points: 1 },
        { id: "intro_confirm_patient", label: "Confirms patient identity (name, DOB)", points: 1 },
        { id: "intro_purpose", label: "Explains purpose of the consultation", points: 1 },
        { id: "intro_consent", label: "Gains verbal consent", points: 1 },
        { id: "intro_comfort", label: "Checks patient comfort / asks open opening question", points: 1 },
      ],
    },
    {
      id: "hpc_socrates",
      label: "History of Presenting Complaint (SOCRATES / OPQRST)",
      weight: 25,
      criteria: [
        { id: "hpc_site", label: "Site / location of complaint", points: 1 },
        { id: "hpc_onset", label: "Onset (when, sudden vs gradual, activity at onset)", points: 2 },
        { id: "hpc_character", label: "Character / quality", points: 1 },
        { id: "hpc_radiation", label: "Radiation", points: 1 },
        { id: "hpc_associated", label: "Associated symptoms", points: 2 },
        { id: "hpc_timing", label: "Timing / progression / pattern", points: 2 },
        { id: "hpc_exacerbating", label: "Exacerbating / relieving factors", points: 2 },
        { id: "hpc_severity", label: "Severity (eg. 0–10 scale)", points: 1 },
        { id: "hpc_previous_episodes", label: "Previous similar episodes", points: 1 },
      ],
    },
    {
      id: "red_flags",
      label: "Red Flag / Safety Screening",
      weight: 15,
      mustPass: true,
      criteria: [
        { id: "rf_screened", label: "Screens for system-appropriate red flags", points: 5 },
        { id: "rf_safety", label: "Asks about features suggesting urgent/emergent pathology", points: 3 },
        { id: "rf_complications", label: "Asks about complications relevant to presentation", points: 2 },
      ],
    },
    {
      id: "pmhx",
      label: "Past Medical History",
      weight: 8,
      criteria: [
        { id: "pmhx_chronic", label: "Asks about chronic conditions (DM, HTN, IHD, etc.)", points: 2 },
        { id: "pmhx_surgical", label: "Asks about surgical history", points: 1 },
        { id: "pmhx_hospital", label: "Asks about hospital admissions", points: 1 },
        { id: "pmhx_relevant", label: "Asks about conditions specifically relevant to presenting complaint", points: 2 },
      ],
    },
    {
      id: "drugs_allergies",
      label: "Medications & Allergies",
      weight: 8,
      criteria: [
        { id: "meds_prescribed", label: "Asks about prescribed medications", points: 2 },
        { id: "meds_otc", label: "Asks about over-the-counter / supplements", points: 1 },
        { id: "meds_compliance", label: "Asks about adherence/compliance", points: 1 },
        { id: "allergies_drug", label: "Asks about drug allergies (and reaction)", points: 2 },
      ],
    },
    {
      id: "fhx",
      label: "Family History",
      weight: 5,
      criteria: [
        { id: "fhx_relevant", label: "Asks about FHx relevant to presentation", points: 2 },
        { id: "fhx_first_degree", label: "Specifies first-degree relatives", points: 1 },
      ],
    },
    {
      id: "shx",
      label: "Social History",
      weight: 12,
      criteria: [
        { id: "shx_smoking", label: "Asks about smoking (pack-years if positive)", points: 2 },
        { id: "shx_alcohol", label: "Asks about alcohol (standard drinks/week)", points: 2 },
        { id: "shx_recreational", label: "Asks about recreational drugs (where appropriate)", points: 1 },
        { id: "shx_occupation", label: "Asks about occupation", points: 1 },
        { id: "shx_living", label: "Asks about living situation / supports", points: 1 },
        { id: "shx_atsi", label: "Asks about Aboriginal/Torres Strait Islander status appropriately", points: 1 },
        { id: "shx_function", label: "Asks about functional impact of presenting complaint", points: 2 },
      ],
    },
    {
      id: "ice",
      label: "Ideas, Concerns & Expectations",
      weight: 8,
      criteria: [
        { id: "ice_ideas", label: "Asks what the patient thinks is going on", points: 2 },
        { id: "ice_concerns", label: "Asks about specific worries / fears", points: 2 },
        { id: "ice_expectations", label: "Asks what the patient is hoping for from the consult", points: 2 },
      ],
    },
    {
      id: "ros",
      label: "Systems Review",
      weight: 4,
      criteria: [
        { id: "ros_relevant", label: "Reviews systems relevant to differential", points: 3 },
      ],
    },
    {
      id: "closing",
      label: "Summary & Closing",
      weight: 5,
      criteria: [
        { id: "close_summarise", label: "Summarises the history back to the patient", points: 2 },
        { id: "close_next", label: "Explains next steps / plan", points: 2 },
        { id: "close_invite", label: "Invites questions, thanks patient", points: 1 },
      ],
    },
    {
      id: "communication",
      label: "Communication Skills",
      weight: 10,
      criteria: [
        { id: "comm_open", label: "Uses open questions early before narrowing", points: 2 },
        { id: "comm_empathy", label: "Demonstrates empathy; acknowledges concerns", points: 2 },
        { id: "comm_signpost", label: "Signposts transitions between sections", points: 1 },
        { id: "comm_jargon", label: "Avoids unexplained medical jargon", points: 2 },
        { id: "comm_structure", label: "Logical, organised flow", points: 3 },
      ],
    },
  ],
};

export const ALL_DEFAULT_RUBRICS = [
  { name: "Standard History Taking Rubric v1", stationType: "history_taking" as const, schema: STANDARD_HISTORY_RUBRIC_V1, isDefault: true },
];
