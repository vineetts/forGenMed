# forGenMed — Plans Log

Every plan produced and approved during the build of forGenMed, in chronological
order. All five were executed and delivered. This is the "what we set out to do,
and why" companion to [`PROJECT_OVERVIEW.md`](./PROJECT_OVERVIEW.md) (the "what it
is" reference).

| # | Plan | Status |
|---|---|---|
| 1 | Initial MVP build (foundation) | ✅ delivered |
| 2 | GitHub Actions CI + Vercel deploy + merge PR #1 | ✅ delivered |
| 3 | Live local demo (keyless mock AI + recorded walkthrough) | ✅ delivered |
| 4 | Expand the OSCE case library (2 → 8 cases) | ✅ delivered |
| 5 | Turnkey hosted demo (Vercel + Neon, self-seeding) | ✅ delivered |

---

## Plan 1 — Initial MVP build (foundation) ✅

### Context
Australian medical students have limited access to repeatable, quality OSCE practice
between hospital sessions. Geeky Medics / emedici lack Australian context (Medicare,
PBS, ATSI cultural safety, AU vernacular). Build an AI-driven simulated-patient
platform with rubric-based scoring and coaching — **narrow & deep**: one station type
(history-taking), one polished end-to-end experience.

### Decisions locked with the user
- **Audience:** AU medical students (university OSCEs).
- **AI simulated patient:** core from day one (not phase 2).
- **MVP scope:** narrow & deep — history-taking only, polished AI experience.
- **AI model strategy:** cheapest-possible default, with a path to BYO key or a paid
  premium tier (3-tier: Free=Haiku, Premium=Sonnet, BYO key).
- **Rubric:** one generic AU history-taking rubric v1 (uni-specific variants later).
- **ATSI:** cultural-safety framing in all cases; defer ATSI-protagonist personas until
  a qualified reviewer signs off.

### Tech stack
Next.js 15 (App Router) + TypeScript + React 19 · Tailwind + shadcn-style primitives ·
Drizzle ORM on **Neon Postgres** · **Clerk** auth · **Anthropic Claude** (Haiku/Sonnet/
BYO) · Zod · Vercel hosting · pnpm.

### AI model strategy (3-tier)
| Tier | Patient | Examiner | User |
|---|---|---|---|
| Free | Haiku | Haiku | default |
| Premium | Sonnet | Sonnet | paid |
| BYO key | user's key/model | same | power users |
Driven by `users.modelConfig`; prompt-caching to cut per-turn cost ~70%.

### Architecture
Browser (RSC + client islands) → Next.js (Server Actions + Route Handlers, Clerk
middleware) → Drizzle/Neon Postgres + Anthropic Claude. Patient = streaming chat;
examiner = structured tool-use JSON.

### Data model
`users · cases · stations · rubrics · attempts · scores · score_feedback`. A *case* is
the station-agnostic clinical scenario (persona, ground truth, red flags, differentials,
AU context — JSONB). A *station* presents a case through a station type with a door note,
time limit, and rubric. *Attempt* stores transcript + model/prompt hash; *score* stores
the weighted-section verdict + coaching tips + raw response.

### Case authoring: YAML in git
Cases are version-controlled YAML in `content/cases/`, Zod-validated
(`content/cases/_schema.ts`), seeded via `scripts/seed-cases.ts`. Clinicians author in
their editor with PR review — no admin UI in the MVP.

### AI prompting strategy
- **Patient:** 5-block cache-friendly system prompt (role rules · persona · clinical
  ground truth · Australian context · speaking style). Anti-prompt-injection guard wraps
  student input in `<student_utterance>` tags. Streams token-by-token.
- **Examiner:** single non-streaming call with `tool_choice` forcing a `submit_score`
  tool (Zod-derived JSON schema) → guaranteed-parseable, rubric-shaped output; raw
  response persisted for offline re-scoring.

### Standard AU history-taking rubric v1
11 weighted sections (Introduction, HPC/SOCRATES, Red flags, PMHx, Meds & Allergies,
FHx, SHx, ICE, ROS, Closing, Communication) with `must_pass` gates on Introduction and
Red flags.

### Phased build order
- **Week 0** — foundation (scaffold, DB, Clerk, Anthropic client, deploy hello-world).
- **Week 1** — the patient simulator (the wow demo): case YAML, seed, streaming chat + timer.
- **Week 2** — the examiner: structured scoring + scorecard page; 5 cases.
- **Week 3** — browse, dashboard, mobile polish; 15 cases; marketing landing.
- **Week 4** — examiner reliability (eval harness, σ<4%), closed alpha.
- **Week 5+** — voice, AI-assisted authoring, uni rubrics, payments, more station types.

### Verification
Sign in → open a case → talk to the AI patient (streaming) → end → examiner scorecard
with section breakdown + coaching tips. `pnpm typecheck` and `pnpm build` green.

> **Delivered:** full app foundation (schema, AI layer, station runner, scorecard,
> dashboard, 2 seeded cases), squash-merged to `main` as PR #1.

---

## Plan 2 — GitHub Actions CI + Vercel deploy + merge PR #1 ✅

### Context
The MVP foundation was on a draft PR with no CI and no deploy pipeline. A *real* deploy
needs user-provided secrets, but the Next.js **build** succeeds with dummy Clerk keys
(DB/AI are optional + lazy-init), so CI can run green with no secrets.

### Approach
- **`.github/workflows/ci.yml`** — typecheck + build on every PR and push to `main`,
  with build-only dummy Clerk keys inlined (placeholders, not secrets). The gating check.
- **`.github/workflows/deploy.yml`** — Vercel production deploy, **gated behind a
  `ENABLE_VERCEL_DEPLOY` repo variable** so it skips cleanly (never red) until opted in.
- **`docs/DEPLOYMENT.md`** — Vercel native Git integration (recommended) vs Actions-based
  deploy, plus the real env vars to configure.
- Push → CI runs on the PR → mark ready → **squash-merge to `main`** → confirm `main` CI
  green and deploy job skipped.

> **Delivered:** CI ran green on PR #1, squash-merged to `main`; deploy job correctly
> skipped. (Note: GitHub Actions later became quota-blocked on the account — an external
> billing issue, not a code issue.)

---

## Plan 3 — Live local demo (keyless mock AI + recorded walkthrough) ✅

### Context
The user wanted to *see* the app working. It couldn't run as-is in the sandbox: no
Anthropic key, no DB, no Clerk keys; the Neon HTTP driver can't reach a local Postgres;
the sandbox can't expose a live port. Postgres 16 + Playwright/Chromium were available.

### Decisions
- **AI:** build `MOCK_AI` now, structured so adding `ANTHROPIC_API_KEY` later flips to
  real Claude with no code change.
- **Delivery:** screenshots + a short screen-recording video (no live URL possible).
- All demo-enabling code **gated behind env flags** so production behaviour is unchanged.

### Steps
1. Local Postgres (`initdb` + start) + `.env.local` with demo flags.
2. **DB driver branch** in `src/lib/db.ts` — `node-postgres` for non-Neon URLs, Neon HTTP
   otherwise; `drizzle-kit migrate` + `seed:cases`.
3. **Demo auth bypass** — `middleware.ts` skips Clerk; `getOrCreateUser()` returns a
   seeded stub user; `<ClerkProvider>` + Clerk UI made conditional on demo mode.
4. **Mock AI** — scripted patient (keyword-matched from the case's clinical facts) +
   rubric-shaped canned score, behind the existing `getAnthropic`/model seam.
5. **Run & capture** — `pnpm dev` + Playwright drives landing → cases → station → chat →
   scorecard, capturing screenshots + a context video; sent to the user.

> **Delivered:** full keyless run + a 28s walkthrough video (webm→mp4/gif) and screenshots
> showing the real app and AI patient end-to-end.

---

## Plan 4 — Expand the OSCE case library (2 → 8) ✅

### Context
Only 2 cases existed; a real OSCE tool needs breadth. Pure content — version-controlled
YAML, Zod-validated, no code changes, production untouched.

### Approach
Author 6 new cases across systems, each with persona, ICE, hidden agenda, red flags,
differentials and AU context (suburbs, PBS brand names, bulk-billing/ED):
`asthma-23f-ed` (resp) · `rif-pain-19m-ed` (gi) · `polyuria-54m-gp` (endo) ·
`low-mood-29f-gp` (psych, with a safe risk assessment) · `renal-colic-38m-ed` (renal) ·
`falls-79f-gp` (geriatric). Then `seed:cases`, verify all 8 render and one runs
end-to-end, commit + push.

> **Delivered:** 8 cases across 8 systems, seeded and verified; the asthma case captured
> running end-to-end.

---

## Plan 5 — Turnkey hosted demo (Vercel + Neon, self-seeding) ✅

### Context
The user chose a **shareable hosted URL**. The sandbox can't reach Neon/Vercel (egress
allowlist), so it can't deploy for them — instead make the repo **deploy-itself** so the
user only does two free sign-ups and pastes env vars.

### Approach
- **`vercel.json`** build command runs `db:migrate && seed:cases && build` → the database
  **self-initialises** on deploy (idempotent; safe on every redeploy and for prod too).
- **`docs/DEPLOY_DEMO.md`** — a no-coding, click-by-click guide: create a free Neon DB,
  import the repo to Vercel, paste 6 env vars (incl. demo flags + dummy Clerk keys),
  deploy. Plus how to switch on real Claude later (`ANTHROPIC_API_KEY` + `MOCK_AI=false`).
- Verified the exact build sequence (migrate → seed 8 cases → build) green locally;
  merged to `main` so Vercel deploys the demo-ready code by default.

> **Delivered:** repo is turnkey-deployable; user is mid-deploy (Neon created, Vercel
> connected). Remaining user step: disable Vercel **Deployment Protection** to make the
> link public.

---

## Cross-cutting follow-ups handled
- **Security:** upgraded Next.js `15.1.4 → 15.5.19` (cleared CVE-2025-66478 + Clerk peer
  requirement); reconciled with Vercel's auto-security PR.
- **Docs:** added `PROJECT_OVERVIEW.md` (business model, architecture, decisions, RAID,
  strategy & system-design playbook, why Vercel + Neon).

*All plans were approved via plan-mode and executed. Status reflects the codebase on
`main` today.*
