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
body_system:   "Paediatrics"            # optional (CR6) — drives the case-browser filter
difficulty:    intermediate
year:          "2022"                   # optional (CR6) — the source sheet's exam year, if known
time_limit_min: 8
setting:       "Emergency department, rural hospital"
interaction:   face_to_face             # from the sheet
station_phases: [Hx, CR, Mx]            # THIS case's phases (drives the state machine)

candidate_instructions: |               # exactly what the student sees at the door
  You are a doctor at a rural ED. An Aboriginal mother, Grace, brings her 5-year-old son
  Thomas with fever and rash.
  Tasks: 1) Take a targeted history from Grace (5 min). Examination findings provided after.
         2) Answer the examiner's questions (3 min).

patient:       { ... }                  # §2 — or `null` for a no-simulated-patient station (CR6)
examiner:      { ... }                  # §3
progression_cards: { ... }              # §4
rubric:        { ... }                  # §5  (the DESIGN-1 shape, CR7 two-scale model)
model_answer:  { ... }                  # §6  (worked example)
disclaimer:    "Educational simulation only. Not clinical advice."
provenance:    { ... }                  # AQ3 below (CR6 — authorship/authenticity audit trail)
```
<!-- CR6-CASE | see DECISION_LEDGER CR6 | 2026-07-08 -->
`body_system` and `year` are optional display metadata (case-browser filters/badges) — omit or
set `null` when the source sheet doesn't state them.

---

## 2. `patient` — the AI patient script

The single most important authoring skill: encode **what's volunteered vs. what's only revealed
if asked**. This is what makes the sim behave like a real OSCE patient (and prevents the student
being handed the diagnosis).

<!-- CR6-CASE | see DECISION_LEDGER CR6 | 2026-07-08 -->
**`patient: null` (CR6):** a small number of stations have no simulated patient at all — the
examiner roleplays a colleague (e.g. a registrar) and the student presents findings/a plan
directly to them. Set the whole `patient` key to `null` (not a persona object with nulled-out
fields); such a station also declares no `Hx` phase and its rubric's `empathy` is `null`.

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
whole-station wrap-up and are never surfaced by the phase runner. `questions: []` is valid — some
counselling-style stations score entirely from the free-flowing patient conversation instead.

<!-- CR6-CASE | see DECISION_LEDGER CR6 | 2026-07-08 -->
**Optional fields** carried through as data (not yet acted on by engine logic, but surfaced to
the examiner prompt so nothing authentic is silently dropped): `ground_truth_diagnosis` (optional
— roleplay stations may have none), `examiner_role` / `nurse_role` (free text — how the examiner
or a scripted third party like a relaying nurse should behave), `scoring_note` (marking emphasis
from the source sheet), `prompts: [{trigger, prompt}]` (mid-station redirects an examiner gives
the candidate, e.g. a time cue).

---

## 4. `progression_cards` — findings revealed mid-station

```yaml
progression_cards:
  examination_findings:
    reveal: "after_history"             # human-readable label — documentation only
    after_phase: Hx                     # (CR6/CR7) fires as a system turn when the student LEAVES this phase
    content: |
      Miserable but alert. HR 90 [75-110], BP 105/60, RR 22 [17-30], SpO2 95% RA, Temp 38.5°C.
      Cardiac: pan-systolic murmur loudest at apex, radiating to axilla.
      Resp: clear. ENT: NAD. MSK: tender, warm, swollen ankles and knees bilaterally.
      No lymphadenopathy. Rash: pink circular macules on trunk, upper arms, legs.
    image: "images/arf-rash.jpeg"       # optional, single image
    images:                             # optional, multiple images (CR6) — e.g. a CT + CXR pair
      - path: "images/ct-abdomen.jpeg"
        label: "CT Abdomen with contrast"
```
<!-- CR6-CASE | see DECISION_LEDGER CR6 | 2026-07-08 -->
**Firing model (CR6/CR7, generalizes the original Hx-only reveal — BD-42):** a card fires once,
as a `system` transcript turn, either immediately when the attempt starts (`at_start: true`) or
when the student leaves the phase named in `after_phase`. `reveal` is kept as a free-text,
human-readable label (documentation only — not read by the engine) since source sheets phrase
triggers inconsistently ("after_history", "when_explaining_results", "during_examination"…); the
actual firing point is always `at_start` or a specific `after_phase`. The engine only fires at
phase **boundaries** — a station whose source sheet describes several reveals *within* one phase
(e.g. primary-survey findings, then secondary-survey findings, both nominally "during Ex") collapses
them to firing together at that phase's boundary; finer-grained intra-phase reveal is a future
engine improvement, not yet built.

**Missing images (BD-41):** if a source image can't be sourced/licensed, drop the `image`/`images`
reference and describe the finding in `content` instead — the runner renders a clear
"image not yet available" fallback for any reference that 404s, so a case is never blocked on
having every image ready.

---

## 5. `rubric` — the DESIGN-1 structure (exact UWA, as data)
<!-- CR7-CASE | see DECISION_LEDGER CR7 | 2026-07-11 -->

Section codes/weights are taken **verbatim from the mark sheet** — they vary per case.

**Two separate scales (CR7 — confirmed against the physical sheet):** every case declares
`checklist_scale` (3-point, per-criterion — "did they do this, at all") and `section_scale`
(6-point, for `section_overall`/`empathy`/`op_ps` — "how well did they do this whole
section/dimension"). These are never interchangeable — mixing them was the pre-CR7 defect. A case
also declares `has_op_ps: boolean`: `false` for classic UWA sheets, `true` for the newer
FOSCE-template sheets (which add an Overall Process/Performance component and mark Global Score
standard-setting-only, `global.contributes_marks: false`).

```yaml
rubric:
  checklist_scale: [Not_done, Partially_done, Done]
  section_scale: [Not_Attempted, Poor, Below_Expectation, Meets_Expectation, Above_Expectation, Excellent]
  has_op_ps: false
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
    rated_by: examiner_inferred         # MVP: inferred from transcript, labelled as such; `null` for no-patient stations
  global:
    code: GS
    weight: 0.30
    scale: "0-6"
    half_marks: false
    contributes_marks: true             # classic sheets: GS adds to the total. FOSCE: false (standard-setting only)
  gates:                                # optional must-pass / critical-error gates (FR-RUB-05)
    - id: G1
      description: "ARF/rheumatic fever never considered as a differential"
      trigger: "The clinical-reasoning answer omits acute rheumatic fever entirely."
```

**FOSCE-template stations** (`has_op_ps: true`) add one more block, scored on `section_scale`
directly (no criteria of its own — it's a whole-station holistic judgement):
```yaml
  op_ps:
    code: OP_PS
    label: "Overall Process/Performance Score"
    weight: 0.25
    anchors:
      poor: "Significant errors or omissions; not safe to progress."
      below: "Inconsistent skill; negative features predominate; not safe to progress."
      meets: "Variable but positive features predominate; safe to progress."
      above: "Good performance, no major deficits; safe to progress."
      excellent: "Exemplary, no errors or deficits; very safe to progress."
```
A criterion may also carry `sub_items` (a nested checklist item, e.g. `"1.2.1"` under `"1.2"`,
scored the same way as a top-level criterion), `above_expectation: true` (achieving it pushes the
section toward Above_Expectation), or `critical: true` (missing it is a fail-the-station error,
same spirit as a gate) — all optional, present only when the source FOSCE sheet states them.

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
  flagship reference** — the one complete case built and validated end-to-end first.
  <!-- CR3-CASE | see DECISION_LEDGER CR3 | 2026-07-01 -->
  <!-- CR6-CASE | see DECISION_LEDGER CR6 | 2026-07-08 -->
  Per **CR6**, 10 follow-on UWA cases (8 classic-sheet + 2 FOSCE-template) have since been authored
  to this same format once the E2E loop was proven — **11 cases total** in the seeded MVP.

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
- **AQ3 — `provenance`: structured object, not a flat enum. ✔ DECIDED (CR6).**
  <!-- CR6-CASE | see DECISION_LEDGER CR6 | 2026-07-08 -->
  ```yaml
  provenance:
    type: authentic-uwa                 # or ai-generated
    source: "UWA OSCE mark sheet (Aboriginal Health)"
    authenticity_notes: "Rubric transcribed verbatim; ..."
    reviewed_by: ""                     # empty until a clinician has signed off — see BD-40
  ```
  Carries the authoring audit trail (which real sheet a case came from, transcription caveats,
  and clinician sign-off status) rather than just a type flag. The loader warns (not fails) when
  `reviewed_by` is empty — every case ships pending review is a known, tracked gap, not a silent one.
