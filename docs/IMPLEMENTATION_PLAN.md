# forGenMed — OSCE Prep Platform: Implementation Plan

> This is the detailed implementation plan **accepted at the start of the build**
> (the foundational MVP plan). Preserved verbatim for the record. For the
> condensed log of *all* plans see [`PROJECT_PLANS.md`](./PROJECT_PLANS.md); for
> the current system reference see [`PROJECT_OVERVIEW.md`](./PROJECT_OVERVIEW.md).

## Context

Australian medical students have limited access to quality, repeatable OSCE practice
between scheduled hospital sessions. Geekymedics and emedici are popular internationally
but lack Australian context (Medicare, PBS, ATSI cultural safety, AU clinical
vernacular). This platform will offer AI-driven simulated patient interactions,
rubric-based scoring, and coaching — initially for history-taking stations — giving
students on-demand practice with immediate, detailed feedback. The clinician-owner will
supply curated case content; the platform delivers it interactively.

---

## MVP Vision: Narrow and Deep

**One station type. One polished, trust-worthy experience.**

> Sign in → browse curated history-taking cases → open a station → read the door note →
> talk to an AI patient (chat) → end the station → receive a scored, section-by-section
> examiner report with coaching tips → see your weak areas on a dashboard.

**15 hand-authored cases at launch.** All with Australian context (PBS meds, bulk
billing, ED not ER, etc.) and ATSI cultural safety considerations woven into the social
history prompt structure.

---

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
| Proxy / Observability | **Helicone** as Anthropic proxy | Per-user cost tracking, prompt replay, cache analytics — essential when iterating prompts. |
| Forms | **React Hook Form + Zod** | Validation throughout. Zod also drives the examiner tool schema. |
| Error tracking | **Sentry** | |
| Hosting | **Vercel** + **Neon** | Both have generous free tiers. Single bill at MVP scale. |
| Package manager | **pnpm** | |

---

## AI Model Strategy (3-tier)

The platform is model-agnostic from day 1:

| Tier | Patient Sim | Examiner | Target User |
|---|---|---|---|
| **Free (default)** | `claude-haiku-4-5` | `claude-haiku-4-5` | Students on free plan, demos, casual use |
| **Premium (platform sub)** | `claude-sonnet-4-6` | `claude-sonnet-4-6` | Paid subscribers wanting highest-quality scoring |
| **BYO API key** | User's own Anthropic key, model of their choice | same | Power users / institutions |

BYO key is stored encrypted per-user, never logged. A `model_config` field on the
`users` table drives selection at runtime. Prompt-caching strategy must work across
models — use the same cache-friendly prompt structure regardless of model.

---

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
  user_progress_snapshots
```

---

## Data Model (Drizzle schema)

**Key tables:**

```
users            id, clerk_id, email, university?, year_of_study?, model_config (jsonb), created_at
cases            id, slug, title, system (enum), difficulty (enum), patient_profile (jsonb),
                 clinical_facts (jsonb), red_flags (jsonb), differentials (jsonb),
                 australian_context (jsonb), source_yaml_hash, status (enum: draft|published)
stations         id, case_id→cases, station_type (enum: history_taking), door_note,
                 time_limit_seconds (480), rubric_id→rubrics
rubrics          id, name, version, station_type, schema (jsonb), is_default
attempts         id, user_id→users, station_id→stations, started_at, ended_at, completed,
                 time_used_seconds, transcript (jsonb [{role,content,ts}]),
                 patient_model, patient_system_prompt_hash
scores           id, attempt_id→attempts (unique), rubric_id, overall_percent,
                 global_rating (enum: clear_fail|borderline|pass|good|excellent),
                 section_scores (jsonb), communication (jsonb), coaching_tips (text[]),
                 examiner_model, examiner_raw_response (jsonb)
score_feedback   id, score_id, rating (enum: fair|unfair), comment, created_at
```

**Rubric JSONB schema:** Flexible sections with `id`, `label`, `weight`, optional
`must_pass: true`, and `criteria[]` each with `{ id, label, points }`. Supports weighted
scoring, must-pass gates (Australian OSCEs use these), and criterion-level feedback. The
history-taking rubric covers: Introduction, HPC (SOCRATES), Red flags, PMHx, Medications
& Allergies, FHx, SHx (incl. cultural/ATSI status, occupation, substances), ICE, Systems
review, Closing, Communication skills.

---

## Case Authoring: YAML in Git

Cases are authored as `.yaml` files in `/content/cases/` — not in a DB admin UI. This
lets the clinician author, review in PRs, and revert. A seed script parses YAML →
Postgres. Admin UI comes in Phase 2 when a second clinician contributes.

**Example YAML shape:**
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
    55, has presented with central chest pain for 1 hour. Take a focused
    history. You have 8 minutes.
patient:
  name: John Papadopoulos
  age: 55
  gender: male
  occupation: Truck driver
  suburb: Bankstown, NSW
  affect: anxious but cooperative
  ice:
    ideas: "Thinks it's reflux from his kebab last night"
    concerns: "Worried because his dad died of a heart attack at 58"
    expectations: "Wants reassurance and to go home for his shift"
clinical:
  hpc: { site: Central chest, onset: "1hr ago, loading the truck", character: "Heavy, crushing",
         radiation: "Left arm and jaw", associated: [sweating, nausea, mild SOB],
         timing: Constant, exacerbating: Exertional, severity: 8/10 }
  pmhx: [hypertension, hypercholesterolaemia]
  drugs:
    - { name: "Karvea (irbesartan)", dose: "150mg daily" }
    - { name: "Lipitor (atorvastatin)", dose: "20mg nocte" }
  allergies: ["NKDA"]
  fhx: "Father MI age 58, mother T2DM"
  shx: { smoking: "30 pack-year, current", alcohol: "2 std drinks/day",
         occupation: truck driver, atsi: not_identified }
red_flags: [radiation_jaw_arm, diaphoresis, exertional, fhx_premature_cad]
differentials:
  - { dx: "Acute coronary syndrome", likelihood: high }
  - { dx: "Aortic dissection", likelihood: medium }
  - { dx: "GORD", likelihood: low, why: "Patient's idea, doesn't fit exertional pattern" }
hidden_agenda: "Downplaying severity — worried about losing his shift bonus"
```

---

## AI Prompting Strategy

### Patient simulator (cached system prompt, 5 blocks)

All blocks 1–5 use `cache_control: { type: "ephemeral" }` — cached after first turn,
cutting subsequent costs ~70%.

1. **Role + character rules:** Never break character, never reveal AI status, never leak
   rubric or diagnosis, never give unasked clinical info.
2. **Persona:** Name, demographics, occupation, register (lay), affect, ICE. Match
   education level in language.
3. **Clinical ground truth:** Full HPC, PMHx, drugs, allergies, FHx, SHx. Rule: *only
   volunteer info when directly asked. Open questions → 1-3 sentences. Closed questions →
   brief. Medical jargon from student → patient confusion.*
4. **Australian context:** GP (not PCP), ED (not ER), Karvea not Avapro, Medicare bulk
   billing, AUD, suburb names. ATSI social-history framing included in all cases.
5. **Style:** Speak naturally, hesitations, tangents if not redirected, show personality.

Student input wrapped in `<student_utterance>...</student_utterance>` tags — hard
anti-injection guard.

### Examiner (single call with tool_use)

- Forces `submit_score` tool with a Zod-derived JSON schema (structured-output guarantee).
- Extended thinking enabled (`budget_tokens: 4000`) on Sonnet for best rubric adherence.
- Inputs: case ground truth + full rubric JSON + transcript with turn numbers.
- Instruction emphasis: cite verbatim turn number per criterion HIT/PARTIAL/MISS;
  calibrate to a junior student; coaching tips specific, not generic.
- Persist `examiner_raw_response` always for offline re-scoring after prompt changes.
- **Consistency target:** σ < 4 percentage points across N=5 reruns of the same transcript
  (evaluated in Week 4).

---

## Folder Structure

```
forGenMed/
├── content/cases/               # YAML cases (clinician edits here)
│   ├── _schema.ts               # Zod validation for case YAML
│   └── chest-pain-55m-ed.yaml
├── scripts/
│   ├── seed-cases.ts            # YAML → Postgres upsert
│   └── eval-examiner.ts         # offline consistency test harness
├── drizzle/
│   ├── schema.ts
│   └── migrations/
├── middleware.ts                # Clerk auth guard
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx             # Marketing / landing (signed-out)
│   │   ├── (app)/               # Auth-gated group
│   │   │   ├── dashboard/page.tsx
│   │   │   ├── cases/page.tsx + [slug]/page.tsx
│   │   │   ├── stations/[id]/   # the live station runner (RSC shell + client island)
│   │   │   └── attempts/page.tsx + [id]/page.tsx   # history + scorecard
│   │   └── api/
│   │       ├── patient/stream/route.ts
│   │       ├── examiner/score/route.ts
│   │       └── webhooks/clerk/route.ts
│   ├── components/ui/           # shadcn primitives + scorecard, timer, chat
│   ├── lib/                     # db, anthropic client, auth, env, utils
│   ├── ai/
│   │   ├── prompts/             # patient-system, examiner-system, tool schema, shared
│   │   ├── patient.ts, examiner.ts
│   │   └── eval/                # golden transcripts + consistency tests
│   ├── actions/                # start/end attempt server actions
│   └── server/                 # cases, attempts, scores queries
└── e2e/                         # Playwright core-flow test
```

---

## Phased Build Order

### Week 0 — Foundation (2 days)
Scaffold (TS strict, Tailwind, shadcn); Neon DB + Drizzle schema + first migration; Clerk
+ middleware; `lib/anthropic.ts` (Helicone proxy, model-config passthrough); Sentry +
analytics. **Deliverable:** hello-world deployed to Vercel behind Clerk.

### Week 1 — The Patient (core wow demo)
Case YAML schema + 1 hand-authored case; `seed-cases.ts`; `patient-system.ts` with prompt
caching; `/api/patient/stream` (streamText, persist on finish); `station-runner.tsx`
(useChat, streaming bubbles, typing indicator); `station-timer.tsx`; door note + start/end
controls. **Deliverable:** talk to a credible AU patient with a working timer. Polish until
genuinely impressive.

### Week 2 — The Examiner (core value)
`examiner-system.ts` + Zod tool schema; `/api/examiner/score` with extended thinking, Zod
validation, persist; scorecard page (section accordions, global rating, missed items,
coaching, differentials); wire "end station"; +4 cases. **Deliverable:** full loop on 5 cases.

### Week 3 — Browse, Dashboard, Polish
Cases browser with filters; attempts history; dashboard with weak-area summary; mobile
responsive station runner; empty states/skeletons/error boundaries; +10 cases (15 total);
marketing landing. **Deliverable:** shareable to a med-student Discord for feedback.

### Week 4 — Reliability + Closed Alpha
Golden transcripts (3 excellent / 3 borderline / 3 fail per case); `eval-examiner.ts` (N=5
reruns, target σ < 4%); anti-injection tests; onboarding email; "was this fair?" feedback
widget; invite 10–20 students. **Deliverable:** trustable scoring + real users.

### Week 5+ — Iterate on signal
Voice mode (Web Speech → Deepgram/ElevenLabs); AI-assisted case drafter (Haiku); per-uni
rubric overrides; examination station type; Stripe; OSCE circuit mode; ATSI-protagonist
cases (pending cultural reviewer).

---

## Critical Files to Create

```
drizzle/schema.ts                          # all tables
content/cases/_schema.ts                   # Zod schema for case YAML
content/cases/chest-pain-55m-ed.yaml       # first case
src/ai/prompts/patient-system.ts           # patient system prompt builder
src/ai/prompts/examiner-system.ts          # examiner system prompt builder
src/ai/prompts/examiner-tool-schema.ts     # Zod → JSON schema for submit_score
src/lib/anthropic.ts                       # model-config-aware Anthropic SDK client
src/app/api/patient/stream/route.ts        # patient stream handler
src/app/api/examiner/score/route.ts        # examiner scoring handler
src/app/(app)/stations/[id]/station-runner.tsx  # main client component
```

---

## Verification Plan (end-to-end)

1. **Week 1 smoke test:** Sign in → open a seeded case → start → send 3 messages → confirm
   streaming responses, transcript rows written, timer counts down.
2. **Week 2 integration:** End station → examiner completes within ~30s → scorecard renders
   with non-null `overall_percent`, ≥8 sections scored, coaching tips non-empty.
3. **Week 4 consistency:** `pnpm eval-examiner` across cases × transcripts × 5 reruns →
   σ per case; all pass σ < 4% before closed alpha.
4. **Playwright e2e:** `core-flow.spec.ts` automates sign-in → browse → start → turns →
   end → scorecard loads.
5. **Cost check:** Helicone shows per-attempt cost ≤ AU$0.05 (Haiku) / ≤ AU$0.25 (Sonnet).

---

## Open Decisions (Flagged for Later)

| Decision | Default in MVP | Revisit when |
|---|---|---|
| BYO API key storage encryption | Env-encrypted at rest in Neon | Before public launch |
| University rubric variants | Generic AU rubric v1 | Phase 2 (user supplies content) |
| Stripe pricing tiers | No payments in MVP | Week 5 after alpha validates value |
| ATSI-protagonist cases | Deferred until cultural reviewer engaged | Phase 2 |
| Domain: `.com.au` vs `.com` | Register both; `.com.au` primary | Before launch |
| Examiner extended-thinking budget | 4000 tokens | Tune from eval-harness results |

---

*This plan was accepted via plan-mode at the start of the build and executed. The codebase
on `main` reflects it (with pragmatic refinements noted in `PROJECT_PLANS.md` and
`PROJECT_OVERVIEW.md` — e.g. mock-AI demo mode, node-postgres local driver, and the
turnkey self-seeding Vercel deploy added during the build).*
