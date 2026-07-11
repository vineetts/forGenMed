# forGenMed

An AI-in-the-loop OSCE practice platform tailored to **UWA (University of Western Australia)**
medical students. A student consults an AI patient and is marked by an AI examiner against UWA's
exact rubric — end-to-end across a full station, not a history-only slice.

> **Docs are the source of truth.** This README is a developer quick-start. For product direction,
> requirements, and technical design, read [`CLAUDE.md`](./CLAUDE.md) (the map) and
> [`docs/DECISION_LEDGER.md`](./docs/DECISION_LEDGER.md) (the authoritative decision record) first.

## What it does

- **One complete flagship station, run end-to-end.** The seeded case (Aboriginal Health / acute
  rheumatic fever) walks every phase it declares — **History → examination findings → Clinical
  reasoning → Management** — in one timed encounter, not a truncated slice.
- **AI patient (Haiku)** for the history phase: stays in character, volunteers only what a real
  patient would, reveals the rest only when asked the right question, never names the diagnosis.
- **Scripted examiner probes** for the reasoning/management phases: the case's authored questions
  are presented in turn, the student's free-text answers are captured and later marked.
- **AI examiner (Sonnet)** scores the *entire* transcript in one call against the **exact UWA
  7-point rubric** — PD·D·P·BE·ME·AE·E — per criterion, with an independent section-overall
  judgement, an inferred Empathy mark, a 0–6 Global Score, and must-pass critical-error gates.
  Every judgement cites the transcript turn it's based on.
- **Debrief**: section-by-section marks, coaching tips, the model-answer worked example, and a
  fairness pulse (`score_feedback`) so students can flag a mark as unfair.
- **Training log**: practice streak, form trend, best score, and per-section skill growth —
  computed from real attempts, never invented marks (see `src/lib/stats.ts`).
- **Rubric as data, not code.** The entire UWA mark sheet — sections, weights, criteria, cues,
  Empathy, Global Score, gates — lives in the case's JSONB, never hardcoded in scoring logic.
  Adding another case, or eventually another university, is authoring, not engineering.

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) + TypeScript + React 19 |
| Styling | Tailwind CSS + shadcn-style primitives, dark-mode-default theme (`next-themes`) |
| Database | Postgres (Neon in prod; any local Postgres in dev) + Drizzle ORM |
| Auth | Clerk, with an allowlist gate for the closed alpha (`DEMO_MODE` bypass for local/demo) |
| AI | Anthropic Claude — **Haiku for the patient, Sonnet for the examiner** — behind a
| | `managed \| byo` key-source seam (`src/lib/key-source.ts`); managed key is the default |
| Hosting | Vercel (app, self-seeding on deploy) + Neon (db) |

## Getting started

### 1. Prereqs
- Node 20+ and pnpm 9+
- A Postgres database — [Neon](https://neon.tech) for hosted, or any local Postgres for dev
- Optional for real AI: an [Anthropic API key](https://console.anthropic.com) — see the mock mode
  below if you don't want to provide one yet
- Optional for real auth: a [Clerk](https://clerk.com) application — see `DEMO_MODE` below to skip
  this locally

### 2. Install and configure

```bash
pnpm install
cp .env.example .env.local
```

Two independent env-gated modes make local dev and safe demos possible with **no external keys**:

- `MOCK_AI="true"` — scripted patient + examiner, no `ANTHROPIC_API_KEY` needed, zero AI cost.
- `DEMO_MODE="true"` + `NEXT_PUBLIC_DEMO_MODE="true"` — bypasses Clerk with a seeded stub student,
  no Clerk keys needed.

Set both for a fully keyless local run. Unset them (and provide real keys) for production
behaviour — see `.env.example` for every variable and what it does.

### 3. Set up the database

```bash
pnpm db:migrate      # apply migrations
pnpm seed:cases      # load content/cases/*/case.yaml into Postgres (idempotent)
```

### 4. Run it

```bash
pnpm dev
```

Open http://localhost:3000. In `DEMO_MODE` you're logged in automatically; otherwise sign in via
Clerk (and see `ALLOWLIST_EMAILS` in `.env.example` if you're gating access).

### 5. Verify

```bash
pnpm typecheck && pnpm build   # what CI runs on every push/PR
pnpm test:unit                 # unit + integration suites (scoring math, phase machine,
                                #   examiner pipeline, key-source seam, flagship content, stats)
pnpm e2e:acceptance             # Playwright walkthrough of the full station (mock mode by default;
                                #   set BASE_URL to point at a live deployment)
```

## Project layout

```
docs/                          # the actual source of truth — read before building
  DECISION_LEDGER.md           # authoritative change record (CRs + build-time decisions)
  OVERVIEW.md, REQUIREMENTS.md, ROADMAP.md, DESIGN.md, CASE_FORMAT.md, TEST_SPEC.md
content/cases/                 # YAML-authored OSCE cases (clinician edits these)
  _schema.ts                   # Zod schema for case YAML — the CASE_FORMAT.md contract
  uwa-abhealth-arf/case.yaml   # the seeded flagship station
drizzle/
  schema.ts                    # all DB tables + the shared JSONB shapes (rubric, scores, ...)
  migrations/                  # forward-only, additive
scripts/
  seed-cases.ts                # YAML → Postgres, fail-loud, idempotent by content hash
  test-*.ts                    # unit/integration suites run by `pnpm test:unit`
  acceptance-gate.mjs           # Playwright walkthrough of the full flagship station
src/
  app/
    page.tsx                   # marketing landing
    (app)/                     # auth-gated: dashboard, cases, stations/.../run/..., attempts
    (marketing)/about/
    api/patient/stream/        # streaming patient responses (Hx phase only)
  actions/                     # server actions: start/advance/submit-answer/finish/feedback
  ai/
    patient.ts, examiner.ts    # Claude orchestration
    prompts/                   # system prompts + the submit_score tool schema
    mock.ts                    # keyless scripted patient + examiner (MOCK_AI)
  lib/                         # db, auth, anthropic client + key-source seam, scoring math, stats, env
  server/                      # data fetchers (cases, attempts, the phase state machine)
  components/                  # theme toggle/provider, pending-button, ui/ primitives
```

## Authoring new cases

A case is one YAML file: `content/cases/<id>/case.yaml`, validated against
`content/cases/_schema.ts`. Re-run `pnpm seed:cases` to upsert. Full field-by-field guidance and a
worked example live in [`docs/CASE_FORMAT.md`](./docs/CASE_FORMAT.md); in short, a case declares:

- `station_phases` — which phases this case runs, in order (e.g. `[Hx, CR, Mx]`).
- `patient` — persona, `opening_line`, `volunteered` facts, `if_asked` facts (topic-keyed),
  `never_reveal_unprompted` guards. This split is what makes the sim behave like a real OSCE
  patient instead of handing over the diagnosis.
- `examiner.questions` — the scripted probes for non-Hx phases, each tagged with the `phase` it
  belongs to and a `model` answer used as the marking key.
- `progression_cards` — findings revealed mid-station (e.g. examination findings after history).
- `rubric` — the exact UWA mark-sheet structure as data: sections with weights/criteria/cues,
  Empathy, Global Score, and optional must-pass `gates`. Never hardcoded in scoring logic.
- `model_answer` — the worked-example shown on the debrief.

## How the AI works

**Patient (`src/ai/patient.ts`)** — Haiku, streaming. Builds a cache-friendly system prompt from
the case's `patient` block (role rules, persona, volunteered/if-asked facts, never-reveal guards)
and wraps every student utterance to guard against prompt injection. Only active in the Hx phase.

**Examiner (`src/ai/examiner.ts`)** — Sonnet, one call at the end of the station over the full
multi-phase transcript. Calls the `submit_score` tool (extended thinking is on, which is
incompatible with *forcing* tool choice, so the contract is enforced via `tool_choice: auto` plus
Zod + semantic validation and one error-fed retry). Scores every phase the student actually
reached, citing transcript turns for each judgement. Student free-text is delimited in the prompt
so transcript content can't be read as instructions.

**Key source (`src/lib/key-source.ts`)** — both AI calls resolve their Anthropic key through a
`managed | byo` seam (managed is the default and the only path a student needs; see
`docs/DESIGN.md` §5).

**Mock mode (`src/ai/mock.ts`)** — when `MOCK_AI=true`, both the patient and examiner are
deterministic and keyless, so the full station loop (including gates) works with zero AI cost —
used for local dev, CI, and safe public demos.

## Change control

Decisions in this project are tracked, not just implemented — see
[`docs/DECISION_LEDGER.md`](./docs/DECISION_LEDGER.md) for the full change register (`CRn`) and
build-time decisions log (`BDn`), each tagged with the release milestone it needs revisiting at.
[`CLAUDE.md`](./CLAUDE.md) explains the mechanism and the project's operating rules.

## Disclaimer

Educational simulation only. Not a medical device, not diagnostic software, never a substitute for
clinical training or supervision. Cases are authored teaching scenarios — verify clinical content
against current guidelines before relying on it.
