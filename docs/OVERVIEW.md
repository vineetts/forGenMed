# forGenMed — Project Overview

**Status:** Living document · **Lead doc — read first** · Last updated: 2026-07-05

> The single entry point for understanding forGenMed: what it is, why it exists, how it's
> built, and where it's going. This doc is authoritative on direction. Supporting docs:
> [`REQUIREMENTS.md`](./REQUIREMENTS.md) (what it must do) ·
> [`ROADMAP.md`](./ROADMAP.md) (how/when it ships) ·
> [`HISTORY.md`](./HISTORY.md) (frozen delivery log) ·
> [`DEPLOYMENT.md`](./DEPLOYMENT.md) / [`DEPLOY_DEMO.md`](./DEPLOY_DEMO.md) (how to ship).

---

## 1. Mission

**Give Australian medical students an affordable, always-available way to practise OSCEs —
starting with UWA, where the only current resources are a handful of static PDFs.**

Final-year students face high-stakes OSCEs (Objective Structured Clinical Examinations) with
limited practice options: expensive weekend courses, scarce peer role-play, and a small set of
static case PDFs. There is no affordable, on-demand way to *rehearse a real clinical encounter*
and get examiner-grade feedback. forGenMed fills that gap with an AI patient you can consult and
an AI examiner that marks you against UWA's exact rubric.

**Ordering of values:** access and affordability first; a business second, and only when demand
earns it. The near-term goal is a small, genuinely useful product for a group of students —
not revenue.

---

## 2. Who it's for

- **Now:** UWA final-year medical students preparing for OSCEs.
- **Next:** other WA / Australian medical schools.
- **Later (endgame):** universities themselves, licensing it to run low-cost OSCE practice at
  scale — replacing or augmenting expensive physical practice sessions.

---

## 3. The competitive reality (why this is honest, not naive)

The dominant incumbent is **eMedici** — free to students (universities fund it), established,
mobile, pan-Australian, and endorsed by UWA's own Medical School Dean. It already offers many
OSCE stations across all station types, solo and group modes, and cohort benchmarking.

**We do not try to out-breadth eMedici.** A solo, bootstrapped project cannot win a feature race
against a funded, endorsed incumbent. Instead we win on one axis they don't own:

### The moat — three legs
1. **AI-in-the-loop assessment.** eMedici's practice still relies on self- or peer-marking
   against a marksheet. forGenMed puts an **AI examiner in the loop** — the student never marks
   their own work. A live AI patient responds dynamically; an AI examiner reads the actual
   transcript and scores it.
2. **UWA-tailored depth.** eMedici is generic and national. forGenMed is built *for UWA* — its
   exact rubric, case style, curriculum. Better-for-UWA *because* only-for-UWA (at first).
3. **Cost as a B2B lever.** Not a consumer differentiator (eMedici is free to students). But
   when selling *institutional* assessment to a university, a low per-student running cost
   becomes a direct argument to faculty.

**Positioning line:** *eMedici is the broad Australian question bank. forGenMed is the AI
examiner that marks your UWA history exactly like the real exam — practise the conversation,
get examiner-grade feedback, alone, unlimited.*

**Known tension (recorded, not yet solved):** "tailored to UWA" is both the wedge and a ceiling.
Scaling to other universities later requires "tailored" to become "tailorable" without
hand-building each. Handled by keeping the rubric as *data*, not logic (see §6).

---

## 4. What exists today
<!-- CR4-OVER | see DECISION_LEDGER CR4 | 2026-07-05 -->

The **complete flagship station (CR1) is built and merged** — the engine walks every phase its
case declares and scores the whole encounter:

- **Stack:** Next.js 15 (App Router, TS, React 19), Tailwind, Drizzle ORM, Postgres on Neon,
  Clerk auth, Vercel hosting, Anthropic Claude.
- **Multi-phase engine:** the flagship runs Hx → examination-findings reveal → CR → Mx in one
  encounter. AI patient (Haiku, streaming, anti-prompt-injection) in Hx; scripted examiner
  probes (BD-1) in CR/Mx.
- **AI examiner:** one end-of-station Sonnet call under the `submit_score` tool contract
  (validated + one error-fed retry); scores every section + Empathy (inferred) + Global (0–6) +
  must-pass gates; raw response persisted for reproducibility.
- **Data captured:** cases, attempts, phase-stamped transcripts, scores (incl. gate outcomes),
  and student `score_feedback` (fair/unfair) — all server-side.
- **Deploy:** turnkey self-seeding Vercel + Neon; keyless **mock mode** walks the whole loop
  (BD-8: mock everywhere; real Claude only on the alpha URL).
- **Content:** the seeded **Aboriginal Health (ARF) flagship** (all phases + 3 must-pass gates)
  plus **10 CR6 follow-on cases** (8 classic-sheet + 2 FOSCE-template, across 9 specialties) —
  **11 cases total** in the seeded MVP, each carrying `year`/`body_system`/structured
  `provenance` metadata and CR7's two-scale rubric model.
  <!-- CR6-OVER | see DECISION_LEDGER CR6 | 2026-07-08 -->

**Blocking the alpha:** the pre-alpha review gate (DECISION_LEDGER BD-log — incl. BD-12 cultural
review of the flagship case and BD-32 scale-semantics check), the live acceptance walk
(CR1-BUILD), and flipping the production URL to a real key (Deployment Protection off,
`MOCK_AI=false` — BD-8).

---

## 5. How it's built — architecture

```
Browser (React client)
  ├─ Case browser / filters
  ├─ Station runner: streaming chat + countdown timer
  └─ Scorecard / dashboard
        │  Server Actions + Route Handlers (streaming)
        ▼
Next.js app (Vercel)
  ├─ auth-gated pages (RSC)
  ├─ /api/patient/stream        → stream patient reply (Haiku, or mock)
  ├─ server actions             → advance phase · submit probe answer ·
  │                               finish → examiner scoring (Sonnet, submit_score)
  ├─ Clerk middleware (bypassed in mock/demo)
  └─ env-gated demo/mock seams
        │  Drizzle                  │  @anthropic-ai/sdk (via resolveKey — CR2)
        ▼                           ▼
Neon Postgres                  Claude (Haiku patient / Sonnet examiner) — or MOCK
  users, cases (rubric JSONB),
  attempts, transcript_turns,
  scores (incl. gates), score_feedback
```

**One codebase, three environments:** local (mock AI, keyless) → Vercel preview (per-branch URL)
→ production (real Claude). Test features locally first, promote via deploy. The old static
GitHub Pages build is retired; its "fast, safe, local" spirit survives as local mock mode.

---

## 6. Key technical decisions (MVP)

- **AI cost/quality split:** **Haiku for the patient, Sonnet for the examiner**, plus prompt
  caching. Cost target per attempt: **NFR-COST-02** (≤ ~AU$0.05 patient / ≤ ~AU$0.25 examiner —
  the single authoritative figure), re-measured for the full multi-phase station at pre-alpha
  (BD-13). The examiner is where quality spend is justified — it *is* the moat; a patient sim
  just needs to be believable.
- **AI key source — managed by default, BYO optional:**
  <!-- CR2-OVER | see DECISION_LEDGER CR2 | 2026-07-01 -->
  the alpha runs on a **managed server-side key** (frictionless; per-attempt cost is trivial). A
  **bring-your-own-key** path is kept as an optional seam (`managed | byo`) for scale and power
  users — never forced on students, and keys are never exposed to the client.
- **UWA rubric as data, not logic:** <!-- CR7-OVER2 | see DECISION_LEDGER CR7 | 2026-07-11 -->
  the exact UWA rubric — two independent scales (a 3-point per-criterion checklist and a 6-point
  section-quality scale, confirmed against the physical mark sheet — CR7), section weights,
  Empathy Score (10%), Global Score, an Overall Process/Performance component on newer
  FOSCE-template stations (CR6), and must-pass gates — all live in the JSONB rubric schema, never
  hardcoded into scoring code. UWA-only for MVP (no multi-tenancy), but this keeps the door open
  to other universities later at near-zero cost.
- **Content as version-controlled YAML:** cases authored as files, reviewed via PR — clinician
  authoring, not a DB admin UI.
- **Examiner trust signal (MVP):** the student `score_feedback` (fair/unfair) prompt. Expert
  gold-standard validation is deferred to the pre-B2B stage.

---

## 7. Where it's going — the three tiers

forGenMed holds a tightly-scoped MVP and a longer-term direction *separately*, on purpose. Only
the MVP consumes build time now.

### 🟢 MVP — build now (5–10 UWA students)
<!-- CR1-OVER | see DECISION_LEDGER CR1 | 2026-07-01 -->
<!-- CR3-OVER | see DECISION_LEDGER CR3 | 2026-07-01 -->
**ONE complete flagship station — Aboriginal Health (ARF)** — run and scored **end-to-end across
all phases** (History → Examination-findings → Investigation → Management/Counselling) against the
exact UWA rubric · AI patient (Haiku) + AI examiner (Sonnet) · exact UWA rubric as data ·
model-answer worked-example view · student fairness feedback · free · allowlist login · server-side
data capture · disclaimer + closed-beta terms. Managed AI key by default; **BYO-key optional**.
**Content plan is flagship-first:** depth before breadth — additional cases are cheap follow-on
YAML authored once the end-to-end loop works. **Success = student-perceived value AND requirements
clarity, equally weighted, reviewed at ~50 attempts.**

### 🔵 Direction — decided, not built now
Free-to-student now, converting UWA to an institutional (B2B) licence later · narrow-and-deep
positioning (own the AI-examiner axis, never chase eMedici's breadth) · B2B entry via an internal
UWA champion, closed with usage data + cost argument.

### ⚪ Deferred — parked
<!-- CR1-OVER | see DECISION_LEDGER CR1 | 2026-07-01 -->
Additional cases beyond the flagship (cheap follow-ons) · group role-play (with AI examiner) ·
multi-tenancy and other universities · payments/pricing · progress dashboards, multi-attempt
trends, mobile · Type-B AI case generation · standalone worked-examples library · examiner
expert-validation · specific B2B deal shape.
*(Per CR1 the Examination / Investigation / Management phases are no longer deferred — they are
part of the MVP flagship station, built end-to-end.)*

**Anti-scope-creep contract:** only 🟢 is resourced. 🔵 and ⚪ are recorded, not built. Moving
anything up a tier is a deliberate decision, never a drift.

---

## 8. Non-negotiables (every phase)

- **Regulatory:** positioned strictly as education / exam-practice — never diagnostic or clinical
  decision support, in wording or scope. Disclaimer on every case.
- **Privacy:** student data is sensitive (Privacy Act 1988 / APPs); no real patient PII to the
  LLM; Anthropic zero-retention / no-training on; closed-beta Terms & Privacy notice.
- **Rubric fidelity:** exact UWA marking standard.
- **Cost discipline:** Haiku patient + Sonnet examiner + caching.

---

## 9. Immediate next actions
<!-- CR4-OVER | see DECISION_LEDGER CR4 | 2026-07-05 -->
1. Finish deploy — disable Vercel Deployment Protection; run the live acceptance walk
   (`pnpm e2e:acceptance`) to close CR1-BUILD; confirm the live Sonnet examiner.
2. **Pre-alpha review** — walk every `milestone: pre-alpha` BD entry (BD-6 key/cost · BD-9
   zero-retention · BD-10 Terms/Privacy · BD-11 allowlist · **BD-12 cultural review of the ARF
   case** · BD-13 cost monitoring · BD-31 case pacing · BD-32 scale semantics). CLAUDE.md §8.1.
3. Recruit 5–10 UWA final-years; set the Clerk allowlist.
4. Identify/cultivate the UWA champion (the source of the rubrics is a likely thread).
5. Watch the student fairness-feedback signal as the examiner-trust pulse.
6. Once the live E2E loop is proven: author follow-on cases as cheap YAML (CR3 / BD-31) — all
   phases per case, not history-only (CR1).
