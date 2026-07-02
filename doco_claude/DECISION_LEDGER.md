# forGenMed — Decision Ledger

**Purpose:** Sort every decision made into three tiers so it's unmistakable what the MVP
actually contains. **The rule:** only 🟢 items consume build time. 🔵 and ⚪ exist to protect
options and inform people — they add *zero* work to the MVP.

**Last updated:** 2026-07-01

---

## 🟢 MVP — BUILD NOW (the 1–3 month product for 5–10 UWA students)

This is the *entire* scope of what gets built. If it's not here, it's not in the MVP.

| # | Decision | What it means for the build |
|---|---|---|
| M1 | **History phase first** (Fork T1) | v1.0 = the history phase of real UWA integrated stations. Ex/Ix/Mx phases come later (v1.1–1.3), not now. |
| M2 | **Integrated station, phased** | Real UWA cases, lit up phase-by-phase — never truncated or approximated. v1.0 ships just the Hx phase. |
| M3 | **Split AI config** (Fork T2) | Haiku patient + Sonnet examiner + prompt caching. ~8–14¢/attempt. |
| M4 | **UWA rubric, exact, as DATA** (Fork 6-refined) | UWA's 7-point scale / weights / ES / GS / gates live in the JSONB rubric schema. **Not** hardcoded into scoring logic. UWA-only; no multi-tenancy, no per-uni config UI. |
| M5 | **Student fairness feedback** (Fork 7) | The existing `score_feedback` (fair/unfair + comment) prompt after each attempt. That's the MVP trust signal. |
| M6 | **Free to students** (Fork 1) | No payments, no Stripe, no pricing. Free for the alpha. |
| M7 | **Alpha cohort** | 5–10 UWA final-years, unlimited open-ended use, allowlist login (Clerk). |
| M8 | **Build B is the spine** | Vercel + Neon + real Claude. One codebase, three envs (local mock → preview → prod). Static Build A retired. |
| M9 | **Server-side data capture** | Attempts, transcripts, scores, timings persisted (already in schema). |
| M10 | **Regulatory + privacy minimum** | Disclaimer on every case; closed-beta Terms/Privacy; no real PII to LLM; zero-retention on. |
| M11 | **Finish the deploy** | Disable Vercel Deployment Protection; confirm live Sonnet examiner (not mock). *The literal blocker to starting.* |

**Success metric (Fork T3):** student-perceived value **and** FR/NFR clarity, equally weighted.
Reviewed after ~50 completed attempts.

**➡️ Is this bloated?** No. It's one station type, one university, one cohort, free, with the
AI loop and data capture. Everything else is walled off below.

---

## 🔵 DIRECTION — DECIDED, but NOT built now

Long-term calls. They exist to (a) protect MVP one-way doors and (b) tell the story in the
"inform people" doc. **None of these add MVP work.**

| # | Decision | Why it's recorded now (not built) |
|---|---|---|
| D1 | **Who-pays = free→B2B sequence** (Fork 1, Option C) | Free-to-student now; convert UWA to institutional later. The MVP *is* step 1 of this — no extra work. |
| D2 | **Positioning = narrow & deep** (Fork 8, Option A) | Own the "AI-in-the-loop UWA-exact examiner" axis; never chase eMedici's breadth. Shapes what we *don't* build — a scope *protector*, not scope *adder*. |
| D3 | **B2B conversion = champion + data + cost** (Fork 3) | Near-term *non-build* action: identify/cultivate the UWA champion (likely already a thread — someone provided the rubrics). |
| D4 | **Rubric kept as data** (Fork 6) | The one place a long-term call touched the MVP — and it *saved* effort by reusing existing JSONB, while keeping multi-uni possible later. |

---

## ⚪ DEFERRED — not even decided yet (explicitly parked)

Not now, not decided, deliberately. Listed so they're not forgotten and not accidentally built.

| # | Parked item | Revisit when |
|---|---|---|
| P1 | Examination / Investigation / Management phases (v1.1–1.3) | After v1.0 Hx ships and students use it |
| P2 | B2B deal shape (per-student / site / assessment-usage) — **left open** (Fork 2) | Real UWA conversation exists |
| P3 | Examiner expert gold-standard validation (Fork 7 Option B) | Pre-B2B pitch, when you need a defensible accuracy number |
| P4 | Multi-tenancy / per-uni config / other universities | After first UWA B2B deal |
| P5 | Group role-play mode (with AI examiner) | After full integrated stations |
| P6 | Payments/Stripe, pricing | If/when B2C monetisation is ever chosen |
| P7 | Multi-attempt history/trends, progress dashboard, mobile | Post-MVP polish |
| P8 | Deploy-doc merge (DEPLOYMENT + DEPLOY_DEMO) | Housekeeping, anytime |

---

## The one guardrail that keeps this safe

> **Only 🟢 consumes build time. 🔵 and ⚪ are recorded, not resourced.**
> If something new comes up, it goes in a bucket *before* it goes in the build.
> Anything that would move an item from ⚪/🔵 into 🟢 is a deliberate scope change — decided,
> not drifted into.

This is the anti-scope-creep contract. The MVP is M1–M11. Full stop.
