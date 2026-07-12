# forGenMed — Flagship E2E Implementation Plan (CR1 + CR2)

**Status:** ✅ DELIVERED — all 6 steps built, verified and squash-merged to `main`
(`da4f9ff`, PR #11, 2026-07-05). Kept as the build record; CR1-BUILD closes at the pre-alpha
live acceptance walk. <!-- CR4-PLAN | see DECISION_LEDGER CR4 | 2026-07-05 -->
**Correction (2026-07-11):** this plan's "7-pt"/"PD=1…E=7" scale references (§0, §2.1) describe
the pre-CR7 model, since confirmed WRONG against the physical mark sheet — the real UWA rubric
uses two separate scales (a checklist per criterion, a section-quality scale for section_overall).
This is a scoring-correctness fix, not a re-litigation of this plan's delivered engine/UI work —
see `CR7_LEDGER_ENTRY.md` / DECISION_LEDGER CR7 for the full correction. The historical narrative
below is otherwise left as delivered, not rewritten.
<!-- CR7-PLANNOTE | see DECISION_LEDGER CR7 | 2026-07-11 -->
**Supersedes:** `docs/V1_IMPLEMENTATION_PLAN.md`
(the Hx-only build) · **Authoritative inputs:** DECISION_LEDGER (see ledger for live CR status), DESIGN §2/§4/§5,
CASE_FORMAT, REQUIREMENTS §5, TEST_SPEC (AT-EXAM, AT-STATION-E2E, NT-BYOKEY).
**Grounding:** a file-by-file scan of the *actual* repo (not the old plan's intent). Key `file:line`
references are inline.

---

## 0. The gate this plan must satisfy

REQUIREMENTS §5 + TEST_SPEC §5 (post-CR1): a UWA final-year logs in (allowlist) → takes the
**Aboriginal Health flagship end-to-end across ALL its declared phases** `[Hx, CR, Mx]` (history with
the Haiku patient → examination-findings reveal → clinical-reasoning Q&A → management/counselling
Q&A) → receives a **Sonnet examiner** score against the **exact full UWA rubric as data**:
per-section marks (7-pt) + independent section overalls + **Empathy (inferred) + Global (0–6) +
must-pass gate outcomes** → sees coaching + the **model-answer** view → rates fair/unfair — all
persisted server-side, on a public URL, within cost targets (NFR-COST-03), managed key by default
with a **BYO-key seam** present (CR2 / NT-BYOKEY).

---

## 1. Headline: this is an EXTENSION, not a rebuild

The v1.0 build was deliberately architected so later phases "slot in." The scan confirms the
**data model, case content, examiner contract, scoring math, and mock are already multi-phase /
multi-section**. History-only behaviour comes from **one throttle + two missing interactions**:

| Layer | State for all-phases E2E |
|---|---|
| Case YAML (`uwa-abhealth-arf/case.yaml`) | **Ready** — `station_phases: [Hx,CR,Mx]`, examiner `questions` (Q1=CR, Q2=Mx) with `model` answers, `progression_cards.examination_findings` (`reveal: after_history`), 3-section rubric (Hx .60/CR .10/Mx .30) + ES .10 + GS 0–6. **No `gates` block.** |
| Zod schema (`_schema.ts`) | **Ready & generic**; but hosts the throttle `EXECUTABLE_PHASES = ["Hx"]` (`:15`) |
| DB + seed | **Ready** — `attempts.current_phase`, `transcript_turns.phase`, `scores.sections[]` all exist; seed loads everything |
| Examiner (`examiner.ts` / `examiner-system.ts` / `examiner-tool-schema.ts`) | **Ready & section-agnostic** — tool schema is already `sections[] + empathy + global + citations`; self-filters to `ranPhases`. Missing: **gates output**, and it doesn't feed `examiner.questions` (the CR/Mx marking key) into the prompt |
| Scoring (`scoring.ts`) | **Ready** — `weightedTotal` sums N sections + ES + GS with D-3 normalisation. Missing: **gate / must-pass logic** |
| Mock (`mock.ts`) | **Ready (scoring)** — `mockExaminerScore` emits whatever sections ran. Missing: gate verdicts; mock patient models Hx only |
| Phase machine (`phase.ts`) | **Partly built** — `nextPhase()` exists but **has zero callers**; no state advances |
| Server actions | **Missing** — only `start`/`finish`/`submit-feedback`; **no `advance-attempt`**; `current_phase` is set once and never updated |
| Runner UI (`station-runner.tsx`) | **Hx-only** — single patient chat; "I've finished my history" jumps to SCORING; no findings-reveal, no examiner-Q&A |
| Interactions | **Missing** — `progression_cards` and `examiner.questions` are seeded but **never read at runtime** |

**Conclusion:** the build is concentrated in the **engine + runner UI + the gates feature**, not in
content, storage, or the scoring core.

---

## 2. Repo audit — reuse / adapt / build

### 2.1 REUSE as-is
- Data model & migration (`drizzle/schema.ts`): `station_phases[]`, `current_phase`,
  `transcript_turns.phase` (+ `system` role), `scores.sections[]` typed array — all phase-ready.
- Examiner runtime `examiner.ts`: Sonnet, extended thinking (2048), 60s timeout, one validation-fed
  retry, mock short-circuit, `cache_control` prefix — section-agnostic already.
- Tool schema `examiner-tool-schema.ts`: `sections[]`/criteria(mark,evidence_turns,missed,comment)/
  `section_overall`/`empathy`/`global(0–6 int)`/`top_coaching` — DESIGN-2 shape intact.
- Scoring `scoring.ts`: `LABEL_TO_NUM` (PD=1…E=7), `weightedTotal` over N sections + ES + GS.
- Patient `patient.ts` + stream route: Haiku, 5-block cached prompt, injection guard, phase-stamped
  turns.
- Case loader/validator/seed (`_schema.ts`, `seed-cases.ts`): fail-loud, idempotent, image-checked.
- Auth allowlist, legal pages, cost-usage capture on turns/scores.

### 2.2 ADAPT
- `examiner-system.ts`: surface `examinerScript.questions[].model` (the CR/Mx marking key) in the
  ground-truth block (today only `ground_truth_diagnosis` is passed — CR/Mx would be scored blind,
  `examiner-system.ts:70-86`); add a **gates / must-pass** instruction to the cached prefix; include
  `rubric.gates` in the active-rubric JSON.
- `examiner-tool-schema.ts`: add a `gates[]` output field + extend `validateScoreSemantics` to
  require each declared gate id addressed once.
- `scoring.ts`: add gate evaluation (examiner verdict + the "≤3" i.e. `LABEL_TO_NUM ≤ 3` rule) →
  must-pass outcome/flags; decide annotate-vs-cap.
- `mock.ts`: add mock gate verdicts; de-Hx-ify `top_coaching`; add mock CR/Mx probe answers so the
  keyless full-loop still walks all phases (INFR-MOCK).
- `station-runner.tsx`: from a single chat → a **phase-aware shell** (chat for Hx, findings card,
  examiner-Q&A for CR/Mx, phase-appropriate advance button).
- `patient-system.ts:30`: remove the hardcoded "— history taking"; scope the patient to Hx.
- Briefing/debrief copy: drop "(soon)" (`cases/[id]/page.tsx:29-33,77-80`) and "not assessed in this
  version" (`attempts/[id]/page.tsx:36-52`); scorecard renders **examiner** gate outcomes, not just
  static `rubric.gates` presence.

### 2.3 BUILD (new)
- `content/cases/_schema.ts`: widen `EXECUTABLE_PHASES` to `["Hx","Ex","Ix","CR","Mx"]`; add optional
  `phase` to each `examiner.questions[]` entry (maps a question to its phase); add `gates` to the
  flagship YAML.
- `src/server/phase.ts`: wire the already-written `nextPhase()`; add findings-release + question
  lookups keyed by phase.
- `src/actions/advance-attempt.ts` **(new)**: advance `current_phase` via `nextPhase()`; at the
  Hx→CR boundary inject `progression_cards.examination_findings.text` as a `system` transcript turn
  (`findings_release: after_history`).
- `src/actions/submit-answer.ts` **(new)** (or a route): capture the student's free-text answer to an
  examiner question in a CR/Mx phase; persist as a `transcript_turns` row stamped with that phase.
- Runner UI: `ExaminerQaPanel` + `FindingsCard` components; phase switch in `station-runner.tsx`.
- CR2: `src/lib/key-source.ts` **(new)** — `resolveKey(userId) → { source:'managed'|'byo', apiKey }`
  (DESIGN 5); consumed by `patient.ts` + `examiner.ts`; BYO stored server-side (see §6).

---

## 3. Decisions to confirm (proposals with defaults)

- **DP-1 · CR interaction model (resolves D-1).** DESIGN §4's table lists Hx/Ex/Ix/Mx, not `CR`. The
  flagship declares `[Hx,CR,Mx]`. **Proposal:** CR and Mx are *examiner-probe* phases: after the
  Hx chat and the findings reveal, the runner presents the authored `examiner.questions` for that
  phase (CR = "diagnosis + 2 differentials"; Mx = "how will you manage?"), the student answers in
  free text, answers are persisted and later scored by the Sonnet examiner against that phase's
  rubric section + the question's `model` key. Map questions→phase via a new optional
  `examiner.questions[].phase` (defaults to declared order across non-Hx phases).
- **DP-2 · Examiner-probe is SCRIPTED, not conversational (MVP).** The probe shows the authored
  question and captures one answer per question (no LLM follow-ups). Deterministic, cheap, testable;
  the single Sonnet call at the end still does all judging. (A conversational examiner is deferred.)
- **DP-3 · Gates.** FR-RUB-05 / TEST_SPEC AT-EXAM require must-pass gates, but the flagship YAML has
  **none**. **Proposal:** build the gates engine end-to-end **and** author a small `gates` block for
  ARF (2–3 critical errors, e.g. "ARF/rheumatic fever never considered", "unsafe management — no
  benzathine penicillin / no prophylaxis"), **AI-drafted + clinician-approved** (AQ2 pattern). ⚠️
  Gate *content* is clinical and should get sign-off before real students — flagged as a parallel
  content track; the *engine* is built regardless.
- **DP-4 · Scoring stays single-call & sync.** One Sonnet examiner call over the **full** multi-phase
  transcript at the end (not per-phase). Keeps cost ~one Sonnet call; we then **re-measure per-attempt
  cost (NFR-COST-03)** on a full run and confirm it's within envelope.
- **DP-5 · CR2 scope (BYO key seam).** Build the `managed|byo` seam + **managed default working**;
  BYO entry stored server-side (encrypted at rest), never client/logs (NT-BYOKEY, NFR-SEC-05). **A
  minimal BYO settings UI is included**; if you'd rather ship the seam + managed-only now and defer
  the BYO entry screen, say so.
- **DP-6 · Migration is additive.** Adding `scores.gates` (+ maybe `scores.must_pass`) is a
  forward-only additive migration; no destructive reset (schema already exists).

---

## 4. Target module layout (new / changed)

```
content/cases/_schema.ts                         # widen EXECUTABLE_PHASES; questions[].phase; gates
content/cases/uwa-abhealth-arf/case.yaml         # add questions[].phase; add gates block (DP-3)
drizzle/schema.ts + migrations/0001_*            # additive: scores.gates (+ must_pass)
src/server/phase.ts                              # wire nextPhase; questionsForPhase; findingsForBoundary
src/actions/advance-attempt.ts                   # NEW — advance current_phase; inject findings system turn
src/actions/submit-answer.ts                     # NEW — persist CR/Mx examiner-question answers
src/ai/prompts/examiner-system.ts                # gates instruction; surface questions[].model; gates in rubric json
src/ai/prompts/examiner-tool-schema.ts           # gates[] output field + semantic validation
src/lib/scoring.ts                               # gate/must-pass evaluation; keep weightedTotal
src/ai/mock.ts                                   # mock gate verdicts; CR/Mx probe answers; de-Hx coaching
src/ai/prompts/patient-system.ts                 # phase-aware (patient = Hx only)
src/lib/key-source.ts                            # NEW — resolveKey(managed|byo) (CR2 / DESIGN 5)
src/ai/patient.ts · src/ai/examiner.ts           # consume resolveKey
src/app/(app)/stations/[caseId]/run/...          # phase-aware runner: FindingsCard + ExaminerQaPanel
src/app/(app)/attempts/[id]/page.tsx             # render examiner gate outcomes; drop "not assessed" copy
src/app/(app)/settings/byo-key/…                 # NEW (DP-5) — optional BYO key entry (server action)
scripts/test-scoring.ts                          # extend to [Hx,CR,Mx] weighting + gates
scripts/acceptance-gate.mjs                      # walk Hx→findings→CR→Mx; assert all sections + gates
tests/ (unit + integration — see §7)             # NEW test suite
```

---

## 5. Build order (each step lands green: `pnpm typecheck && pnpm build` + mock e2e)

1. **Un-gate + phase walk** — widen `EXECUTABLE_PHASES`; `advance-attempt.ts` walks `nextPhase()` and
   updates `current_phase`; findings injected as a `system` turn at Hx→CR. Exit: an attempt walks
   Hx→CR→Mx server-side (transcript rows carry all three phases).
2. **CR/Mx interaction** — `questions[].phase`; `submit-answer.ts`; `ExaminerQaPanel` + `FindingsCard`;
   phase-aware runner + advance button; patient scoped to Hx. Exit: mock-mode full walk produces a
   multi-phase transcript.
3. **All-phase scoring** — surface `questions[].model` to the examiner; scoring already sums CR/Mx.
   Exit: scored ARF attempt returns Hx+CR+Mx sections + ES + GS with citations (mock + one live).
4. **Gates** — schema field + prompt instruction + `scoring.ts` evaluation + mock verdicts +
   `scores.gates` persistence + scorecard rendering; author ARF gates (DP-3). Exit: poor transcript
   trips a gate (AT-EXAM negative); good transcript passes.
5. **CR2 key seam** — `key-source.ts`; patient/examiner consume it; managed default; optional BYO
   entry (DP-5); no key in client/logs. Exit: NT-BYOKEY (a)+(b) pass.
6. **Copy + tests + cost** — remove Hx-only copy/comments; write unit+integration (§7); extend
   acceptance-gate to all phases; measure per-attempt cost (NFR-COST-03). Exit: full acceptance
   walkthrough green in mock, cost within envelope on a live run.

---

## 6. Implementation-level requirements (grounded, with acceptance criteria)

### New IFR (extends V1's IFR-*; only the deltas for all-phases + gates + CR2)
| ID | Requirement | Acceptance |
|---|---|---|
| IFR-PHASE-05 | `advanceAttemptAction` walks `case.station_phases` via `nextPhase()`, updating `attempts.current_phase`; disallowed once `status≠active` | Attempt transitions Hx→CR→Mx; current_phase persisted each step |
| IFR-PHASE-06 | At a boundary whose incoming case has `findings_release: after_history`, the `examination_findings.text` is written once as a `system` turn stamped with the new phase | Transcript shows exactly one system findings turn between Hx and CR |
| IFR-QA-01 | For a CR/Mx phase, the runner renders that phase's `examiner.questions` (by `questions[].phase`); each student answer persists as a `transcript_turns` row (role student) stamped that phase | Answers appear as CR/Mx turns; examiner can cite them |
| IFR-QA-02 | Patient (Haiku) is only reachable in Hx; CR/Mx use the examiner-probe panel (no patient call) | No patient-stream call fires in CR/Mx |
| IFR-EXAM-07 | Examiner scores **every** declared phase's section (`ranPhases = station_phases`) + ES + GS; `examiner.questions[].model` supplied as the CR/Mx marking key | Score JSON contains Hx+CR+Mx sections, each criterion marked with ≥1 valid citation |
| IFR-GATE-01 | `submit_score.gates[]` returns `{id,tripped,rationale}` for every `rubric.gates[].id`; semantic validation rejects missing/extra gate ids | Broken tool output (missing gate) fails validation → one retry |
| IFR-GATE-02 | `scoring.ts` derives a must-pass outcome from gate verdicts (and flags any must-pass section/criterion ≤ P per FR-RUB-05); persisted on `scores.gates`; scorecard renders tripped/passed | Poor transcript → gate tripped + shown; good → passed |
| IFR-KEY-01 | `resolveKey(userId)` returns managed by default; BYO only when the user has stored one; both AI paths consume it (CR2/DESIGN 5) | Managed-only user completes a station; BYO user's key is used |
| IFR-KEY-02 | BYO keys stored server-side (encrypted at rest), never sent to client, never logged/echoed (NFR-SEC-05) | Client bundle + logs grep clean; key never in any response |

### New INFR
| ID | Requirement | Acceptance |
|---|---|---|
| INFR-COST-03 | Full [Hx,CR,Mx] attempt cost re-measured; still ≤ ~AU$0.05 patient / ≤ ~AU$0.25 examiner (single end-of-station Sonnet call) | Cost query over 5 full live attempts within target (NFR-COST-03) |
| INFR-ATOM-02 | Advance + answer writes are single-statement inserts/updates; findings-injection idempotent (re-advance can't double-insert) | Double-advance test leaves one findings turn, one current_phase |
| INFR-MOCK-02 | Keyless mock walks the FULL multi-phase loop incl. gates | Playwright mock run: briefing→Hx→findings→CR→Mx→score(gates)→debrief→feedback |

---

## 7. Tests I will write (CLAUDE.md §4 — I own UNIT+INTEGRATION; TEST_SPEC owns ACCEPTANCE/NFR)

- **UNIT:** `scoring.ts` full [Hx,CR,Mx] weighting (0.60/0.10/0.30 + ES .10 + GS .30 → 1.0 on a
  perfect run) and the gate/"≤3" rule; `phase.ts` `nextPhase` walk incl. terminal→SCORING;
  `key-source.ts` managed-default/BYO selection; tool-schema `validateScoreSemantics` (section, gate,
  citation coverage) incl. failure paths.
- **INTEGRATION:** advance→findings-injection→answer-persist over a real attempt; examiner mock
  produces all sections + gates for `ranPhases=[Hx,CR,Mx]`; retry loop on malformed tool JSON.
- **ACCEPTANCE / NFR (map to TEST_SPEC):** AT-STATION-E2E (all phases run in order, not truncated),
  AT-EXAM (all-phase score + negative gate case), NT-BYOKEY (a managed / b BYO), NT-COST. CI wiring
  per TEST_SPEC §4: UNIT+INTEGRATION on push; +ACCEPTANCE on PR→main; +NFR on release.

---

## 8. Out of scope (this build)
Interactive **Ex request loop** and **Ix image interpretation** for *other* cases (the flagship's
findings are "given"/`after_history`, so only the reveal is needed here) · conversational LLM
examiner probes (DP-2 keeps them scripted) · additional cases (CR3 = follow-on YAML, post-E2E) ·
group role-play · multi-tenancy · dashboards/trends · Type-B generation · voice.

## 9. Migration & safety
Additive forward-only migration for `scores.gates`; no destructive reset. Gate content and any
CR/Mx probe phrasing are clinical → **clinician sign-off before real students** (CLAUDE.md §10
safety note); engine build proceeds in parallel with placeholder/authored-draft content.

## 10. Confirmed decisions (logged in DECISION_LEDGER `BD-n`)
- **BD-1 (DP-1)** — CR & Mx = scripted examiner-probe phases · **resolved**.
- **BD-2 (DP-2)** — Probes scripted, not conversational · **deferred-revisit(post-MVP)**.
- **BD-3 (DP-3)** — Gates engine + full test strategy in MVP; clinician sign-off on gate *content*
  deferred to pre-B2B · **resolved (engine); deferred-revisit (content)**.
- **BD-4 (DP-4)** — Single sync Sonnet call at end of station · **resolved**.
- **BD-5 (DP-5)** — CR2 seam + managed default; BYO entry UI NOT built · **resolved (seam)**.
- **BD-6** — Alpha runs on the user's Anthropic key; BYO entry deferred · **deferred-revisit(before
  alpha release)**.
- **BD-7 (DP-6)** — Destructive migration permitted (dummy data); build only *needs* additive
  (`scores.gates`) so no destructive reset planned · **resolved**.

Any new decision made during the build is logged as another `BD-n` in the ledger per CLAUDE.md §8.1.
Every `deferred-revisit` is a hard checkpoint at the pre-alpha-release review.

On approval I build in the §5 order, each step green, no merge to `main` without your explicit go-ahead.
