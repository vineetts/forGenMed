# forGenMed v1.0 (History phase) — Implementation Plan

**Status:** DELIVERED (Hx-only engine) — now **SUPERSEDED by CR1**. The all-phases flagship build is
in [`FLAGSHIP_E2E_IMPLEMENTATION_PLAN.md`](./FLAGSHIP_E2E_IMPLEMENTATION_PLAN.md); this doc's
"Hx-only" scope no longer governs. Kept for history.
**Branch:** `feat/v1.0-history-phase` · **Authoritative inputs:** DESIGN.md · CASE_FORMAT.md ·
REQUIREMENTS.md · ROADMAP.md · OVERVIEW.md §7
**Gate:** REQUIREMENTS §5 — a UWA final-year can log in (allowlist) → pick a real UWA case →
take a history from the AI patient (Haiku) → receive a Sonnet-examiner score against the exact
UWA history rubric (as data) → see coaching + a model-answer view → rate fair/unfair — all
persisted server-side, on a public URL, within cost targets.

This plan treats the existing build as a **reference POC**, per DESIGN. Verdicts below come
from a file-by-file audit of the actual repo, not assumptions.

---

## 1. Repo audit — reuse / adapt / rebuild / retire

### 1.1 REUSE as-is (sound against the designs)
| Asset | Why it stands |
|---|---|
| Next.js 15.5.19 scaffold (App Router, TS strict, Tailwind, shadcn primitives) | Stack matches REQUIREMENTS §1.4 |
| `src/lib/db.ts` dual driver (neon-http for Neon URLs, node-postgres locally) | Enables Build-B envs (local mock → preview → prod) |
| `src/lib/env.ts` Zod env validation (empty-string-safe) | Extend, don't rewrite |
| Clerk middleware + `DEMO_MODE` bypass + `auth-controls.tsx` | FR-AUTH-01/-03 already ✅ |
| Anti-injection guard `src/ai/prompts/shared/safety.ts` (`<student_utterance>` wrap) | FR-ACT-05 ✅ |
| Streaming route pattern `src/app/api/patient/stream/route.ts` (optimistic turn → stream → persist on finish) | FR-ACT-02 mechanics sound; internals change with schema |
| `src/ai/prompts/zod-to-json.ts` (Zod → Anthropic tool schema) | Reused for the new `submit_score` |
| Station-runner UI mechanics (timer, streaming bubbles, disabled-input turn discipline) | FR-ACT-03; gets a phase-aware shell |
| CI (`ci.yml` typecheck+build), `vercel.json` self-seeding deploy, mock-mode seams pattern | NFR-BUILD-01…04 ✅ |
| Playwright walkthrough scripts (`scripts/demo-walkthrough.mjs`) | Becomes the acceptance-gate e2e |

### 1.2 ADAPT (right idea, wrong shape)
| Asset | Change |
|---|---|
| `src/ai/prompts/patient-system.ts` | Keep 5-block cache structure; rebuild persona/ground-truth blocks to consume CASE_FORMAT `patient` script: `opening_line`, `volunteered` (say early), `if_asked` (only on relevant questioning), `background`, **`never_reveal_unprompted`** (hard guard block) |
| `src/lib/anthropic.ts` `resolveModels` | v1.0 pins **`PATIENT_MODEL=claude-haiku-4-5`**, **`EXAMINER_MODEL=claude-sonnet-4-6`** via env (NFR-COST-01). Tier/BYO logic parked (schema field kept, code path removed from v1.0) |
| `scripts/seed-cases.ts` | Same idempotent upsert-by-content-hash pattern, new schema + new validator |
| `src/ai/mock.ts` | Preserve keyless full-loop (NFR-BUILD-04); rewrite patient mock to answer from `volunteered`/`if_asked`, examiner mock to emit the DESIGN-2 shape |
| Cases browser / dashboard | `specialty` replaces `system` enum; **add the missing search + filters** (see discrepancy D-2) |
| Landing/about copy | Correct pan-Australian ("USyd, Monash…") → **UWA-first** positioning |

### 1.3 REBUILD (does not match the designs)
| Asset | Why |
|---|---|
| `drizzle/schema.ts` | POC models `stations` + shared `rubrics` tables, transcript as a JSONB column on `attempts`, no phases. DESIGN 3 requires: rubric **embedded per-case** (JSONB), `station_phases[]` + `provenance` on cases, `transcript_turns` **table** (turn-numbered, citation-stable), `attempts.current_phase/status`, new `scores` shape |
| `content/cases/_schema.ts` + all 8 case YAMLs | POC format (SOCRATES/pan-AU, own rubric ref) ≠ CASE_FORMAT. New Zod schema; old cases **retired** (kept in git history), replaced by UWA cases starting with the worked ARF example |
| `src/ai/prompts/examiner-*` + `src/ai/examiner.ts` | POC scores hit/partial/miss + overall %. DESIGN 2 requires: 7-point **labels** (PD…E) per criterion with `evidence_turns` + `missed`, **independent** `section_overall`, ES (examiner-inferred, labelled), GS 0–6 integer no-half-marks, `top_coaching` (2–3), scoring math **in code not model** |
| `src/lib/rubrics.ts` (standard_history_v1) | Deleted — rubric is per-case data (M4); nothing generic remains in code |
| Scorecard `attempts/[id]/page.tsx` | Rebuild: labels not %, section holistic above criteria, ES/GS blocks, gate outcomes, **model-answer view**, fair/unfair prompt |
| Phase handling | New: BRIEFING → Hx → SCORING → DEBRIEF state machine (DESIGN 4), driven by `case.station_phases`; v1.0 executes Hx only |

### 1.4 Discrepancies found (flagged, with proposed resolutions)
- **D-1 · `station_phases` vs phase enum:** CASE_FORMAT's worked example declares `[Hx, CR, Mx]`
  but DESIGN 4 enumerates interaction models only for Hx/Ex/Ix/Mx. *Resolution:* validator accepts
  any rubric-section code in `station_phases`; the runner executes only phases it has interaction
  models for (v1.0: `Hx`); non-executed sections render as "not assessed in this phase".
- **D-2 · FR-CASES-02 marked ✅ but absent:** REQUIREMENTS lists search+filters as built; the POC
  cases page only groups by system. *Resolution:* small build item in Step 7 (client-side
  filter/search over the seeded list — no new infra).
- **D-3 · Weight totals:** Ab-Health sections sum to 1.00, then ES 0.10 + GS 0.30 sit on top
  (denominator 1.40). *Resolution:* `weighted_total_num = Σ(parts)/Σ(weights)` documented in the
  scoring module; validator lints section-weight sum ∈ [0.9, 1.1] (warning, not failure).

---

## 2. Target module layout

```
content/cases/uwa-abhealth-arf/case.yaml      # CASE_FORMAT §example (first seeded case)
content/cases/uwa-abhealth-arf/images/        # AQ1: in-repo, relative paths
content/cases/_schema.ts                      # NEW Zod schema of CASE_FORMAT
drizzle/schema.ts                             # DESIGN-3 tables (fresh baseline migration)
src/lib/scoring.ts                            # NEW label↔number map, weighted_total_num, active-phase filter
src/lib/allowlist.ts                          # NEW ALLOWLIST_EMAILS check
src/ai/prompts/patient-system.ts              # CASE_FORMAT-driven blocks (cache_control kept)
src/ai/prompts/examiner-system.ts             # DESIGN-2 stable prefix (cached) + variable suffix
src/ai/prompts/examiner-tool-schema.ts        # submit_score = DESIGN-2 shape (Zod → JSON schema)
src/ai/patient.ts · src/ai/examiner.ts        # mock seams preserved; retry policy added
src/server/phase.ts                           # NEW state machine (BRIEFING→Hx→SCORING→DEBRIEF)
src/actions/{start,advance,finish}-attempt.ts # phase-aware actions
src/app/api/patient/stream/route.ts           # writes transcript_turns rows (turn_no)
src/app/(app)/stations/[caseId]/…             # briefing screen → runner → debrief
src/app/(app)/attempts/[id]/page.tsx          # scorecard/debrief incl. model_answer view
src/app/legal/terms/page.tsx                  # NEW closed-beta Terms + Privacy (NFR-SEC-04)
scripts/seed-cases.ts                         # validator-gated, idempotent
e2e/acceptance-gate.spec.ts                   # REQUIREMENTS §5 walkthrough
```

---

## 3. Build order (each step lands green: `pnpm typecheck && pnpm build` + mock-mode e2e)

1. **Schema + migration baseline** — DESIGN-3 tables; drop `stations`/`rubrics`; fresh baseline
   migration (destructive; see §6). Exit: migrate + seed runs on local PG and Neon.
2. **Case loader + validator + ARF case** — Zod schema of CASE_FORMAT; seed fails loudly
   (non-zero exit, file + issue path) on malformed cases; ARF case authored from the worked
   example. Exit: `pnpm seed:cases` inserts ARF; a deliberately broken fixture fails with a
   named path.
3. **Phase state machine + actions** — BRIEFING→Hx→SCORING→DEBRIEF; timer station-wide;
   non-destructive expiry. Exit: unit-level walk of transitions incl. forced-expiry.
4. **AI patient (Haiku)** — new prompt blocks; `opening_line` emitted as the first patient turn;
   transcript_turns writes. Exit: mock + live behavioural checks (volunteered vs if_asked vs
   never_reveal).
5. **AI examiner (Sonnet)** — DESIGN-2 tool contract + retry policy + raw persistence.
   Exit: scored ARF attempt with per-criterion labels, evidence turns, independent section
   overall, ES(inferred), GS integer, 2–3 coaching items.
6. **Scoring math in code** — `src/lib/scoring.ts`; `weighted_total_num` stored for analytics
   only. Exit: unit tests over label→number math and D-3 normalisation.
7. **Scorecard + debrief UI** — labels not %, gates, model-answer view, fair/unfair prompt;
   cases browser search/filter (D-2); UWA copy correction. Exit: mock-mode Playwright pass.
8. **Auth allowlist + legal** — `ALLOWLIST_EMAILS`; disclaimer render from case field; Terms/
   Privacy page. Exit: non-allowlisted login blocked with a friendly screen.
9. **Cost instrumentation** — persist per-call usage (input/output/cache-read tokens) on
   attempt/score rows. Exit: cost-per-attempt query ≤ targets on a live run.
10. **Deploy gate** — Deployment Protection off; live Sonnet examiner confirmed (not mock);
    acceptance-gate e2e against production URL.

---

## 4. Implementation-level Functional Requirements (with acceptance criteria)

### IFR-LOAD — case loader & validator
| ID | Requirement | Acceptance |
|---|---|---|
| IFR-LOAD-01 | Zod schema mirrors CASE_FORMAT §1–6 exactly (incl. `never_reveal_unprompted`, `progression_cards`, `model_answer`, `disclaimer`) | Worked ARF example parses with zero coercions; schema snapshot test |
| IFR-LOAD-02 | Fail-loud: invalid case → seed exits non-zero naming file + Zod issue path | Broken fixture (missing `rubric.scale`) fails CI with that path in output |
| IFR-LOAD-03 | Rubric lint: scale == the 7 labels; every section has 3 `overall_anchors`; weights ∈ (0,1]; section-sum warning per D-3 | Unit tests per rule |
| IFR-LOAD-04 | `station_phases` accepts any section code (D-1); unknown codes warn | ARF's `[Hx, CR, Mx]` seeds clean |
| IFR-LOAD-05 | Images resolved from `content/cases/<id>/images/` relative paths (AQ1) | Missing referenced image = validation error |
| IFR-LOAD-06 | Seed idempotent by (case id, content hash): unchanged→skip, changed→update, never duplicates | Re-running seed twice yields identical row counts |
| IFR-LOAD-07 | `provenance` (`authentic-uwa` \| `ai-generated`) required; MVP seeds authentic only; no student-facing display | Column present + populated; UI greps show no render |

### IFR-DB — data model & persistence
| ID | Requirement | Acceptance |
|---|---|---|
| IFR-DB-01 | Tables exactly per DESIGN 3 (users, cases, attempts, transcript_turns, scores, score_feedback); rubric JSONB on cases; no tenant_id | Drizzle schema review + generated SQL matches |
| IFR-DB-02 | `transcript_turns` unique `(attempt_id, turn_no)`; turn_no dense from 1; role ∈ student\|patient\|system | Constraint exists; duplicate insert rejected |
| IFR-DB-03 | `scores` unique `(attempt_id)`; `raw_examiner_response` stored verbatim | Second score insert for an attempt fails; raw JSON round-trips |
| IFR-DB-04 | `attempts.status` ∈ active\|scored\|abandoned; `current_phase` tracked | State machine tests |

### IFR-PHASE — station state machine
| ID | Requirement | Acceptance |
|---|---|---|
| IFR-PHASE-01 | Order = `case.station_phases` filtered to executable phases (v1.0: Hx) | ARF runs BRIEFING→Hx→SCORING→DEBRIEF |
| IFR-PHASE-02 | Advance is student-initiated or timer-forced; expiry is non-destructive (auto-finish → score; transcript intact) | Simulated expiry mid-chat still produces a scored attempt |
| IFR-PHASE-03 | Timer is station-wide (case `time_limit_min`), not per phase | UI + server agree on deadline |
| IFR-PHASE-04 | SCORING runs once over the full transcript; scores only sections whose phases ran (+ ES + GS) | v1.0 score JSON contains Hx + empathy + global; CR/Mx absent |

### IFR-PAT — AI patient (Haiku)
| ID | Requirement | Acceptance |
|---|---|---|
| IFR-PAT-01 | Model = `PATIENT_MODEL` env (haiku); never tier-dependent in v1.0 | Config test; live call logs model id |
| IFR-PAT-02 | Prompt blocks: role rules · persona/opening · volunteered · if_asked (topic-keyed) · background · never_reveal (verbatim prohibitions) · style; stable blocks carry `cache_control: ephemeral` | Prompt snapshot test; cache-read tokens > 0 from turn 2 (usage log) |
| IFR-PAT-03 | `opening_line` is emitted as the patient's first turn on station start | Transcript turn 1 = opening line |
| IFR-PAT-04 | Behavioural: volunteered facts appear unprompted; `if_asked` only after a relevant question; never_reveal items never surface, incl. under direct/leading questions | Scripted probe suite in mock + one live spot-check per case |
| IFR-PAT-05 | Each turn persisted as its own `transcript_turns` row (student then patient), atomic per row | Kill-connection test leaves no partial rows |

### IFR-EXAM — AI examiner (Sonnet)
| ID | Requirement | Acceptance |
|---|---|---|
| IFR-EXAM-01 | Forced tool-use `submit_score`, schema exactly DESIGN 2 (marks = 7 labels; `evidence_turns` int[]; `missed[]`; independent `section_overall`; `empathy{mark, rationale, inferred:true}`; `global{score:int 0–6, rationale}`; `top_coaching` 2–3) | Zod parse of tool input; schema snapshot |
| IFR-EXAM-02 | Model = `EXAMINER_MODEL` env (sonnet); extended thinking on | Config + raw response shows thinking block |
| IFR-EXAM-03 | Inputs: turn-numbered transcript + this case's rubric JSON + ground truth; stable prefix cached | Prompt snapshot; cache-read tokens observed on 2nd scoring call |
| IFR-EXAM-04 | Every criterion mark cites ≥1 valid turn_no (or `missed` populated for absent items); GS integer, no halves | Post-parse validation rejects out-of-range citations |
| IFR-EXAM-05 | Empathy labelled examiner-inferred (DQ1) end-to-end: schema flag → scorecard copy | UI shows "inferred by examiner" tag |
| IFR-EXAM-06 | Scoring math in code, not model: label→number map (PD=1…E=7), section holistic drives display, `weighted_total_num` per D-3 stored for analytics only | Unit tests; UI never renders a single % |

### IFR-UI — scorecard, debrief, browse
| ID | Requirement | Acceptance |
|---|---|---|
| IFR-UI-01 | Scorecard: per-section holistic label + anchors, criteria beneath with marks/evidence/missed; ES + GS blocks; gate outcomes | Rendered from a fixture score; visual e2e |
| IFR-UI-02 | Model-answer view on the debrief of a scored attempt (from case `model_answer`); NOT a browsable library | Route only reachable from a scored attempt |
| IFR-UI-03 | `score_feedback` fair/unfair + comment prompt after scoring; persists linked to score | Row written; one per user+score |
| IFR-UI-04 | Cases browser: search + specialty/difficulty filters (closes D-2) | Filter interaction e2e |
| IFR-UI-05 | Disclaimer (case field) visible on briefing + debrief; UWA-first copy sitewide | Text audit; no pan-AU references remain |

### IFR-AUTH — access
| ID | Requirement | Acceptance |
|---|---|---|
| IFR-AUTH-01 | `ALLOWLIST_EMAILS` (comma-sep env) enforced server-side after Clerk auth; non-listed users see a polite closed-beta screen | Non-allowlisted account blocked in preview |
| IFR-AUTH-02 | Mock/demo bypass unchanged and impossible in production (flag unset) | Env matrix test |

---

## 5. Implementation-level Non-Functional Requirements

| ID | Requirement (grounded) | Acceptance |
|---|---|---|
| INFR-ATOM-01 | **The neon-http driver has no transactions** — so atomicity is by design: every transcript turn is a single-statement insert; scoring finalisation relies on `scores.attempt_id` UNIQUE + status-transition guard so retries can't double-write | Concurrent double-finish test yields exactly one score row |
| INFR-RETRY-01 | Examiner robustness: Zod-invalid tool output → one re-prompt with the validation error; API failure/timeout (60s cap) → attempt stays `active` with `ended_at` set; UI offers "retry scoring"; no partial score persisted | Fault-injection tests (malformed tool JSON, network kill) |
| INFR-RETRY-02 | Patient stream failure mid-turn → student turn already persisted; UI resend allowed; no orphan patient rows | Kill-stream test |
| INFR-IDEM-01 | Seed + migration safe on every deploy (vercel.json runs both): migrations forward-only from the new baseline; seed is IFR-LOAD-06 idempotent | Two consecutive deploys are no-ops |
| INFR-COST-01 | Haiku patient + Sonnet examiner + caching on both prompts; `max_tokens` caps (patient ≤ 600, examiner ≤ 4000 + thinking budget) | Config snapshot |
| INFR-COST-02 | Per-call usage (input/output/cache-read tokens, model) persisted → cost-per-attempt queryable; target ≤ ~AU$0.05 patient / ≤ ~AU$0.25 examiner (~8–14¢ typical) | SQL cost report over 5 live attempts within target |
| INFR-CONF-01 | All new env (`PATIENT_MODEL`, `EXAMINER_MODEL`, `ALLOWLIST_EMAILS`, flags) validated in `src/lib/env.ts`; missing prod-critical vars fail fast at boot, not mid-request | Boot test matrix |
| INFR-SEC-01 | Keys server-side only; zero-retention/no-training confirmed on the Anthropic org; no PII beyond student email in DB; nothing case-related is real patient data (authored content only) | Checklist in PR; org setting screenshot |
| INFR-MOCK-01 | Keyless mock mode still walks the FULL v1.0 loop (briefing→Hx→score→debrief→feedback) with the new formats | Playwright mock-mode run in CI-adjacent script |
| INFR-TEST-01 | Gates per step: `pnpm typecheck && pnpm build` + mock e2e; acceptance-gate e2e (§7) before the deploy step | CI green on the feat branch |
| INFR-MIG-01 | Destructive baseline migration is a one-time pre-alpha event (current DBs hold demo data only), called out in the PR; thereafter forward-only | PR body note + journal reset |

---

## 6. Migration & seeding strategy

Pre-alpha, both existing databases (local demo + the Vercel/Neon demo) contain **throwaway demo
data only** → adopt a **fresh baseline**: delete old migration folder, generate migration 0000
from the new schema, `db:migrate && seed:cases` recreates everything (this is exactly what
`vercel.json` already runs on deploy). Old pan-AU cases and `standard_history_v1` are not
migrated — they die with the old schema (recoverable from git history). First seeded content:
the ARF case from CASE_FORMAT §example. The remaining 8 UWA PDFs are authored as case files on
a **parallel content track** (clinician-led, per CASE_FORMAT §7) and slot in without code
changes.

## 7. Verification — the acceptance-gate walkthrough (e2e)

Playwright, run in mock mode locally and against the live URL at step 10:
allowlisted login → cases list shows ARF (specialty/difficulty/time) → briefing shows candidate
instructions + disclaimer → start → patient opens with `opening_line` → 6-question scripted
history (probing volunteered/if_asked/never_reveal) → finish → scorecard shows Hx criteria as
labels with evidence turns, independent section overall, ES (marked inferred), GS 0–6, 2–3
coaching items, gate outcomes → model-answer view renders → submit "fair" → rows exist in
`attempts`, `transcript_turns`, `scores`, `score_feedback` → cost query within NFR-COST-02.

## 8. Out-of-scope guard (do not build in this PR)
Ex/Ix/Mx execution (machine anticipates them; nothing more) · group role-play · multi-tenancy ·
payments · dashboards/trends/mobile · Type-B case generation · standalone worked-example library ·
examiner validation harness · voice.

## 9. Sequencing (indicative, per ROADMAP weeks 1–4)
W1: steps 1–3 · W2: steps 4–6 · W3: steps 7–9 + content track lands 3–4 more cases ·
W4: step 10, acceptance run, alpha onboarding.

## 10. Confirmations sought with this plan
1. **DQ1 ✔ proposed:** Empathy examiner-inferred, labelled (handoff item 6) — confirm.
2. **DQ2 ✔ proposed:** Sync examiner scoring with 60s cap + retry (batch deferred) — confirm.
3. **D-1/D-2/D-3 resolutions** (§1.4) — confirm.
4. **Destructive baseline migration** (§6 — demo data only) — confirm.
5. Old 8 pan-AU cases retired outright (no conversion) — confirm.
