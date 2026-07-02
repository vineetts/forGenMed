# forGenMed — Project Guide for Claude

AI-in-the-loop OSCE practice for **UWA medical students**: talk to an AI simulated
patient, get scored by an AI examiner against the **exact UWA rubric**.

## Doc reading order
OVERVIEW.md (direction, authoritative) → REQUIREMENTS.md (what, phase-tagged) →
ROADMAP.md (how/when) → DESIGN.md (hard-part tech design) → CASE_FORMAT.md (case schema).
HISTORY.md is a frozen log. Build ONLY 🟢 MVP scope (OVERVIEW §7).

## Git workflow — IMPORTANT, follow exactly
- **`main` is protected and stable. NEVER commit directly to `main`.**
- **All work happens on a single long-lived dev branch: `claude/upbeat-bell-Jt4dU`.**
  - Keep it synced to `main` when starting fresh work: `git fetch origin main && git reset --hard origin/main` (when the branch has no unmerged work), or rebase its commits onto `main` if it does.
  - Commit and push freely to the dev branch; open a PR for it.
- **ALWAYS prompt the user before merging the dev branch into `main`. Never auto-merge.**
  Merge only on the user's explicit approval. (Squash-merge; after merging, re-sync the dev
  branch to `main` to avoid divergence.)

## Stack (quick reference)
Next.js 15 (App Router) + TypeScript · Drizzle ORM on Neon Postgres · Clerk auth ·
Anthropic Claude (Haiku/Sonnet/BYO key). Validation with Zod.

- **Env-gated modes:** `DEMO_MODE` (bypass Clerk, stub user) · `MOCK_AI` (scripted patient +
  examiner, no API key) · DB driver auto-detects Neon (HTTP) vs local Postgres (node-postgres).
  Production behaviour is unchanged when these flags are unset.
- **Cases** are version-controlled YAML in `content/cases/` (Zod schema in
  `content/cases/_schema.ts`), seeded via `scripts/seed-cases.ts`. Add a case = add a YAML file.
- **AI seams:** `src/ai/patient.ts` (streaming patient), `src/ai/examiner.ts` (structured
  tool-use scoring), `src/ai/mock.ts` (keyless fallback), `src/lib/anthropic.ts` (model resolver).

## Run & verify
```bash
pnpm install
# DATABASE_URL = local Postgres or Neon
pnpm db:migrate && pnpm seed:cases
pnpm dev                     # http://localhost:3000
pnpm typecheck && pnpm build # checks (also what CI runs)
```
Hosted shareable demo: see [`docs/DEPLOY_DEMO.md`](docs/DEPLOY_DEMO.md). Production deploy:
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Safety / product notes
- Keep `MOCK_AI=true` for any **public, unauthenticated** demo URL — a real `ANTHROPIC_API_KEY`
  on an open URL = unbounded API cost.
- Stay on the **education** side of the line (not a regulated medical device); cases need
  clinician sign-off before real student use.
