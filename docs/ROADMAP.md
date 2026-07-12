# forGenMed — Roadmap

**Status:** Active · Code-facing build plan · Last updated: 2026-07-01

> How and when forGenMed ships. This doc contains **only 🟢 build-now scope**: one flagship
> station built end-to-end, then cheap follow-on cases. Long-term direction lives in
> [`OVERVIEW.md`](./OVERVIEW.md) §7. Requirements detail in [`REQUIREMENTS.md`](./REQUIREMENTS.md).

---

## Guiding constraints (do not violate)

- **Only build 🟢 MVP scope.** Anything not listed here is deferred — see OVERVIEW §7.
- **UWA rubric = exact, expressed as DATA** (JSONB schema), never hardcoded into scoring logic.
- **AI:** Haiku patient + Sonnet examiner + prompt caching.
- **Build B spine:** one codebase, three envs (local mock → Vercel preview → production).
- **Git workflow:** `main` stays stable; work on the dev branch; **prompt before merging to
  `main`** (per CLAUDE.md).

---

## The build path — one flagship station, end-to-end
<!-- CR1-ROAD | see DECISION_LEDGER CR1 | 2026-07-01 -->

**Superseded (CR1):** the earlier "v1.0 History → v1.1 Ex → v1.2 Ix → v1.3 Mx over 13 weeks"
phased schedule is dropped. The MVP is **one flagship station — Aboriginal Health (ARF) — built
complete across all its declared phases end-to-end**, scored against the full UWA rubric. A
complete station is the true test of the moat (examiner quality across every phase, including the
hard management/counselling judgment); a history-only slice never tested that.

### 📍 MVP — flagship station, end-to-end
**Goal:** ship the one complete flagship station to the 5–10 alpha students.
- Student walks the flagship's **declared phases in one encounter** — History (AI patient, Haiku)
  → Examination-findings → Investigation → Management/Counselling — exactly as the case declares.
- **AI examiner** (Sonnet) scores the full multi-phase transcript against the **exact full UWA
  rubric as data**: per-section marks (a 3-point checklist per criterion, an independent 6-point
  section-overall quality scale — CR7) + **Empathy Score (10%)** + **Global Score** + must-pass
  critical-error gates.
  <!-- CR7-ROAD2 | see DECISION_LEDGER CR7 | 2026-07-11 -->
- Scorecard + coaching feedback + **model-answer worked-example view** + `score_feedback`
  (fair/unfair) prompt.
- **Managed AI key** for the alpha; **BYO-key seam built but not required** (see below).
- Allowlist login (Clerk), server-side attempt capture, disclaimer + closed-beta Terms.

### 📍 After E2E — add cases (cheap follow-ons)
<!-- CR3-ROAD | see DECISION_LEDGER CR3 | 2026-07-01 -->
<!-- CR6-ROAD | see DECISION_LEDGER CR6 | 2026-07-08 -->
Per **CR3**, content is **flagship-first**: once the end-to-end engine works on the flagship,
additional UWA cases are **low-effort follow-on YAML** authored to `CASE_FORMAT.md` — case #2 is
data-entry, not new engine work. Depth before breadth: de-risk the whole loop on one case, fix
once, then scale content cheaply. Per **CR6**, this has since happened: **10 follow-on cases**
(8 classic-sheet + 2 FOSCE-template) are authored and seeded alongside the flagship — **11 cases
total** in MVP scope, each with `year`/`body_system`/provenance metadata shown in the case
browser.

### 📍 AI key source — managed default, BYO optional
<!-- CR2-ROAD | see DECISION_LEDGER CR2 | 2026-07-01 -->
Per **CR2**, the alpha runs entirely on a **managed server-side key** — students need no key of
their own. The **BYO-key seam (`managed | byo`) is built now but not required**, kept as the cost
escape-valve for scale (see DESIGN 5). Never forced on students; keys stay server-side.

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
2. Build the flagship (Aboriginal Health) **end-to-end across all its declared phases**, scored
   against the exact full UWA rubric as data (per-section + Empathy + Global + gates). <!-- CR1-ROAD | see DECISION_LEDGER CR1 | 2026-07-01 -->
3. Add disclaimer + closed-beta Terms/Privacy.
4. **Pre-alpha-release review** — before onboarding the 5–10 students, walk every
   `milestone: pre-alpha` entry (and any `deferred-revisit`) in `docs/DECISION_LEDGER.md` (BD-log)
   with the user and reopen each:
   `grep -En "milestone: pre-alpha|deferred-revisit\\(before alpha" docs/DECISION_LEDGER.md`.
   See CLAUDE.md §8.1. Future release gates (post-alpha, pre-B2B, pre-multi-uni) use the same
   pattern with their respective milestone tag.
5. Recruit 5–10 UWA final-years; set Clerk allowlist.
6. Only after the E2E loop works: author follow-on cases as cheap YAML (per CR3).

---

## Explicitly NOT in this roadmap (deferred — see OVERVIEW §7)
Group role-play mode · multi-tenancy / other universities · payments / pricing · multi-attempt
trends / progress dashboard / mobile · examiner expert-validation · specific B2B deal shape.
