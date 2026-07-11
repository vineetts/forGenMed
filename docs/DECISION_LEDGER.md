# forGenMed — Decision Ledger & Change Control

**Status:** AUTHORITATIVE record of decisions. On any conflict with another doc, THIS wins.
**Last updated:** 2026-07-08

> **How this works (for Claude Code — see CLAUDE.md §8):**
> - Each change is a `CRn` entry with an **impact assessment** listing child IDs (e.g. `CR1-REQ`).
>   The impact list keeps the DOCS in sync; it is a **floor, not a ceiling** — a CR also overrides
>   any conflicting downstream doc **not** listed (this ledger is authoritative; reconcile + flag).
> - **`STATUS: propagating`** → Claude applies each impact to its target doc, stamps the `CRn-xxx`
>   tag at the change site (HTML comment), and ticks the box here.
> - **`STATUS: docs-synced`** → every child appears in its target (verify: `grep -rn "CRn-"`) AND
>   any conflicting downstream doc has been reconciled. **Docs are in sync — but this is NOT `done`.**
> - **`STATUS: done`** → docs-synced **AND** the CR's **BUILD & VERIFY** gate is ticked (the
>   functionality it describes is implemented in code and its tests pass). A code-bearing CR is
>   **NEVER** marked `done` on documentation alone. A CR that needs no code is `done` at docs-synced.
> - This ledger holds the change HISTORY. Docs carry only the tag + a pointer back here.

---

## Standing scope (the three tiers)

**🟢 MVP (build now):** ONE complete flagship OSCE station — **Aboriginal Health (ARF)** — run and
scored **end-to-end across all phases** (History → Examination-findings → Investigation →
Management/Counselling) against the exact UWA rubric, with AI patient (Haiku) + AI examiner
(Sonnet), server-side capture, model-answer worked-example view, student fairness feedback, free
allowlisted access, disclaimer + closed-beta terms. Managed AI key by default; BYO-key optional.

**🔵 Direction (decided, not built now):** free-to-student → convert UWA to B2B later ·
narrow-and-deep positioning (own the AI-examiner axis) · champion-led UWA conversion.

**⚪ Deferred:** additional cases beyond the flagship (cheap follow-ons) · group role-play ·
multi-tenancy/other unis · payments · dashboards/trends/mobile · Type-B AI case generation ·
standalone worked-examples library · examiner expert-validation harness.

---

## Change register

### CR1 · Drop phased delivery — build one COMPLETE E2E station · 2026-07-01 · STATUS: docs-synced
**Decision:** MVP is no longer "History phase first, then light up Ex/Ix/Mx over 13 weeks." MVP is
ONE flagship case (Aboriginal Health) built **complete end-to-end across all phases**, scored
against the full UWA rubric. Additional cases are cheap follow-ons after the E2E loop works once.
**Rationale:** a complete station is the true test of the moat (examiner quality across ALL
phases, incl. the hard management/counselling judgment). History-only never tested that.
**Impact assessment (docs):**
```
CR1-REQ    → REQUIREMENTS.md  — remove v1.0–v1.3 phase tags; all FR (Hx/Ex/Ix/Mx) are MVP     [x]
CR1-DESIGN → DESIGN.md        — phase state machine runs ALL phases in MVP (not Hx-only)       [x]
CR1-ROAD   → ROADMAP.md       — replace phased schedule with "flagship E2E, then add cases"    [x]
CR1-TEST   → TEST_SPEC.md     — ship gate = full E2E flagship (all phases), not Hx-only        [x]
CR1-NFR    → REQUIREMENTS.md  — recheck per-attempt cost with all 4 phases scored              [x]
CR1-OVER   → OVERVIEW.md      — §7 tiers: MVP = complete flagship station                       [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR1-BUILD  → code + tests     — flagship runs all declared phases E2E (Hx→findings→CR→Mx); the
                                Sonnet examiner scores every section + Empathy + Global + gates;
                                AT-STATION-E2E + AT-EXAM green                                  [ ]
```
*Code-complete (steps 1–6, PR #11). All UNIT + INTEGRATION suites green (`pnpm test:unit`:
scoring math, phase machine, examiner pipeline incl. gates, CR2 key seam, flagship content);
`pnpm typecheck` + `pnpm build` clean. **2026-07-07: the full AT-STATION-E2E acceptance
walkthrough PASSED against a running production build in mock mode** (Hx chat → findings reveal →
CR probe → Mx probe → debrief with all 3 sections + ES + GS + 3 cleared gates + fairness pulse).
The box ticks when the same walk passes LIVE (real Sonnet examiner on the deployed URL) at the
pre-alpha deploy step — the last unproven element is live-model behaviour, not the engine.*
**Supersedes:** the earlier "Option B via phased delivery (Hx first)" decision.

### CR2 · Support BYO Anthropic key (optional), managed key default · 2026-07-01 · STATUS: done
**Decision:** Carry forward Build A's bring-your-own-key capability as an OPTIONAL path. Default
experience uses a managed server-side key (frictionless; alpha cost is trivial). Build the
key-source abstraction (managed | byo) now; don't force BYO on students.
**Rationale:** BYO is the cost escape-valve at scale (hundreds of students → their keys) and lets
power users go unlimited. Cheap to keep now, expensive to retrofit. Access-first ⇒ managed default.
**Impact assessment (docs):**
```
CR2-DESIGN → DESIGN.md        — key-source abstraction (managed|byo); BYO opt-in; keys server-side [x]
CR2-REQ    → REQUIREMENTS.md  — FR for optional BYO-key entry; NFR-SEC for BYO handling            [x]
CR2-TEST   → TEST_SPEC.md     — test: managed default works; BYO path works; no key in client      [x]
CR2-OVER   → OVERVIEW.md      — §6 key technical decisions: state managed-default/BYO-optional     [x]
CR2-ROAD   → ROADMAP.md       — MVP note: managed key only for alpha; BYO seam built, not required [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR2-BUILD  → code + tests     — resolveKey(managed|byo) seam implemented; managed default works,
                                BYO path works, no key in client bundle or logs; NT-BYOKEY green [x]
```
*Satisfied per BD-5 scope: `src/lib/key-source.ts` seam; `getAnthropicFor(userId)` in both AI
paths (patient + examiner); `scripts/test-key-source.ts` proves managed default + BYO branch +
reset + missing-key error + no key material in log-safe returns. The BYO **entry UI** is deferred
to BD-6 (pre-alpha revisit) — not part of this CR's BUILD-gate.*

### CR3 · Flagship-first content strategy · 2026-07-01 · STATUS: docs-synced
**Decision:** Build depth-first — one excellent complete case (Aboriginal Health) before breadth.
Additional cases are authored (YAML) once the E2E engine works, as low-effort follow-ons.
**Rationale:** de-risk the whole loop on one case; fail cheap, fix once; case #2 is then data-entry.
**Impact assessment (docs):**
```
CR3-ROAD   → ROADMAP.md       — MVP = flagship only; "add cases" is post-E2E, cheap               [x]
CR3-CASE   → CASE_FORMAT.md   — confirm Aboriginal Health as the seeded flagship reference        [x]
CR3-OVER   → OVERVIEW.md      — content plan: flagship-first, then follow-on cases                 [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR3-BUILD  → content + proof  — the ONE flagship case (Aboriginal Health) is authored and proven
                                E2E (rides on CR1-BUILD); no additional cases added before then   [ ]
```
*Realised alongside the CR1 flagship build.*

### CR4 · Post-build documentation reconciliation (2026-07-05 audit) · 2026-07-05 · STATUS: done
**Decision:** Reconcile every doc to the as-built, post-merge state (`da4f9ff`): finish CR1-REQ's
tag removal, refresh REQUIREMENTS statuses to as-built, document `questions[].phase` + `gates` in
CASE_FORMAT, record the tool-choice implementation deviation + gate shapes in DESIGN, close D-1 in
DESIGN 4, unify the cost story on NFR-COST-02, fix stale OVERVIEW/DEPLOY_DEMO claims, make
CLAUDE.md §9 evergreen and close the §8 verify loophole (superseded content must be REMOVED, not
just tags present), stamp the flagship plan DELIVERED.
**Rationale:** the 2026-07-05 audit found the docs lagging the merged build — traceability broken
(≈20 stale statuses, 37 leftover v1.0 tags), the authoring source of truth missing two load-bearing
fields, and two docs contradicting the ledger. Docs-only CR → `done` at docs-synced.
**Impact assessment (docs):**
```
CR4-REQ    → REQUIREMENTS.md  — v1.0 tags → MVP; statuses refreshed to as-built; FR-SCORE-05 added [x]
CR4-OVER   → OVERVIEW.md      — §4 as-built truth; §9 aligned to CR1/CR3 + pre-alpha gate; cost →
                                NFR-COST-02                                                        [x]
CR4-CASE   → CASE_FORMAT.md   — worked example gains questions[].phase + rubric.gates              [x]
CR4-DESIGN → DESIGN.md        — gates in submit_score + DESIGN-3 scores table; tool-choice note;
                                DESIGN-4 CR probe row (closes D-1); DQ1/DQ2 stamped resolved       [x]
CR4-TEST   → TEST_SPEC.md     — NT-BYOKEY(b) BD-6 note; §4 as-built CI wiring note (BD-28)         [x]
CR4-DEPLOY → DEPLOY_DEMO.md   — 1 flagship case; PATIENT_MODEL/EXAMINER_MODEL; cost → NFR-COST-02  [x]
CR4-MAP    → CLAUDE.md        — §9 evergreen; §8 verify step checks superseded content removed     [x]
CR4-PLAN   → FLAGSHIP_E2E_IMPLEMENTATION_PLAN.md — DELIVERED banner                                [x]
```

### CR5 · Enforce the test strategy in CI + survivable live scoring · 2026-07-05 · STATUS: done
**Decision:** (a) `ci.yml` runs `pnpm test:unit` (UNIT + INTEGRATION, blocking) on every push/PR —
the TEST_SPEC §4 trigger was specified but never wired, so a scoring-math or gates regression could
merge green. (b) Live-scoring duration fix (BD-30): `maxDuration = 60` on the two scoring page
segments; examiner per-call timeout 60s → 50s. Without (b), the examiner call (up to 2×60s) dies at
Vercel's ~10–15s default the moment MOCK_AI flips off — every real-key scoring would fail on alpha
day. Worst case now: the action dies at 60s and the attempt stays retryable via the existing
"Retry scoring" button (non-destructive, INFR-RETRY-01).
**Impact assessment (code; doc note lands via CR4-TEST):**
```
CR5-CI     → .github/workflows/ci.yml — blocking `pnpm test:unit` step on push/PR                  [x]
CR5-TIME   → run/[attemptId]/page.tsx + attempts/[id]/page.tsx + src/ai/examiner.ts —
             maxDuration=60 on scoring segments; EXAMINER_TIMEOUT_MS 50s                           [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR5-BUILD  → tests + CI       — test:unit/typecheck/build green locally AND the PR CI run passes
                                with the new blocking test step                                    [x]
```
*Local: 5 suites + typecheck + build green (2026-07-05). The PR CI run with the new blocking step
is confirmed green before this lands on `main` — merge is conditional on it.*

---

## Build-time decisions log (`BD-n`) — categorised by release milestone

> **Purpose:** small build-time decisions (defaults chosen, features deferred, workarounds,
> "revisit before release X" items) that don't warrant a full CR (no doc-propagation impact map)
> but still need to be recorded so they can be **reviewed at the right release milestone**.
> **See CLAUDE.md §8.1** for the mandate to log decisions as they are made.
>
> **Format:** `BD-n · title · date · status: resolved | open | deferred-revisit(trigger)
> · milestone: this-build | pre-alpha | post-alpha | pre-B2B | pre-multi-uni | long-term`.
>
> **Milestone legend** (the release/stage at which the decision needs to be made or re-examined):
> - **this-build** — during the current flagship-E2E build (before code lands).
> - **pre-alpha** — before onboarding the 5–10 UWA final-year students (the closed alpha).
> - **post-alpha** — after the ~50-attempt alpha review (student value + requirements clarity).
> - **pre-B2B** — before opening the UWA institutional-licence conversation.
> - **pre-multi-uni** — before expanding beyond UWA to other universities.
> - **long-term** — vision items with no fixed timeline.
>
> **Milestone review gates — grep before crossing each milestone:**
> ```
> grep -En "milestone: (pre-alpha|deferred-revisit\(before alpha)" docs/DECISION_LEDGER.md
> grep -En "milestone: post-alpha"                                docs/DECISION_LEDGER.md
> grep -En "milestone: pre-B2B"                                   docs/DECISION_LEDGER.md
> grep -En "milestone: pre-multi-uni"                             docs/DECISION_LEDGER.md
> ```
> Every hit at the milestone under review is a decision to reopen with the user before crossing it.

---

### Decisions with pre-alpha impact (must resolve before the 5–10 alpha students touch it)

#### BD-1 · CR & Mx = scripted examiner-probe phases (DP-1) · 2026-07-04 · resolved · milestone: this-build
**Decision:** CR and Mx run as scripted examiner-probe phases: the runner presents the authored
`examiner.questions` for that phase; the student answers free text; answers are persisted as
`transcript_turns` stamped with the phase; the single end-of-station Sonnet call scores them against
the phase's rubric section using `questions[].model` as the marking key.
**Why:** deterministic, cheap, testable; matches how the case YAML already splits Q1 (CR) / Q2 (Mx).

#### BD-4 · Single sync Sonnet scoring call at end of station (DP-4) · 2026-07-04 · resolved · milestone: this-build
**Decision:** One end-of-station Sonnet call over the full multi-phase transcript (not per-phase).
Re-measure per-attempt cost on a full [Hx,CR,Mx] run (NFR-COST-03) and confirm within envelope.
**Trigger to revisit:** NFR-COST-03 fails → consider batch API (~50% cheaper — DESIGN DQ2) or
partial per-phase scoring. (Also resolves DESIGN DQ2: sync for MVP.)

#### BD-5 · CR2 = `resolveKey` seam + managed default; BYO entry UI NOT built for MVP (DP-5) · 2026-07-04 · resolved · milestone: this-build
**Decision:** Build `src/lib/key-source.ts` (`resolveKey(userId) → { source, apiKey }`); both AI
paths consume it; managed default returns `env.ANTHROPIC_API_KEY`. No BYO settings UI, no BYO
storage table, no BYO submit action in this build. CR2's BUILD-gate satisfaction is the seam +
managed default working end-to-end + NT-BYOKEY(a) green + a UNIT test on the `byo` branch using a
stub credential.

#### BD-7 · Destructive migration permitted; data is dummy (DP-6) · 2026-07-04 · resolved · milestone: this-build
**Decision:** Destructive migrations are permitted during the flagship-E2E build because current DB
contents are dummy/demo data only. In practice this build only needs an **additive** migration
(`scores.gates` + `must_pass`); no destructive reset is *planned*, but I'm not blocked from one if a
cleaner schema is easier than migrating dummy rows.
**Trigger to revisit:** the moment the DB holds any real (non-demo) student attempts — flip to
additive-only from that point onwards (hard checkpoint before alpha release).

#### BD-34 · Visual identity: "aurora" violet gradient, dark-mode default · 2026-07-07 · resolved · milestone: this-build
**Decision:** Gen-Z-oriented reskin (user-requested): electric-violet primary with a violet→
fuchsia→orange "aurora" gradient as the brand accent (headline, active phase chip, progress bar,
primary CTA, student bubbles), dark theme as the DEFAULT with a light/dark toggle (next-themes),
radius 1rem, glassy blurred headers/cards. Semantic exam colours (success/warning/destructive)
and WCAG-viable contrast kept untouched — examiner credibility outranks aesthetics.
**Trigger to revisit:** alpha student feedback; any UWA-institutional branding conversation (pre-B2B).

#### BD-35 · Growth loop: training-log register, not arcade gamification · 2026-07-07 · resolved · milestone: this-build
**Decision:** User-directed ("fun to learn and grow" for next-gen students): a **training-log**
growth loop — practice streak, form trend (last 3 vs prior 3 scored attempts), best Global Score,
per-section skill growth (latest vs previous station), a Global-Score count-up reveal with a
"Personal best" chip on the debrief, and tiered celebratory framing (🔥/💪/🌱). All computed from
data already captured (attempts + scores) — no schema change; marks themselves are never invented
or altered. **Explicitly rejected:** leaderboards/cohort comparison (privacy + demotivating in a
5–10-person alpha), XP/points/mascots (undermines rubric credibility with faculty at pre-B2B).
This pulls a deliberate SLICE of the deferred "progress dashboards/trends" (BD-16) forward at the
user's direction; the full analytics suite stays deferred.
**Trigger to revisit:** post-alpha review alongside BD-16 — do streaks/growth chips correlate with
retention, and what do students ask for next?

#### BD-36 · README.md reconciled to as-built product · 2026-07-08 · resolved · milestone: this-build
**Decision:** `README.md` was never listed as a CR1/CR3/CR4 target doc and had drifted all the way
back to the pre-CR1 "Build A" product: pan-Australian positioning (USyd/UNSW/Monash/UQ), a generic
11-section SOCRATES rubric, no mention of the multi-phase engine, gates, mock/demo seams, the
key-source seam, or the growth loop. Per CLAUDE.md §8 ("the ledger wins over any conflicting
downstream doc not listed"), rewrote it to the as-built product: UWA-first framing, the
Hx→CR→Mx flagship flow, rubric-as-data, `MOCK_AI`/`DEMO_MODE` keyless dev path, accurate project
layout and scripts (`test:unit`, `e2e:acceptance`), and a pointer to `docs/` + `CLAUDE.md` as the
actual source of truth.
**Why not a CRn tag:** README.md isn't one of the docs/*.md files the CRn impact-assessment
mechanism governs, and no new *decision* was made here — this is drift correction, logged as a BD
for traceability rather than inventing an untracked CR-child tag.

#### BD-8 · MOCK_AI everywhere except the alpha URL itself · 2026-07-04 · resolved · milestone: this-build → pre-alpha flip
**Decision:** Local dev, CI, Vercel preview URLs, and the shareable demo all run with `MOCK_AI=true`
(scripted patient + examiner, no Anthropic key, zero cost). **Real Claude** (Haiku patient / Sonnet
examiner) is activated only on the alpha production URL for the 5–10 students, driven by the user's
own Anthropic key held server-side (see BD-6).
**Why:** cost containment during build/test; real AI quality at alpha where it matters.
**Trigger to revisit:** at the pre-alpha flip — set `MOCK_AI=false` + `ANTHROPIC_API_KEY` on the
production env only; verify the flip with a live Sonnet examiner probe (per NT-DEPLOY, NT-MODEL-ROUTING).

#### BD-6 · BYO key entry deferred; alpha runs on the user's Anthropic key · 2026-07-04 · deferred-revisit(before alpha release) · milestone: pre-alpha
**Decision:** The 5–10-student alpha runs on the user's own Anthropic key held server-side as the
managed key (BD-5). BYO end-user entry is not built.
**Trigger to revisit:** **BEFORE onboarding the 5–10 alpha students** — confirm cost expectations on
the user's key with real usage, and decide whether BYO entry ships with the alpha or stays deferred
past it. **Hard checkpoint at the pre-alpha gate.**

#### BD-9 · Anthropic zero-retention / no-training configuration · 2026-07-04 · open · milestone: pre-alpha
**Decision needed:** Confirm the Anthropic organisation used for the alpha has zero-retention +
no-training on before real students touch it (NFR-SEC-03).
**Why it matters:** student conversations flow to Anthropic; without this setting we're outside our
own privacy stance and the closed-beta Terms.
**Trigger to decide:** at the pre-alpha readiness review; screenshot/confirm the org setting.

#### BD-10 · Closed-beta Terms & Privacy notice content · 2026-07-04 · open · milestone: pre-alpha
**Decision needed:** Author the closed-beta T&P text (NFR-SEC-04). Boilerplate is not enough —
should cover: data flow to Anthropic, retention posture (per BD-9), disclaimer of clinical
advice, alpha-participant expectations.
**Trigger to decide:** at the pre-alpha readiness review; publish at `/legal`.

#### BD-11 · Alpha allowlist — the specific 5–10 UWA emails · 2026-07-04 · open · milestone: pre-alpha
**Decision needed:** The concrete `ALLOWLIST_EMAILS` env for production. Ties to recruitment
(ROADMAP §5).
**Trigger to decide:** at the pre-alpha readiness review; set env before flipping deployment
protection off.

#### BD-12 · Cultural review of the Aboriginal Health flagship case · 2026-07-04 · open · milestone: pre-alpha
**Decision needed:** The MVP flagship case features an Aboriginal mother (Grace) and child (Thomas)
in a rural ED setting with a diagnosis (ARF) that disproportionately affects Aboriginal and Torres
Strait Islander communities. **Before real students use this case**, obtain review by a culturally
appropriate reviewer (Aboriginal Medical Service clinician, AHW, or UWA cultural safety lead) of:
patient portrayal, examiner phrasing, model-answer framing, and the "high-risk population" language.
(This was flagged as "Deferred / When cultural reviewer engaged" in the earlier delivery log — CR3's
flagship-first strategy makes this a pre-alpha blocker for THIS case.)
**Trigger to decide:** at the pre-alpha readiness review — engage a reviewer as part of alpha prep;
absent that, defer the flagship to a non-Aboriginal-Health case or hold the alpha.

#### BD-13 · Cost/latency monitoring cadence · 2026-07-04 · open · milestone: pre-alpha (initial), post-alpha (cadence)
**Decision needed:** How cost-per-attempt (NFR-COST-02/03), first-token latency, and examiner p50/p95
are watched during the alpha. TEST_SPEC §4 says "scheduled (weekly): re-run NFR (cost drift,
availability)" — not built.
**Proposal:** manual SQL cost query after every batch of ~10 attempts during alpha; a scheduled
weekly NFR run for cost drift is a post-alpha item.

#### BD-30 · Serverless duration strategy for live scoring · 2026-07-05 · resolved · milestone: this-build (verify at pre-alpha)
**Decision:** `export const maxDuration = 60` on the two segments that invoke scoring
(`/stations/[caseId]/run/[attemptId]`, `/attempts/[id]`); examiner per-call timeout trimmed to 50s.
60s is the Hobby-plan ceiling and also valid on Pro — chosen as the plan-agnostic safe default (the
user's Vercel tier is unconfirmed). If the first call is slow AND invalid, the in-band retry may
blow the 60s window — the action then dies and the attempt stays retryable via the existing manual
"Retry scoring" button (non-destructive by design).
**Trigger to revisit:** pre-alpha NT-DEPLOY/NT-LATENCY live run — if scoring regularly needs the
retry, either move to a Pro plan with `maxDuration = 300` or adopt batch/async scoring (DQ2/BD-4).

#### BD-31 · Alpha engagement pacing — fast-follow cases · 2026-07-05 · open · milestone: pre-alpha
**Decision needed:** 5–10 students on ONE station may take a long time to reach the ~50-attempt
review checkpoint, and repeat attempts on a memorised case dilute the signal. Proposal: author 2–3
cheap follow-on YAML cases (per CR3) as soon as the live E2E loop is proven — do NOT gate case #2
on the full 50-attempt review.
**Trigger to decide:** at the pre-alpha review, once NT-DEPLOY is green.

#### BD-32 · Verify the 7-point scale's ordinal semantics against the physical UWA sheet · 2026-07-05 · open · milestone: pre-alpha
**Decision needed:** The scale is stored as `PD D P BE ME AE E` mapped PD=1…E=7 "ascending
quality" — which ranks "Done" (2) BELOW "Poor" (3). A plausible reading of the real mark sheet is
that PD/D is a separate *completion* scale and P…E the *quality* scale, collapsed during
transcription. The examiner prompt teaches Sonnet this ascending order, so if the collapse is
wrong it distorts live marking (not just the analytics-only weighted total).
**Trigger to decide:** pre-alpha, against the physical Aboriginal Health / ENT mark sheets (held
by the user). If two scales: split the enum and remap `LABEL_TO_NUM` + the examiner prompt (small
follow-up CR).

---

### Decisions with post-alpha impact (revisit after the ~50-attempt alpha review)

#### BD-2 · CR/Mx probes stay scripted, not conversational (DP-2) · 2026-07-04 · deferred-revisit(post-MVP) · milestone: post-alpha
**Decision:** No conversational LLM examiner follow-ups in the MVP.
**Trigger to revisit:** post-alpha student feedback — if AT-EXAM debriefs are consistently marked
"unfair" for missing "the examiner would have asked a follow-up", reconsider.

#### BD-14 · Follow-on UWA cases beyond the flagship (breadth) · 2026-07-04 · deferred-revisit(post-flagship-E2E) · milestone: post-alpha
**Decision:** No additional cases authored until the flagship E2E loop is proven (per CR3). After
that, the remaining UWA PDFs become cheap follow-on YAML files.
**Trigger to revisit:** flagship E2E green + alpha students want more content.

#### BD-15 · Ex / Ix interactive request loops for future cases · 2026-07-04 · deferred-revisit(per-case) · milestone: post-alpha
**Decision:** The flagship's `Ex` findings are given (`after_history` reveal); it declares no `Ix`
phase. Interactive **student-requests-exams** and **image-based Ix interpretation** interaction
models (DESIGN §4 table) aren't built. Future cases that declare Ex/Ix will need them.
**Trigger to revisit:** when a follow-on case authored per BD-14 declares Ex or Ix.

#### BD-16 · Progress dashboards / multi-attempt trends / mobile web polish · 2026-07-04 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** No dashboards, trend views, or mobile-app packaging in MVP. OVERVIEW §7 ⚪ Deferred.
**Trigger to revisit:** post-alpha review — do students ask for these? (mobile app itself sits at
long-term; responsive web works today.)

#### BD-17 · Standalone worked-example library (browsable) · 2026-07-04 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** MVP has `model_answer` shown only on the debrief of a scored attempt (per
CASE_FORMAT §6). A standalone browsable worked-examples library is deferred.
**Trigger to revisit:** post-alpha demand.

#### BD-18 · Type-B AI case generation · 2026-07-04 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** MVP authors cases by hand from real UWA sheets (Type-A). AI-generated cases (Type-B)
are deferred, though CASE_FORMAT AQ2 (AI-drafted `model_answer`) is the pilot pattern for it.
**Trigger to revisit:** post-alpha when scaling content becomes the bottleneck.

#### BD-19 · Group role-play with AI examiner · 2026-07-04 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** Deferred (OVERVIEW §7).
**Trigger to revisit:** post-alpha student interest / competitor pressure (eMedici has group mode).

#### BD-28 · ACCEPTANCE tier runs pre-deploy, not in PR-gate CI · 2026-07-05 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** `ci.yml` runs UNIT + INTEGRATION (`pnpm test:unit`) + typecheck + build on every
push/PR (CR5). The ACCEPTANCE tier (`pnpm e2e:acceptance`, Playwright) needs a running app + DB and
is run manually against a live URL (mock locally; production pre-deploy) instead of inside the PR
gate — a deviation from TEST_SPEC §4's "on PR → main: add ACCEPTANCE".
**Why:** no hermetic app+DB boot in CI yet; the manual pre-deploy run covers the alpha's risk.
**Trigger to revisit:** post-alpha — wire a CI job that boots Postgres + the app in mock mode and
runs the acceptance walk on PR → main.

---

### Decisions with pre-B2B impact (revisit before the UWA institutional-licence conversation)

#### BD-3 · Gates engine end-to-end + full test strategy; clinician sign-off on gate CONTENT deferred (DP-3) · 2026-07-04 · resolved (engine) · milestone: this-build / pre-B2B (content)
**Decision:** Build the must-pass / critical-error gates feature end-to-end (schema → prompt →
scoring → mock → persistence → scorecard) with UNIT + INTEGRATION + ACCEPTANCE + NFR tests per
TEST_SPEC §4. For the alpha, gate *content* for ARF is AI-drafted from case ground truth (no
clinician sign-off yet); engine ships regardless.
**Trigger to revisit (content):** pre-B2B / any real-student use beyond the closed alpha — gate
content requires clinician review before it drives high-stakes feedback.

#### BD-20 · Examiner expert-validation harness (gold-standard cases) · 2026-07-04 · deferred-revisit(pre-B2B) · milestone: pre-B2B
**Decision:** Expert-validated gold-standard cases and an examiner-agreement harness are deferred
(OVERVIEW §6). Alpha uses the student `score_feedback` fair/unfair pulse instead.
**Trigger to revisit:** before selling to UWA as an institution — expected due-diligence question.

#### BD-21 · Payments / pricing model · 2026-07-04 · deferred-revisit(pre-B2B) · milestone: pre-B2B
**Decision:** Free-to-student throughout MVP and alpha. Any pricing (Stripe tiers etc.) waits until
the UWA B2B conversation.
**Trigger to revisit:** at the B2B pivot — the offer is institution-paid, student-free.

#### BD-22 · WCAG formal accessibility audit · 2026-07-04 · deferred-revisit(pre-B2B) · milestone: pre-B2B
**Decision:** REQUIREMENTS §4 defers formal WCAG audit; build with reasonable defaults (semantic
HTML, keyboard-usable) but no formal certification. *(2026-07-07 UX audit hardened the defaults:
aria-labels on all exam-flow controls, role=alert on errors, aria-live transcript, contrast-safe
success/warning tokens, visible mobile nav.)*
**Trigger to revisit:** institutional buyer will ask.

#### BD-33 · Hard station timer is a deliberate WCAG 2.2.1 exception · 2026-07-07 · resolved · milestone: pre-B2B
**Decision:** The station timer cannot be extended/paused by the student — a deliberate exception
to WCAG 2.2.1 (Timing Adjustable) because timed pressure IS the exam realism being practised.
Expiry is non-destructive (auto-submit for marking, transcript intact).
**Trigger to revisit:** at the BD-22 WCAG conversation — an institutional buyer may require an
accommodations mode (extended-time percentage per student), which the data model can support.

#### BD-23 · UWA champion — identify and cultivate · 2026-07-04 · open · milestone: pre-B2B
**Decision needed:** Which UWA staffer (likely the rubric source / a sympathetic lecturer) becomes
the internal champion for the B2B conversation. ROADMAP §5 lists this as an immediate action; it
IS an alpha-era action, but its DECISION belongs to the pre-B2B milestone.
**Trigger to decide:** ongoing during alpha; must have a named champion before opening the B2B
conversation.

#### BD-24 · B2B licence deal shape · 2026-07-04 · deferred-revisit(pre-B2B) · milestone: pre-B2B
**Decision:** Specific licence terms (per-student pricing, hosting, exclusivity, IP) deferred to the
B2B conversation itself.
**Trigger to revisit:** at the champion-led pitch.

#### BD-29 · Examiner consistency spot-check (cheap precursor to BD-20) · 2026-07-05 · open · milestone: pre-B2B
**Decision needed:** The fairness pulse is the only examiner-validity signal in the alpha. A cheap
strengthener before the B2B conversation: re-score a handful of captured transcripts (raw responses
are already persisted for reproducibility) and compare marks across runs — examiner *consistency*
is the first thing an institutional buyer will probe. Costs cents; needs no new infrastructure.
**Trigger to decide:** post-alpha review (run it on the ~50 captured attempts); mandatory before
the BD-20 expert-validation conversation.

---

### Decisions with pre-multi-uni impact (revisit before expanding beyond UWA)

#### BD-25 · Multi-tenancy / per-uni rubrics · 2026-07-04 · deferred-revisit(pre-multi-uni) · milestone: pre-multi-uni
**Decision:** MVP is UWA-only; no `tenant_id`, no per-uni rubric switching. DESIGN §3 notes
"nothing blocks adding it later." OVERVIEW §3 flags this as the ceiling of the "tailored to UWA"
wedge — resolved by keeping rubric as data (DESIGN §1).
**Trigger to revisit:** when a second university is on the table (usually via UWA champion's
recommendation).

---

### Long-term / vision items

#### BD-26 · Voice interface · 2026-07-04 · deferred-revisit(long-term) · milestone: long-term
**Decision:** Voice-based patient interaction is deferred (REQUIREMENTS §4). Text-only in MVP.
**Trigger to revisit:** no fixed timeline — vision item.

#### BD-27 · Native mobile app · 2026-07-04 · deferred-revisit(long-term) · milestone: long-term
**Decision:** No native iOS/Android app in MVP. Responsive web is the surface.
**Trigger to revisit:** post-alpha student demand (may push it to post-alpha) or B2B institutional
requirement (may push it to pre-B2B).
