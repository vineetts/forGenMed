# forGenMed — Roadmap

**Status:** Active · Code-facing build plan · Last updated: 2026-07-01

> How and when forGenMed ships. This doc contains **only 🟢 build-now scope** plus the phased
> path to full integrated stations. Long-term direction lives in [`OVERVIEW.md`](./OVERVIEW.md)
> §7. Requirements detail in [`REQUIREMENTS.md`](./REQUIREMENTS.md).

---

## Guiding constraints (do not violate)

- **Only build 🟢 MVP scope.** Anything not listed here is deferred — see OVERVIEW §7.
- **UWA rubric = exact, expressed as DATA** (JSONB schema), never hardcoded into scoring logic.
- **AI:** Haiku patient + Sonnet examiner + prompt caching.
- **Build B spine:** one codebase, three envs (local mock → Vercel preview → production).
- **Git workflow:** `main` stays stable; work on the dev branch; **prompt before merging to
  `main`** (per CLAUDE.md).

---

## The phased path — full integrated stations, delivered incrementally

The real UWA exam is an **integrated** station (history → examination → investigation →
management in one encounter). We build the real thing, but light up its phases progressively so
a usable product ships in ~4 weeks. Cases are never truncated or approximated — each phase is
marked by that phase's exact UWA rubric section.

### 📍 v1.0 — History phase (Weeks 1–4) — the "small usable product"
**Goal:** ship to the 5–10 alpha students. This is the 1–3 month milestone.
- Student takes a focused history from the **AI patient** (Haiku) on a real UWA case.
- **AI examiner** (Sonnet) scores the transcript against the **exact UWA History-section rubric**
  (7-point scale, criteria, section overall).
- Scorecard + coaching feedback + `score_feedback` (fair/unfair) prompt.
- Allowlist login (Clerk), server-side attempt capture, disclaimer + closed-beta Terms.
- *Cases usable now (history phase):* Aboriginal Health, Rural GP, Oncology, Gen Surg, ENT,
  Anaesthetics.

### 📍 v1.1 — Examination phase (Weeks 4–7)
- After history, student states what they'd examine → system reveals findings from case data.
- Scored on the **exact UWA Examination-section rubric**.
- Unlocks exam-heavy cases (ENT Rinne/Weber, Anaesthetics airway, Gen Surg).

### 📍 v1.2 — Investigation phase (Weeks 7–10)
- Station presents an investigation at the right moment (e.g. the CT images in ED / Oncology).
- Student interprets; scored on the **Ix-section rubric**.

### 📍 v1.3 — Management / Counselling phase (Weeks 10–13) — full integrated station
- Management / counselling discussion; **Mx rubric + Empathy Score (10%) + Global Score
  (0–6, 30%) + must-pass critical-error gates.**
- **Now it's the complete UWA integrated station.** Unlocks counselling-heavy cases
  (LEAPS, Palliative).

---

## Alpha definition

- **Who:** 5–10 UWA final-year students, actively prepping for OSCEs.
- **Access:** free, unlimited, open-ended.
- **Review checkpoint:** after ~50 completed attempts across the cohort.
- **Success — two equal halves:**
  1. **Student value** — genuinely useful; would keep using / recommend; prefer it to the PDFs.
  2. **Requirements clarity** — usage surfaced enough to lock FR/NFR with confidence.
- **Examiner-trust pulse (MVP):** the `score_feedback` fair/unfair signal. (Expert
  gold-standard validation is deferred to pre-B2B.)

---

## Immediate next actions
1. Finish deploy — disable Vercel Deployment Protection; confirm live Sonnet examiner (not mock).
2. Confirm the History-section rubric encodes the exact UWA 7-point scale as data.
3. Author/adapt 5–6 UWA cases' history phase into YAML.
4. Add disclaimer + closed-beta Terms/Privacy.
5. Recruit 5–10 UWA final-years; set Clerk allowlist.

---

## Explicitly NOT in this roadmap (deferred — see OVERVIEW §7)
Group role-play mode · multi-tenancy / other universities · payments / pricing · multi-attempt
trends / progress dashboard / mobile · examiner expert-validation · specific B2B deal shape.
