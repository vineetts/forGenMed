# forGenMed — Project Overview

**Status:** Living document · **Lead doc — read first** · Last updated: 2026-07-01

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

A full working product (internally "Build B") is built and one step from live:

- **Stack:** Next.js 15 (App Router, TS, React 19), Tailwind, Drizzle ORM, Postgres on Neon,
  Clerk auth, Vercel hosting, Anthropic Claude.
- **AI patient:** streaming, cache-friendly system prompt, anti-prompt-injection guard.
- **AI examiner:** forced tool-use (`submit_score`) producing structured, rubric-shaped JSON;
  raw response persisted for reproducibility.
- **Data captured:** cases, stations, rubrics, attempts, transcripts, scores, and student
  `score_feedback` (fair/unfair) — all server-side.
- **Deploy:** turnkey self-seeding Vercel + Neon; keyless local **mock mode** for safe local dev.
- **Content:** 8 seeded cases; a library of real UWA OSCE materials (9 specialties) to draw from.

**The one remaining blocker to going live:** disable Vercel Deployment Protection and confirm a
real Claude key drives the live examiner.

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
  ├─ /api/patient/stream   → stream patient reply (Haiku, or mock)
  ├─ /api/examiner/score   → structured score (Sonnet)
  ├─ Clerk middleware (bypassed in mock/demo)
  └─ env-gated demo/mock seams
        │  Drizzle                  │  @anthropic-ai/sdk
        ▼                           ▼
Neon Postgres                  Claude (Haiku patient / Sonnet examiner) — or MOCK
  users, cases, stations,
  rubrics, attempts, scores,
  score_feedback
```

**One codebase, three environments:** local (mock AI, keyless) → Vercel preview (per-branch URL)
→ production (real Claude). Test features locally first, promote via deploy. The old static
GitHub Pages build is retired; its "fast, safe, local" spirit survives as local mock mode.

---

## 6. Key technical decisions (MVP)

- **AI cost/quality split:** **Haiku for the patient, Sonnet for the examiner**, plus prompt
  caching. ~8–14¢ per attempt. The examiner is where quality spend is justified — it *is* the
  moat; a patient sim just needs to be believable.
- **AI key source — managed by default, BYO optional:**
  <!-- CR2-OVER | see DECISION_LEDGER CR2 | 2026-07-01 -->
  the alpha runs on a **managed server-side key** (frictionless; per-attempt cost is trivial). A
  **bring-your-own-key** path is kept as an optional seam (`managed | byo`) for scale and power
  users — never forced on students, and keys are never exposed to the client.
- **UWA rubric as data, not logic:** the exact UWA 7-point scale, section weights, Empathy
  Score (10%) and Global Score (0–6, 30%) and must-pass gates live in the JSONB rubric schema —
  never hardcoded into scoring code. UWA-only for MVP (no multi-tenancy), but this keeps the
  door open to other universities later at near-zero cost.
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
1. Finish deploy — disable Vercel Deployment Protection; confirm live Sonnet examiner.
2. Author/adapt 5–6 UWA cases' **history phase** into the YAML format.
3. Add disclaimer + closed-beta Terms/Privacy.
4. Recruit 5–10 UWA final-years; set the Clerk allowlist.
5. Identify/cultivate the UWA champion (the source of the rubrics is a likely thread).
6. Watch the student fairness-feedback signal as the examiner-trust pulse.
