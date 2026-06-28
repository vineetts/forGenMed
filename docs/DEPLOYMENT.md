# Deployment

forGenMed is a standard Next.js 15 app. CI (typecheck + build) runs on every PR
and push to `main` via [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).
This guide covers getting a **real, running** deployment.

> The app will build without real credentials, but it won't *function* until you
> provide a Postgres database (Neon), Clerk auth keys, and an Anthropic API key.
> Configure these as environment variables in your host before going live.

## Required environment variables

See [`.env.example`](../.env.example) for the full list. The essentials:

| Variable | Where to get it |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string — https://neon.tech |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk dashboard — https://clerk.com |
| `CLERK_SECRET_KEY` | Clerk dashboard |
| `ANTHROPIC_API_KEY` | Anthropic console — https://console.anthropic.com |
| `HELICONE_API_KEY` | *(optional)* Helicone, for LLM cost/observability |
| `NEXT_PUBLIC_APP_URL` | Your production URL, e.g. `https://forgenmed.com.au` |

After the database is reachable, run the migrations and seed:

```bash
pnpm db:migrate
pnpm seed:cases
```

---

## Option A — Vercel Git integration (recommended)

No GitHub secrets required. Vercel builds and deploys directly from the repo.

1. Create a project at https://vercel.com/new and import this repository.
2. Framework preset: **Next.js** (auto-detected). Build command `pnpm build`,
   install command `pnpm install`.
3. Add the environment variables above under **Settings → Environment Variables**
   (Production, Preview, Development as appropriate).
4. Deploy. Vercel will now build **preview** deployments for every PR and
   **production** deployments on every push to `main` — automatically.

This is the path most Next.js teams use and gives per-PR preview URLs for free.
With this option you can ignore `deploy.yml` entirely (CI still runs).

---

## Option B — Deploy via GitHub Actions

Use [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) if you'd
rather drive the deploy from CI. It stays **skipped** until you opt in, so it
never blocks the green check.

1. Create a Vercel project (`vercel link` locally, or via the dashboard).
2. In the GitHub repo, add **Settings → Secrets and variables → Actions**:
   - Secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
   - Variable: `ENABLE_VERCEL_DEPLOY` = `true`
3. Configure the app env vars in the **Vercel** project settings (same list as above).
4. Push to `main` — the deploy job now runs `vercel pull` → `vercel build --prod`
   → `vercel deploy --prebuilt --prod`.

`VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` come from `.vercel/project.json` after
running `vercel link`. `VERCEL_TOKEN` is created at
https://vercel.com/account/tokens.

---

## CI behaviour summary

- **`CI` workflow** — runs `pnpm typecheck` and `pnpm build` on every PR and on
  `main`. Uses dummy Clerk keys for the build (it never serves traffic), so it
  needs no secrets. This is the check that gates merges.
- **`Deploy (Vercel)` workflow** — skipped unless `ENABLE_VERCEL_DEPLOY=true`.
