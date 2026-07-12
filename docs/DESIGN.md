# forGenMed — Design Document (Hard Parts)

**Status:** Design for implementation · Sits between REQUIREMENTS (what) and Claude Code (build)
**Scope:** The four high-risk technical designs that must be decided deliberately, not left to
an implementing agent. Everything else (components, routing, styling, tests) is Claude Code's
call, guided by this.
**Grounding:** Structures below are taken from the *actual* UWA mark sheets (Aboriginal Health,
ENT), not from the prior POC/delivery log. The prior build (`for-gen-med.vercel.app`) is a
process-test and a reference only — not a foundation to inherit.
**Last updated:** 2026-07-05

---

## Ground truth — what the real UWA rubric looks like

Verified from two real mark sheets, which differ structurally (proving weights/sections must be
DATA):

| | Aboriginal Health | ENT |
|---|---|---|
| Section 1 | Hx **60%** | Hx **40%** |
| Section 2 | — (findings given) | Ex **30%** |
| Section 3 | Mx **30%** | Mx (Section 3) |
| Empathy (ES) | (10% pattern) | ES **10%** (patient-rated) |
| Global (GS) | present | GS **30%**, "no half marks" |

**Two separate scales (CR7, confirmed against the physical sheet — not one 7-point ladder):**
a per-criterion **checklist** (`Not_done`/`Partially_done`/`Done`) and an independent
**section-overall quality** scale (`Poor`/`Below Expectation`/`Meets Expectation`/
`Above Expectation`/`Excellent`, plus `Not_Attempted` for a section never reached — also used for
Empathy and, on FOSCE-template sheets, an Overall Process/Performance mark).
<!-- CR7-DESIGN | see DECISION_LEDGER CR7 | 2026-07-11 -->

**Each criterion** (e.g. "1.2 Systems review") carries bulleted sub-points describing what a
good answer covers. **Each section** has a holistic "SECTION OVERALL" with Below/Meets/Above
narrative anchors. **Global Score** is the examiner's independent overall impression — *not* a
computed average.

---

## DESIGN 1 — Rubric schema (UWA two-scale model, as DATA)
<!-- CR7-DESIGN | see DECISION_LEDGER CR7 | 2026-07-11 -->

### Principle
UWA specifics live in data (JSONB), never in scoring logic. Adding another university later =
new data, not new code. MVP is UWA-only (no multi-tenancy), but nothing is hardwired.

### Two separate scales, not one flat ladder (CR7)
The physical UWA mark sheet uses two visually-distinguished scales, and conflating them (the
pre-CR7 model) is a scoring-correctness defect, not a cosmetic one:
```
checklist_scale = [Not_done, Partially_done, Done]                                    # per-criterion, "did they do this at all"
section_scale   = [Not_Attempted, Poor, Below_Expectation, Meets_Expectation,          # section_overall / empathy / op_ps,
                    Above_Expectation, Excellent]                                       # "how well did they do this section"
```
Stored per criterion/section as **both**: the label (shown to student) and a numeric map
(`CHECKLIST_TO_NUM`, `SECTION_SCALE_TO_NUM` — for math/analytics/future examiner-validation only).
The number is never surfaced as a false-precision score to students — UWA marks in labels, so
students see labels. A case also carries `has_op_ps: boolean` (true for the newer FOSCE-template
sheets, which add an Overall Process/Performance component and mark Global Score as
standard-setting-only via `global.contributes_marks: false`) and, when true, an `op_ps` block
shaped like a section but scored on `section_scale` directly (no criteria).

### Rubric shape (per station, as JSONB)
```jsonc
{
  "rubric_id": "uwa-abhealth-arf-v1",
  "checklist_scale": ["Not_done","Partially_done","Done"],
  "section_scale": ["Not_Attempted","Poor","Below_Expectation","Meets_Expectation","Above_Expectation","Excellent"],
  "has_op_ps": false,                                // true for FOSCE-template sheets
  "sections": [
    {
      "code": "Hx",
      "label": "History",
      "weight": 0.60,                               // VARIES per case — from the sheet
      "criteria": [
        {
          "id": "1.1",
          "label": "Targeted history of presenting complaint",
          "cues": [                                  // the bulleted sub-points from the sheet
            "Fever, rash, recent coryzal symptoms",
            "Excludes red flags: decreased alertness, breathing difficulty, pallor, poor feeding"
          ]
          // sub_items[] optional (FOSCE sheets nest a checklist item under a parent, e.g. "1.2.1")
        }
        // 1.2, 1.3, 1.4 ...
      ],
      "overall_anchors": {                           // the SECTION OVERALL narrative — maps onto section_scale
        "below": "Omits key paediatric history: immunisations, milestones, minimal systems review.",
        "meets": "Focused fever/rash history with appropriate systems review and paeds med/social hx.",
        "above": "As 'meets', plus ..."
        // poor/excellent optional — FOSCE sheets state all 5; classic sheets usually state 3
      }
    }
    // Ex (weight 0.30), Mx (weight 0.30) ... — only the sections THIS case uses
  ],
  "op_ps": null,                                     // present only when has_op_ps: true
  "empathy": { "code": "ES", "weight": 0.10, "rated_by": "patient" },  // null for no-patient stations
  "global":  { "code": "GS", "weight": 0.30, "scale": "0-6", "half_marks": false, "contributes_marks": true }
}
```

### Why this shape
- **`weight` per section** and **only-the-sections-this-case-uses** = handles both the 60/30 and
  40/30/… shapes seen in real sheets.
- **`cues`** feed the examiner prompt (what to look for) *and* the student debrief (what was
  missed).
- **`overall_anchors`** are the examiner's holistic guide — critical for DESIGN 2.
- **ES rated_by=patient, GS 0–6/no-half-marks** modelled explicitly because they behave
  differently from criteria.
- **`global.contributes_marks`** because classic sheets' GS adds to the weighted total but FOSCE
  sheets' GS (1–5) is a standard-setting judgement only and must never be summed in.

---

## DESIGN 2 — Examiner scoring contract

### Principle
The examiner is the moat. It renders **three independent levels** (not derived by averaging):
per-criterion marks, per-section holistic marks, and a global impression. Divergence between the
holistic global and the criteria-average is signal, not error.

### Model & mechanics
- **Model:** Sonnet (quality where it matters). Patient sim is Haiku.
- **Forced tool-use:** examiner MUST call `submit_score` with the schema below — no free-form
  scoring. Extended thinking enabled for reasoning before the call.
  <!-- CR4-DESIGN | see DECISION_LEDGER CR4 | 2026-07-05 -->
  *Implementation note: the Anthropic API forbids forced `tool_choice` when extended thinking is
  on, so the contract is enforced as `tool_choice: auto` + a validate-and-retry loop (Zod schema
  + semantic validation, one error-fed retry; a missing tool call is rejected the same way). The
  contract holds — the enforcement point is validation, not the API flag.*
- **Inputs:** full transcript (turn-numbered), the station's rubric JSON, the case ground-truth.
- **Reproducibility:** raw tool response persisted verbatim.
- **Citations:** every criterion judgement references transcript turn number(s).

### `submit_score` tool schema (shape)
<!-- CR7-DESIGN | see DECISION_LEDGER CR7 | 2026-07-11 -->
Per-criterion `mark` draws from `checklist_scale`; `section_overall`/`empathy`/`op_ps` `mark` draws
from `section_scale` — these are **different enums**, never interchangeable. Mixing them (one
7-point ladder driving both) was the pre-CR7 defect.
```jsonc
{
  "sections": [
    {
      "code": "Hx",
      "criteria": [
        {
          "id": "1.1",
          "mark": "Partially_done",          // checklist_scale — did they do this, at all
          "evidence_turns": [3,5,9],        // where in the transcript
          "missed": ["Did not exclude red-flag features of an unwell child"],
          "comment": "Covered fever and rash onset well; omitted safety-net symptoms."
        }
      ],
      "section_overall": {                  // INDEPENDENT holistic, not an average — section_scale
        "mark": "Meets_Expectation",
        "rationale": "Focused history; systems review slightly thin."
      }
    }
  ],
  "empathy": { "mark": "Above_Expectation", "rationale": "Warm, used mother's name, checked understanding." },  // section_scale; omitted entirely for no-patient stations
  "op_ps": { "mark": "Meets_Expectation", "rationale": "Safe, organised approach throughout." },  // section_scale; present only when rubric.has_op_ps
  "global": {                               // this station's own scale (e.g. 0–6 or 1–5), no half marks, independent impression
    "score": 4,
    "rationale": "Safe, systematic, patient-centred; missed some ARF-specific systems review."
  },
  "gates": [                                // one verdict per rubric.gates[] (omit if none declared)
    { "id": "G1", "tripped": false, "rationale": "ARF named explicitly at T8." }
  ],
  "top_coaching": [                          // 2–3 highest-value improvements
    "Always screen red-flag features early in a febrile child.",
    "Link the recent sore throat to possible ARF explicitly."
  ]
}
```

### Prompt structure (cache-friendly)
Stable prefix (cached): examiner role, **both scales' meanings and when to use which** (CR7),
how to mark holistically vs per-criterion, citation rules, output contract. Variable suffix: this
rubric JSON + this transcript. → keeps Sonnet cost down via prompt caching.

### Scoring math (done in code, NOT by the model)
- Section % = map(marks)→numbers via `SECTION_SCALE_TO_NUM`, but the *displayed* section result
  is the examiner's holistic `section_overall`, with the checklist criteria shown beneath.
- Weighted total = Σ(section holistic → number × weight) + ES + op_ps (if declared) + GS (only if
  `global.contributes_marks`) contributions, per the rubric weights. **Used for analytics/trend;
  students see labels + global, not a single %.**

---

## DESIGN 3 — Data model

### Principle
Capture everything the alpha needs to (a) show a scorecard, (b) learn what to build, (c) later
prove examiner quality. Server-side (Neon Postgres, Drizzle).

### Tables (essentials)
```
users            id, email, role(student|admin), created_at
                 (MVP: allowlist by email)

cases            id, slug, title, specialty, body_system, difficulty, year,
                 candidate_instructions, patient_script(JSONB, nullable),
                 examiner_script(JSONB), progression_cards(JSONB),
                 rubric(JSONB)  ← the DESIGN-1 shape
                 station_phases(text[])  ← e.g. ['Hx','Mx'] or ['Hx','Ex','Mx']
                 provenance(JSONB)  ← {type, source, authenticity_notes, reviewed_by} (CR6)

attempts         id, user_id, case_id, status(active|scored|abandoned),
                 current_phase, started_at, ended_at

transcript_turns id, attempt_id, phase, turn_no, role(student|patient|system),
                 content, created_at

scores           id, attempt_id,
                 raw_examiner_response(JSONB),   ← verbatim, reproducibility
                 sections(JSONB),                ← DESIGN-2 structured output
                 empathy(JSONB), global(JSONB),
                 gates(JSONB), must_pass_failed, ← examiner gate verdicts (FR-RUB-05)
                 weighted_total_num(numeric),    ← analytics only
                 model, created_at

score_feedback   id, score_id, user_id, rating(fair|unfair),
                 comment, created_at            ← the examiner-trust pulse
```

### Notes
<!-- CR6-DESIGN | see DECISION_LEDGER CR6 | 2026-07-08 -->
- `station_phases` on the case drives DESIGN 4 — a case declares which phases it has (Aboriginal
  Health = Hx+Mx; ENT = Hx+Ex+Mx).
- `rubric` is per-case JSONB → the "as data" decision, concretely.
- `body_system`/`year`/`provenance` (CR6) are authoring/display metadata, not scoring inputs —
  they drive the case browser's filters/badges and the authorship audit trail.
- `patient_script` is nullable (CR6): a small number of stations (examiner-roleplay-as-registrar)
  have no simulated patient at all — those score no Empathy either.
- No `tenant_id` yet (MVP UWA-only) — but nothing blocks adding it later.

---

## DESIGN 4 — Phase state machine

### Principle
<!-- CR1-DESIGN | see DECISION_LEDGER CR1 | 2026-07-01 -->
A station is an ordered walk through the phases *that case declares*. Per **CR1**, the MVP runs
**all** of the flagship station's declared phases end-to-end (not Hx-only): the machine walks
every phase in `case.station_phases` in order. A case with `['Hx','Mx']` simply skips `Ex`; a
case with `['Hx','Ex','Ix','Mx']` runs all four.

### States
```
BRIEFING → (start) → PHASE[i] → (advance) → PHASE[i+1] → ... → SCORING → DEBRIEF
```
- `PHASE[i]` is one of Hx / Ex / Ix / Mx, taken in order from `case.station_phases`.
- **MVP (CR1):** the machine runs **every declared phase** of the flagship station in order, then
  → SCORING over the full multi-phase transcript. Each phase has its own interaction + its own
  rubric section scored. *(Supersedes the earlier "v1.0 = Hx-only" staging.)*

### Per-phase interaction models (design intent)
| Phase | Student does | System does | Scored on |
|---|---|---|---|
| Hx | Converses with AI patient | Haiku patient replies in-character | Hx section |
| Ex | States exams to request | Reveals findings from `progression_cards` | Ex section |
| Ix | Interprets investigation | Presents image/result at the right moment | Ix section |
| CR | Answers scripted examiner probe(s) in free text | Presents the phase's `examiner.questions` (BD-1) | CR section |
| Mx | Discusses management/counselling | Examiner-style probes (from examiner_script) | Mx + ES + GS |

<!-- CR4-DESIGN | see DECISION_LEDGER CR4 | 2026-07-05 -->
*Probe-style phases (CR, and Mx as implemented) are **scripted** per BD-1: the case authors the
question(s) + `model` marking key; answers are persisted as phase-stamped turns and judged by the
single end-of-station examiner call. This resolves D-1 — the machine keys off the case's actual
`station_phases` codes matched to rubric-section codes, not a fixed enum.*

### Transition rules
- Timer runs across the whole station (per the case time limit), not per phase.
- Advancing is student-initiated ("I've finished my history") or timer-forced.
- SCORING runs once, over the full transcript, scoring every section whose phase was active.
  (MVP flagship → all declared phases present → every section scored + Empathy + Global.)
- Non-destructive timer expiry (auto-advance/score, never lose the transcript).

---

## DESIGN 5 — AI key source (managed | BYO)
<!-- CR2-DESIGN | see DECISION_LEDGER CR2 | 2026-07-01 -->

### Principle
Per **CR2**, both AI call paths (Haiku patient, Sonnet examiner) resolve their Anthropic key
through a single **key-source abstraction** — `managed | byo`. **Managed** (a server-side platform
key) is the default and the only path a student needs; **BYO** (a user-supplied key) is an opt-in
escape valve for scale and power users. The seam is built now so BYO is a config switch later, not
a retrofit.

### Contract
- `resolveKey(user) → { source: 'managed' | 'byo', apiKey }`, consulted at call time by the
  patient and examiner clients (the mock seam short-circuits both when `MOCK_AI`).
- **Managed is the default** whenever the user has no stored key or the deployment forces managed.
- **BYO keys are handled server-side only** — supplied over an authenticated action, stored
  server-side (encrypted at rest), **never sent to the client, never logged, never echoed in any
  response** (mirrors NFR-SEC-05).
- Model routing (Haiku/Sonnet) and prompt caching are unchanged by key source — only the
  credential differs.

### Why an abstraction now
BYO is cheap to keep as a seam and expensive to retrofit through two call paths and the data model
later. Access-first ⇒ managed default; BYO never forced on students.

---

## Implementation notes (NOT strategy — delivery detail)

### Environment promotion (relocated here from strategy docs)
`Local (mock AI, keyless) → Vercel preview (per-branch) → Production (main)`. Test features
locally in mock mode, open a PR (preview URL), merge to main after review → prod. Standard
practice; recorded here, not in OVERVIEW/ROADMAP.

### What to reuse vs. rebuild from the POC
- **Reuse if sound:** streaming patient endpoint, Clerk wiring, Drizzle setup, mock-mode seams,
  deploy scripts.
- **Re-examine / likely rebuild:** the rubric modelling (POC almost certainly did not model the
  real UWA checklist/section-scale/weighted/holistic structure — CR7), the examiner tool schema
  (must match DESIGN 2), the data model (must match DESIGN 3).
- **Correct:** the POC's pan-Australian positioning ("USyd, Monash…") → UWA-first.

### Deferred (do not build now)
Worked-examples/model-answer library (a *reading* feature — complements AI practice, not core) ·
group role-play · multi-tenancy · payments · progress dashboards. See OVERVIEW §7.

---

## Open design questions (flag before/if they arise)
- **DQ1** — Is the Empathy Score examiner-inferred (from transcript tone) in MVP, since there's
  no real patient to rate? **✔ resolved** — examiner-inferred, labelled as such end-to-end
  (schema flag → scorecard copy). Implemented.
- **DQ2** — Sync vs async examiner scoring (batch = 50% cheaper but ~30–60s wait).
  **✔ resolved (BD-4)** — one sync end-of-station call; revisit if NFR-COST-03 fails.
  Serverless duration strategy in BD-30.
- **DQ3** — Global Score is 0–6 (classic sheets) but examples also show a per-criterion scale;
  keep GS as its own field with an explicit `scale` string (already in DESIGN 1) — CR7 later
  confirmed the per-criterion scale is a separate 3-point checklist, not GS's own scale, and that
  FOSCE sheets use a different GS range (1–5, non-contributing). ✔ resolved.
