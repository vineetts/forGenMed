# forGenMed

AI-powered OSCE practice for Australian medical students. Talk to a simulated patient, get examiner-grade feedback against a real marking rubric.

## What this MVP does

- **Curated history-taking cases** with Australian clinical context (Medicare, PBS meds, ED/GP setting).
- **AI simulated patient** that stays in character, only volunteers info when asked appropriately, and has its own ICE (Ideas, Concerns, Expectations).
- **AI examiner** that scores the transcript against a 11-section weighted rubric (introduction, HPC/SOCRATES, red flags, PMHx, drugs/allergies, FHx, SHx, ICE, ROS, closing, communication) and returns specific, transcript-referenced coaching tips.
- **Live timer** matching real OSCE conditions (default 8 min for history-taking).
- **Dashboard** with attempt history and average scores.

Designed for students at USyd, UNSW, Monash, UniMelb, UQ and other Australian med schools. University-specific rubrics are a Phase 2 add-on.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript + React 19 |
| Styling | Tailwind CSS + shadcn-style primitives |
| Database | Postgres (Neon) + Drizzle ORM |
| Auth | Clerk |
| AI | Anthropic Claude (Haiku 4.5 free tier, Sonnet 4.6 premium, BYO key supported) |
| Hosting | Vercel (app) + Neon (db) |

## Getting started

### 1. Prereqs
- Node 20+ and pnpm 9+
- A Neon Postgres database — https://neon.tech
- A Clerk application — https://clerk.com
- An Anthropic API key — https://console.anthropic.com

### 2. Install and configure

```bash
pnpm install
cp .env.example .env
# Edit .env and fill in DATABASE_URL, Clerk keys, ANTHROPIC_API_KEY
```

### 3. Set up the database

```bash
pnpm db:generate     # generate Drizzle migrations from schema
pnpm db:migrate      # apply migrations to your Neon DB
pnpm seed:cases      # seed rubrics + the example cases
```

### 4. Run the dev server

```bash
pnpm dev
```

Open http://localhost:3000, sign in, click a case, and start practising.

## Project layout

```
content/cases/                # YAML-authored OSCE cases (clinician edits these)
  _schema.ts                  # Zod schema for case YAML
  chest-pain-55m-ed.yaml      # example case
drizzle/
  schema.ts                   # all DB tables
scripts/
  seed-cases.ts               # YAML to Postgres
src/
  app/                        # Next.js routes
    (app)/                    # auth-gated
      dashboard/
      cases/, cases/[slug]/
      stations/[stationId]/run/[attemptId]/   # the live station runner
      attempts/, attempts/[id]/                # history + scorecard
    api/patient/stream/       # streaming patient responses
    api/webhooks/clerk/
  ai/
    patient.ts, examiner.ts   # Claude orchestration
    prompts/                  # system prompts + structured-output schemas
  lib/                        # db, auth, anthropic client, env, utils
  server/                     # data fetchers
  actions/                    # server actions (start/end attempt)
  components/ui/              # shadcn-style primitives
```

## Authoring new cases

Edit a new `content/cases/<slug>.yaml` file. The schema is in `content/cases/_schema.ts`. Re-run `pnpm seed:cases` to upsert into the DB.

A case includes:
- patient persona (name, age, occupation, suburb, ICE)
- clinical ground truth (HPC, PMHx, drugs, allergies, FHx, SHx, ROS)
- red flag features
- expected differentials
- optional hidden agenda (e.g. patient downplaying severity)
- Australian context (setting, bulk billing, PBS relevance)

See `chest-pain-55m-ed.yaml` for a complete example.

## How the AI works

**Patient simulator (`src/ai/patient.ts`)**
- Builds a system prompt from the case YAML in 5 cache-friendly blocks: role rules, persona, clinical ground truth, Australian context, speaking style.
- Wraps every student utterance in `<student_utterance>` tags as an anti-injection guard.
- Streams responses with Anthropic prompt caching enabled (~70% cost reduction after the first turn).

**Examiner (`src/ai/examiner.ts`)**
- Single non-streaming call with `tool_choice` forcing a `submit_score` tool — guarantees parseable JSON.
- Inputs: case ground truth + rubric + full transcript with turn numbers.
- Validates the response against the Zod schema in `examiner-tool-schema.ts`.
- Persists full raw response for offline re-scoring after prompt changes.

## Disclaimer

For educational practice only. Not medical advice, not a substitute for clinical training. Cases are illustrative — always verify with current Australian guidelines (RACGP, AMC, eTG).
