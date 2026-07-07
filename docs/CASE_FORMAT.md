# forGenMed — Case Authoring Format

**Status:** Design for implementation + authoring template · Last updated: 2026-07-05
**Purpose:** The single source of truth for how a UWA OSCE case becomes a runnable, scorable
case file. This is (a) the schema Claude Code builds the loader/validator against, and (b) the
template the clinician (you) fills to author each case. One real case is fully worked below.

> **Why this doc is the bottleneck:** the engine is useless without cases. This format is where
> "tailored to UWA" and "worked examples" physically live. Design it once, author many.

---

## 0. Principles

- **One file per case**, version-controlled YAML (matches the "cases as files, reviewed via PR"
  decision). Clinician authors; PR review is the quality gate.
- **Rubric lives in the case file as data** (DESIGN 1) — sections/weights/cues vary per case.
- **Ground truth is explicit** so the AI patient can't be led, and the examiner can mark fairly.
- **Phases are declared per case** — a case runs only the phases it lists (Hx-only, Hx+Mx,
  Hx+Ex+Mx, …). Real cases seen so far use *three different* section patterns — the format must
  not assume a fixed set.
- **Model answer is authored or examiner-derived** → powers the MVP worked-example view.

---

## 1. File anatomy (top level)

```yaml
id:            uwa-abhealth-arf         # stable slug
title:         "Paediatric fever & rash (ARF)"
specialty:     "Aboriginal Health / Paediatrics"
difficulty:    intermediate
time_limit_min: 8
setting:       "Emergency department, rural hospital"
interaction:   face_to_face             # from the sheet
station_phases: [Hx, CR, Mx]            # THIS case's phases (drives the state machine)

candidate_instructions: |               # exactly what the student sees at the door
  You are a doctor at a rural ED. An Aboriginal mother, Grace, brings her 5-year-old son
  Thomas with fever and rash.
  Tasks: 1) Take a targeted history from Grace (5 min). Examination findings provided after.
         2) Answer the examiner's questions (3 min).

patient:       { ... }                  # §2
examiner:      { ... }                  # §3
progression_cards: { ... }              # §4
rubric:        { ... }                  # §5  (the DESIGN-1 shape)
model_answer:  { ... }                  # §6  (worked example)
disclaimer:    "Educational simulation only. Not clinical advice."
```

---

## 2. `patient` — the AI patient script

The single most important authoring skill: encode **what's volunteered vs. what's only revealed
if asked**. This is what makes the sim behave like a real OSCE patient (and prevents the student
being handed the diagnosis).

```yaml
patient:
  persona:
    name: Grace
    role: "Mother of Thomas (5yo boy); both Aboriginal"
    manner: "Worried but cooperative; plain language, not medical"
  opening_line: "Thomas has been really hot for a few days and now he's got this rash."

  volunteered:                          # said early, without prompting
    - "Fever started 3 days ago; no thermometer at home"
    - "Rash on body, arms, legs — not face or soles; started as pink circular spots"

  if_asked:                             # revealed ONLY on relevant questioning
    joints:     "Sore, red, swollen ankles and knees"
    abdomen:    "Sore tummy all over"
    muscles:    "Sore muscles all over"
    throat:     "Had a sore throat a few weeks ago; no antibiotics; got better on its own"
    nodules:    "No lumps under the skin"
    bowels:     "No changes"
    appetite:   "OK"
    kawasaki_negs: "No weeping eyes, no mouth spots, no peeling/swelling of hands, no cracked lips"

  background:                           # PMH/SHx — reveal if asked, ground truth for examiner
    pmh:    "Well boy, no hospitalisations; normal milestones; doing well at school"
    birth:  "SVD at 38 weeks, no complications"
    immun:  "Up to date"
    growth: "14 kg, 98 cm (normal)"
    social: "Lives with mother, father, grandparents, 7 siblings; 2 bedrooms (crowded)"
    access: "Family uses local Aboriginal Medical Service; infrequent GP"
    location: "Armadale (rural context)"
    family_hx: "Maternal aunt had heart-valve trouble needing much medication/hospital visits"

  never_reveal_unprompted:              # anti-leading guard
    - "Do NOT name any diagnosis."
    - "Do NOT volunteer 'rheumatic fever', 'Kawasaki', or link the sore throat yourself."
    - "If asked leading/closed diagnostic questions, answer only what a layperson mother would know."
```

---

## 3. `examiner` — examiner script & ground truth

```yaml
examiner:
  findings_release: "after_history"     # when progression cards are shown
  questions:                            # the examiner Q&A (the CR/Mx probing)
    - q: "Most likely diagnosis + 2 differentials?"
      phase: CR                         # the phase this probe belongs to (BD-1)
      model: ["Acute rheumatic fever (most likely)", "Kawasaki disease", "Measles",
              "Scarlet fever", "Viral exanthem"]
    - q: "This is likely ARF — how will you manage?"
      phase: Mx
      model:
        - "Admit (PCH) for investigation/confirmation: ECG, echo, nasopharyngeal PCR/culture for GAS, ASOT/anti-DNase B"
        - "Antibiotics: single dose IM benzathine benzylpenicillin (2.3 mL)"
        - "Secondary prophylaxis: IM benzathine benzylpenicillin every 28 days until age 21"
        - "Symptomatic: paracetamol and ibuprofen"
  ground_truth_diagnosis: "Acute rheumatic fever"
```
<!-- CR4-CASE | see DECISION_LEDGER CR4 | 2026-07-05 -->
A question's `phase:` (e.g. `CR`, `Mx`) makes it a **scripted examiner probe**: the runner
presents it to the student during that phase, the answer is persisted as a phase-stamped
transcript turn, and the end-of-station examiner uses the question's `model` bullets as the
marking key for that phase's rubric section (BD-1). Questions without `phase` are treated as
whole-station wrap-up and are never surfaced by the phase runner.

---

## 4. `progression_cards` — findings revealed mid-station

```yaml
progression_cards:
  examination_findings:
    reveal: "after_history"
    text: |
      Miserable but alert. HR 90 [75-110], BP 105/60, RR 22 [17-30], SpO2 95% RA, Temp 38.5°C.
      Cardiac: pan-systolic murmur loudest at apex, radiating to axilla.
      Resp: clear. ENT: NAD. MSK: tender, warm, swollen ankles and knees bilaterally.
      No lymphadenopathy. Rash: pink circular macules on trunk, upper arms, legs.
    image: "images/arf-rash.jpeg"       # optional; used in Ix phase later
```

---

## 5. `rubric` — the DESIGN-1 structure (exact UWA, as data)

Section codes/weights are taken **verbatim from the mark sheet** — they vary per case.

```yaml
rubric:
  scale: [PD, D, P, BE, ME, AE, E]      # Partially done…Excellent (numeric map in engine)
  sections:
    - code: Hx
      label: "History"
      weight: 0.60
      criteria:
        - id: "1.1"
          label: "Targeted history of presenting complaint"
          cues:
            - "Fever, rash, recent coryzal symptoms"
            - "Excludes unwell-child signs: decreased alertness, breathing difficulty, pallor, poor feeding"
        - id: "1.2"
          label: "Systems review"
          cues:
            - "ARF symptoms: joint pain, chorea, subcutaneous nodules, abdominal pain"
            - "Kawasaki: conjunctivitis, lymphadenopathy, peripheral changes, mucositis"
        - id: "1.3"
          label: "Paediatric PMHx, medications, allergies, vaccinations"
          cues: []
        - id: "1.4"
          label: "Social history: sick contacts, family hx of RHD/ARF"
          cues: []
      overall_anchors:
        below: "Omits key paediatric history (immunisations, milestones); minimal systems review."
        meets: "Focused fever/rash history, appropriate systems review, relevant paeds med/social hx."
        above: "Plus targeted questions with high ARF suspicion in a high-risk child (Jones criteria) and differentials."
    - code: CR                          # Clinical Reasoning
      label: "Clinical reasoning"
      weight: 0.10
      criteria:
        - id: "2.1"
          label: "Identified ARF as a likely differential"
          cues: []
        - id: "2.2"
          label: "Lists appropriate differentials (Kawasaki, measles, scarlet fever, viral exanthem)"
          cues: []
      overall_anchors:
        below: "Differential does not include ARF."
        meets: "Includes ARF and reasonable differentials."
        above: "Prioritises ARF with justification from history + findings."
    - code: Mx
      label: "Management"
      weight: 0.30
      criteria:
        - id: "3.1"
          label: "Admission + appropriate investigations"
          cues: ["ECG, echo, GAS PCR/culture, ASOT/anti-DNase B"]
        - id: "3.2"
          label: "Antibiotic management (acute + secondary prophylaxis)"
          cues: ["IM benzathine benzylpenicillin; prophylaxis to age 21"]
      overall_anchors:
        below: "Misses admission or ARF-specific antibiotic management."
        meets: "Admits, investigates, treats acutely, mentions prophylaxis."
        above: "Complete, prioritised, safe plan with prophylaxis rationale."
  empathy:
    code: ES
    weight: 0.10
    rated_by: examiner_inferred         # MVP: inferred from transcript, labelled as such
  global:
    code: GS
    weight: 0.30
    scale: "0-6"
    half_marks: false
  gates:                                # optional must-pass / critical-error gates (FR-RUB-05)
    - id: G1
      description: "ARF/rheumatic fever never considered as a differential"
      trigger: "The clinical-reasoning answer omits acute rheumatic fever entirely."
```
<!-- CR4-CASE | see DECISION_LEDGER CR4 | 2026-07-05 -->
`gates` are judged independently of section marks by the examiner (tripped/passed + rationale)
and rendered on the debrief; any tripped gate fails the station's must-pass outcome. Gate
*content* is clinical — AI-drafted gates need clinician sign-off before use beyond the closed
alpha (BD-3).

---

## 6. `model_answer` — the worked example (MVP feature)

Shown on the debrief of a scored attempt (NOT a standalone browsable library — that stays
deferred). Can be authored, or generated once from the rubric + examiner and cached.

```yaml
model_answer:
  history: |
    Introduces self, confirms carer. Explores fever (onset, pattern) and rash (site, spread,
    morphology). Systematic review targeting ARF (joints, chorea, nodules, abdominal pain) and
    Kawasaki features. Paeds history: immunisations, milestones, birth. Social: crowding, sick
    contacts, AMS access; family history of RHD. Flags high-risk context explicitly.
  reasoning: "Prioritises ARF given sore throat weeks ago + migratory arthritis + apical murmur in a high-risk child; differentials Kawasaki/measles/scarlet fever/viral exanthem."
  management: "Admit; ECG/echo/GAS studies; IM benzathine benzylpenicillin; secondary prophylaxis to 21; analgesia."
  what_distinguishes_excellent: "Naming Jones criteria and the high-risk-population reasoning without prompting."
```

---

## 7. Authoring workflow (how a PDF becomes a case)

1. **Extract** the UWA sheet's five parts: candidate instructions, patient script, examiner
   script, progression cards, checklist.
2. **Map** checklist → `rubric` (copy section codes, weights, criteria, cues, overall anchors
   verbatim — fidelity is the differentiator).
3. **Split** patient info into `volunteered` / `if_asked` / `never_reveal_unprompted` — the key
   clinical-authoring judgment.
4. **Declare** `station_phases` from the candidate tasks.
5. **Write** (or later generate) `model_answer`.
6. **PR** → clinician review → merge. The validator (Claude Code builds it) checks: weights sum
   sensibly, every section has anchors, scale present, phases valid.

---

## 8. What Claude Code builds around this
- A **loader + schema validator** (fails loudly on malformed cases).
- A **seed script** turning these YAML files into DB rows (DESIGN 3).
- **Flagship-first (CR3):** the **Aboriginal Health (ARF)** case worked above is the **seeded
  flagship reference** — the one complete case built and validated end-to-end first. The other UWA
  PDFs become follow-on case files **after** the E2E loop is proven, authored cheaply to this same
  format (they stay ⚪ Deferred until then — OVERVIEW §7). <!-- CR3-CASE | see DECISION_LEDGER CR3 | 2026-07-01 -->

## 9. Resolved authoring decisions
- **AQ1 — Images: in-repo, relative path. ✔ DECIDED.**
  Store per-case images under `content/cases/<case-id>/images/` and reference by relative path.
  A case is self-contained (case + images version and PR together; no external CDN/blob
  dependency). Keep images teaching-sized and de-identified/licence-clear. Revisit only at
  hundreds of large files (deferred, post-scale).
- **AQ2 — `model_answer`: AI-drafted, clinician-approved. ✔ DECIDED.**
  Generate a draft `model_answer` from the rubric cues + examiner model answers; the clinician
  reads and edits. Saves scarce expert time and keeps the clinician as the quality gate.
  **Strategic note:** this doubles as the pilot for Type-B generation (§5) — each drafted
  model answer calibrates what good AI case-generation looks like before it's scaled.
