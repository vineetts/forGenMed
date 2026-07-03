<!--
  ┌─────────────────────────────────────────────────────────────────────┐
  │  FROZEN HISTORICAL LOG — do not add new forward-looking decisions here │
  │  This file records WHAT GOT BUILT, WHEN (delivery log).                │
  │  For direction, see OVERVIEW.md. For build scope, see ROADMAP.md.      │
  │  New decisions go in OVERVIEW.md, not here.                            │
  │  (Renamed from PROJECT_PLANS.md — content preserved below.)            │
  └─────────────────────────────────────────────────────────────────────┘
-->

# forGenMed — Delivery History (Frozen)

> **This is a frozen record of delivered work (Plans 1–5).** It is kept for provenance only.
> Current direction lives in [`OVERVIEW.md`](./OVERVIEW.md); current build scope in
> [`ROADMAP.md`](./ROADMAP.md). Do not append new plans here.

---

# forGenMed — Plans (Complete)

A single source for **every plan from the build** — the chronological log of all five
plans, with **Plan 1 (the accepted MVP implementation plan) reproduced in full detail**.
Companion to [`PROJECT_OVERVIEW.md`](./PROJECT_OVERVIEW.md) (the "what it is" reference).

## Plans at a glance

| # | Plan | Status |
|---|---|---|
| 1 | Initial MVP build (foundation) — *full detail below* | ✅ delivered |
| 2 | GitHub Actions CI + Vercel deploy + merge PR #1 | ✅ delivered |
| 3 | Live local demo (keyless mock AI + recorded walkthrough) | ✅ delivered |
| 4 | Expand the OSCE case library (2 → 8 cases) | ✅ delivered |
| 5 | Turnkey hosted demo (Vercel + Neon, self-seeding) | ✅ delivered |

---

# Plan 1 — Initial MVP build (foundation) ✅

> The detailed implementation plan **accepted via plan-mode at the start of the build**,
> reproduced verbatim.

## Context
Australian medical students have limited access to quality, repeatable OSCE practice
between scheduled hospital sessions. Geekymedics and emedici are popular internationally
but lack Australian context (Medicare, PBS, ATSI cultural safety, AU clinical
vernacular). This platform offers AI-driven simulated patient interactions, rubric-based
scoring, and coaching — initially for history-taking stations — giving students on-demand
practice with immediate, detailed feedback. The clinician-owner supplies curated case
content; the platform delivers it interactively.

## MVP Vision: Narrow and Deep
**One station type. One polished, trust-worthy experience.**

> Sign in → browse curated history-taking cases → open a station → read the door note →
> talk to an AI patient (chat) → end the station → receive a scored, section-by-section
> examiner report with coaching tips → see your weak areas on a dashboard.

**15 hand-authored cases at launch.** All with Australian context (PBS meds, bulk
billing, ED not ER, etc.) and ATSI cultural safety considerations woven into the social
history prompt structure.

## Tech Stack
| Layer | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript** | Full-stack, streaming-native, Vercel-native. Server Actions + Route Handlers replace most of the API layer. |
| Styling | **Tailwind CSS v4 + shadcn/ui** | Ship fast, own the components, accessible primitives. |
| Database | **Neon (Postgres)** | Serverless HTTP driver, DB branching per PR, no vendor auth lock-in. |
| ORM | **Drizzle ORM** | Zero cold-start overhead, SQL-first, full TS inference. Beats Prisma on edge/serverless. |
| Auth | **Clerk** | Fastest to ship. Allowlist for closed alpha. University SSO (SAML) ready for Phase 2. |
| AI | **Anthropic API via `@anthropic-ai/sdk`** | See model strategy below. |
| AI Streaming | **Vercel AI SDK (`ai` package)** | `streamText`, `useChat` eliminate SSE plumbing. |
| Proxy / Observability | **Helicone** as Anthropic proxy | Per-user cost tracking, prompt replay, cache analytics. |
| Forms | **React Hook Form + Zod** | Validation throughout. Zod also drives the examiner tool schema. |
| Error tracking | **Sentry** | |
| Hosting | **Vercel** + **Neon** | Generous free tiers. Single bill at MVP scale. |
| Package manager | **pnpm** | |

## AI Model Strategy (3-tier)
Model-agnostic from day 1:

| Tier | Patient Sim | Examiner | Target User |
|---|---|---|---|
| **Free (default)** | `claude-haiku-4-5` | `claude-haiku-4-5` | Free plan, demos, casual use |
| **Premium (platform sub)** | `claude-sonnet-4-6` | `claude-sonnet-4-6` | Paid subscribers wanting highest-quality scoring |
| **BYO API key** | User's own key/model | same | Power users / institutions |

BYO key stored encrypted per-user, never logged. A `model_config` field on `users` drives
selection at runtime. Prompt-caching structure works across all models.

## Architecture
```
Browser (React Client Components)
  ├── Case browser, filters, case detail
  ├── Station runner: chat UI + countdown timer   ← useChat (AI SDK)
  └── Scorecard, dashboard, attempt history

       │  Server Actions + Route Handlers (HTTPS/SSE)
       ▼

Next.js App (Vercel)
  ├── /app/(app)/...             auth-gated pages (RSC)
  ├── /app/api/patient/stream    POST → streamText → Claude (patient)
  ├── /app/api/examiner/score    POST → tool_use → Claude (examiner) → Zod parse
  ├── /app/api/webhooks/clerk    sync user rows
  └── middleware.ts              Clerk auth guard

       │  Drizzle/Neon-HTTP         │  Anthropic API (via Helicone proxy)
       ▼                            ▼

Neon Postgres                  Claude (haiku / sonnet / BYO)
  cases, stations, rubrics       patient-sim stream
  attempts, scores, users        examiner structured JSON
```

## Data Model (Drizzle schema)
```
users            id, clerk_id, email, university?, year_of_study?, model_config (jsonb)
cases            id, slug, title, system (enum), difficulty (enum), patient_profile (jsonb),
                 clinical_facts (jsonb), red_flags (jsonb), differentials (jsonb),
                 australian_context (jsonb), source_yaml_hash, status (enum)
stations         id, case_id→cases, station_type (enum: history_taking), door_note,
                 time_limit_seconds (480), rubric_id→rubrics
rubrics          id, name, version, station_type, schema (jsonb), is_default
attempts         id, user_id→users, station_id→stations, started/ended, completed,
                 transcript (jsonb), patient_model, patient_system_prompt_hash
scores           id, attempt_id (unique), overall_percent, global_rating (enum),
                 section_scores (jsonb), communication (jsonb), coaching_tips (text[]),
                 examiner_model, examiner_raw_response (jsonb)
score_feedback   id, score_id, rating (fair|unfair), comment
```
**Rubric JSONB:** weighted sections with optional `must_pass` gates and granular
`criteria[]` (`id`, `label`, `points`). Covers Introduction, HPC (SOCRATES), Red flags,
PMHx, Medications & Allergies, FHx, SHx (incl. ATSI/occupation/substances), ICE, Systems
review, Closing, Communication.

## Case Authoring: YAML in Git
Cases are `.yaml` files in `/content/cases/` (not a DB admin UI) → the clinician authors,
reviews in PRs, reverts. A seed script parses YAML → Postgres. Example:
```yaml
slug: chest-pain-55m-ed
title: Acute Central Chest Pain
system: cardio
difficulty: intermediate
station:
  type: history_taking
  time_limit_seconds: 480
  door_note: |
    You are an intern in the ED at Westmead Hospital. Mr John Papadopoulos,
    55, has presented with central chest pain for 1 hour. Take a focused history.
patient:
  name: John Papadopoulos
  age: 55
  occupation: Truck driver
  suburb: Bankstown, NSW
  ice:
    ideas: "Thinks it's reflux from his kebab last night"
    concerns: "Worried because his dad died of a heart attack at 58"
clinical:
  hpc: { site: Central chest, character: "Heavy, crushing", radiation: "Left arm and jaw",
         associated: [sweating, nausea], severity: 8/10 }
  pmhx: [hypertension, hypercholesterolaemia]
  drugs: [{ name: "Karvea (irbesartan)", dose: "150mg daily" }]
red_flags: [radiation_jaw_arm, diaphoresis, exertional, fhx_premature_cad]
hidden_agenda: "Downplaying severity — worried about losing his shift bonus"
```

## AI Prompting Strategy
**Patient simulator** — 5 cache-friendly blocks (`cache_control: ephemeral`, ~70% cost cut
after turn 1): ① role + character rules ② persona ③ clinical ground truth (volunteer only
when asked) ④ Australian context ⑤ speaking style. Student input wrapped in
`<student_utterance>` tags (anti-injection).

**Examiner** — single call with `tool_choice` forcing a `submit_score` tool (Zod-derived
JSON schema); extended thinking (`budget_tokens: 4000`); cites verbatim turn numbers for
HIT/PARTIAL/MISS; calibrated to a junior student; raw response persisted for offline
re-scoring. **Consistency target: σ < 4%** across N=5 reruns (Week 4).

## Folder Structure
```
content/cases/ (YAML + _schema.ts) · scripts/ (seed, eval) · drizzle/ · middleware.ts
src/app/ (landing, (app)/ gated pages, api/) · src/components/ui/ · src/lib/
src/ai/ (prompts | patient | examiner | eval) · src/actions/ · src/server/ · e2e/
```

## Phased Build Order
- **W0** Foundation — scaffold, Neon+Drizzle, Clerk, Anthropic client, Sentry → hello-world on Vercel.
- **W1** The Patient (wow demo) — case YAML + seed, cached patient prompt, `/api/patient/stream`, station runner + timer.
- **W2** The Examiner (value) — tool-schema scoring, scorecard page, 5 cases.
- **W3** Browse, dashboard, mobile polish, 15 cases, marketing landing.
- **W4** Reliability — golden transcripts, eval harness (σ<4%), anti-injection tests, closed alpha.
- **W5+** Voice, AI-assisted authoring, per-uni rubrics, exam station type, Stripe, OSCE circuits, ATSI cases.

## Critical Files
`drizzle/schema.ts` · `content/cases/_schema.ts` · `content/cases/chest-pain-55m-ed.yaml` ·
`src/ai/prompts/{patient-system,examiner-system,examiner-tool-schema}.ts` ·
`src/lib/anthropic.ts` · `src/app/api/{patient/stream,examiner/score}/route.ts` ·
`src/app/(app)/stations/[id]/station-runner.tsx`

## Verification Plan
1. **W1 smoke:** sign in → station → 3 messages → streaming + transcript persisted + timer counts down.
2. **W2 integration:** end → examiner ≤30s → scorecard with non-null %, ≥8 sections, coaching tips.
3. **W4 consistency:** `pnpm eval-examiner` → σ<4% per case before alpha.
4. **Playwright e2e:** sign-in → browse → start → turns → end → scorecard.
5. **Cost:** Helicone ≤ AU$0.05 (Haiku) / ≤ AU$0.25 (Sonnet) per attempt.

## Open Decisions (flagged for later)
| Decision | MVP default | Revisit |
|---|---|---|
| BYO key encryption | Env-encrypted at rest | Before public launch |
| Per-uni rubrics | Generic AU v1 | Phase 2 |
| Stripe tiers | No payments | Week 5 post-alpha |
| ATSI-protagonist cases | Deferred | When cultural reviewer engaged |
| Domain `.com.au` vs `.com` | Register both, `.com.au` primary | Before launch |
| Examiner thinking budget | 4000 tokens | From eval results |

> **Delivered:** full foundation (schema, AI layer, station runner, scorecard, dashboard,
> 2 cases), squash-merged to `main` as PR #1.

---

# Plan 2 — GitHub Actions CI + Vercel deploy + merge PR #1 ✅

**Context.** MVP on a draft PR with no CI/deploy. The build succeeds with dummy Clerk keys
(DB/AI optional + lazy-init), so CI runs green with no secrets.

**Approach.** `ci.yml` (typecheck + build, dummy keys — the gating check) · `deploy.yml`
(Vercel deploy **gated behind `ENABLE_VERCEL_DEPLOY`** so it skips cleanly until opted in) ·
`DEPLOYMENT.md`. Push → CI green → mark ready → **squash-merge to `main`** → confirm main CI
green + deploy skipped.

> **Delivered:** CI green on PR #1, squash-merged; deploy correctly skipped. (Actions later
> hit an account quota block — external — now cleared.)

---

# Plan 3 — Live local demo (keyless mock AI + recorded walkthrough) ✅

**Context.** The user wanted to *see* it working, but the sandbox has no keys/DB and can't
expose a port. Postgres + Playwright were available.

**Decisions.** Build `MOCK_AI` now, structured so a real key later flips to Claude with no
code change · deliver as screenshots + a short video · all demo code gated behind env flags
(prod unchanged).

**Steps.** Local Postgres + `.env.local` · **db driver branch** (node-postgres for local,
Neon HTTP for prod) · **demo auth bypass** (middleware skip + stub user + conditional Clerk
UI) · **mock AI** (scripted patient from clinical facts + rubric-shaped score) · `pnpm dev`
+ Playwright walkthrough → media.

> **Delivered:** keyless run + a 28s walkthrough (mp4/gif) + screenshots, showing the real
> app + AI patient end-to-end.

---

# Plan 4 — Expand the OSCE case library (2 → 8) ✅

**Context.** Only 2 cases existed; a real tool needs breadth. Pure content, no code changes.

**Approach.** 6 new cases across systems, each with persona, ICE, hidden agenda, red flags,
differentials, AU context: `asthma-23f-ed` · `rif-pain-19m-ed` · `polyuria-54m-gp` ·
`low-mood-29f-gp` (safe risk assessment) · `renal-colic-38m-ed` · `falls-79f-gp`. Seed,
verify all 8 render + one runs end-to-end.

> **Delivered:** 8 cases across 8 systems, seeded and verified; asthma case captured running
> end-to-end.

---

# Plan 5 — Turnkey hosted demo (Vercel + Neon, self-seeding) ✅

**Context.** The user chose a **shareable hosted URL**. The sandbox can't reach Neon/Vercel,
so make the repo **deploy-itself**.

**Approach.** `vercel.json` build runs `db:migrate && seed:cases && build` → DB
**self-initialises** on deploy (idempotent) · `DEPLOY_DEMO.md` no-coding guide (free Neon +
Vercel, 6 env vars, deploy) · how to switch on real Claude later. Verified the build sequence
green locally; merged to `main`.

> **Delivered:** repo is turnkey-deployable; user mid-deploy (Neon created, Vercel connected).
> Remaining user step: disable Vercel **Deployment Protection** to make the link public.

---

# Cross-cutting follow-ups & decisions

- **Security:** upgraded Next.js `15.1.4 → 15.5.19` (cleared CVE-2025-66478 + Clerk peer
  requirement); reconciled with Vercel's auto-security PR.
- **Docs:** added `PROJECT_OVERVIEW.md` (business model, architecture, decisions, RAID,
  strategy & system-design playbook, why Vercel + Neon).
- **Git workflow convention (latest):** `main` stays stable (never commit directly); all work
  on a single long-lived dev branch (`claude/upbeat-bell-Jt4dU`) kept synced to `main`; and
  **always prompt the user before merging dev → `main`** (never auto-merge). Recorded in
  `CLAUDE.md`.

*All plans were approved via plan-mode and executed. Status reflects the codebase on `main`.*
