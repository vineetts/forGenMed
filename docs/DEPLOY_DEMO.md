# Deploy a shareable demo (no coding required)

This gets forGenMed running on a public URL you can open on any phone or
laptop and share with students. It runs in **demo mode**: no login, and a
**mock AI patient/examiner** so it needs no API keys. (You can switch on the
real Claude AI later — see the end.)

You'll use two free services: **Vercel** (hosting) and **Neon** (database).
The app sets up and seeds its own database on deploy, so there are no
commands to run — just clicks and copy-paste.

Total time: ~10 minutes.

---

## Step 1 — Create a free database (Neon)

1. Go to **https://neon.tech** and sign up (the free plan is plenty).
2. Create a new project (any name, e.g. `forgenmed`). Pick a region near you
   (e.g. *Sydney*).
3. On the project dashboard, find the **connection string** — it looks like:
   ```
   postgresql://USER:PASSWORD@ep-xxxx-pooler.ap-southeast-2.aws.neon.tech/neondb?sslmode=require
   ```
4. Copy it. You'll paste it into Vercel in Step 2.

*(Alternative: in Step 2 you can instead add Vercel's built-in Postgres from
the Storage tab — it's Neon under the hood and sets the database URL for you.
If you do that, just make sure a variable named `DATABASE_URL` holds the
connection string.)*

---

## Step 2 — Deploy to Vercel

1. Go to **https://vercel.com** and sign up with your **GitHub** account.
2. Click **Add New… → Project**, and **Import** the `forGenMed` repository.
3. Before clicking Deploy, open **Environment Variables** and add these
   (Name → Value). Add each one to **Production, Preview and Development**:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | *(paste your Neon connection string from Step 1)* |
   | `DEMO_MODE` | `true` |
   | `NEXT_PUBLIC_DEMO_MODE` | `true` |
   | `MOCK_AI` | `true` |
   | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `pk_test_Y2xlcmsuaW5jbHVkZWQua2F0eWRpZC04Mi5sY2wuZGV2JA` |
   | `CLERK_SECRET_KEY` | `sk_test_demo_only` |

   *(The two Clerk values are harmless placeholders — demo mode bypasses
   login entirely. They just keep the build happy.)*

4. Click **Deploy**. The first build runs the database migrations and loads
   the OSCE cases automatically (you'll see `db:migrate` and `seed:cases` in
   the build log), then builds the app.
5. When it finishes, click the URL Vercel gives you (e.g.
   `https://for-gen-med.vercel.app`). That's your live demo — share it freely.

After it's live, you can set `NEXT_PUBLIC_APP_URL` to that final URL and
redeploy (optional, just makes link previews nicer).

---

## What you'll be able to do

<!-- CR4-DEPLOY | see DECISION_LEDGER CR4 | 2026-07-05 -->
- Browse the case library — currently the **one complete flagship station**
  (Aboriginal Health / ARF), per the flagship-first content strategy (CR3);
  follow-on cases are cheap YAML additions once the loop is proven.
- Open the station, read the door note, and walk **every declared phase**:
  take a history from the simulated patient, review the revealed examination
  findings, then answer the examiner's clinical-reasoning and management
  probes.
- Finish the station and get an examiner scorecard: section marks on the UWA
  7-point scale, Empathy + Global scores, must-pass gate outcomes, coaching
  tips and the model-answer worked example.

---

## Optional — switch on the *real* Claude AI

The mock AI is scripted. To make the patient genuinely conversational and the
examiner reason from scratch:

1. Get an API key from **https://console.anthropic.com**.
2. In Vercel → your project → **Settings → Environment Variables**:
   - Add `ANTHROPIC_API_KEY` = *your key*
   - Change `MOCK_AI` to `false`
3. **Redeploy** (Vercel → Deployments → ⋯ → Redeploy).

Now every patient reply and every score comes from Claude. Cost targets are
≤ ~AU$0.05 (patient) / ≤ ~AU$0.25 (examiner) per attempt (REQUIREMENTS
NFR-COST-02; re-measured at pre-alpha per BD-13). The models are set via
`PATIENT_MODEL` / `EXAMINER_MODEL` (defaults: Haiku patient, Sonnet examiner).
<!-- CR4-DEPLOY | see DECISION_LEDGER CR4 | 2026-07-05 -->

---

## Troubleshooting

- **Build fails on `db:migrate`** → `DATABASE_URL` is missing or wrong. Re-check
  the Neon connection string (it must end with `?sslmode=require`).
- **Pages load but show no cases** → the seed step didn't run; open the Vercel
  build log and confirm `seed:cases` printed "Seeded 1 case(s)". Redeploy.
- **A login screen appears** → `NEXT_PUBLIC_DEMO_MODE` isn't set to `true` for
  the environment you're viewing. Add it and redeploy.
