# Claude Code Handoff — forGenMed

Paste into Claude Code (Code tab) opened in the `forGenMed` repo. Two jobs:
**(1)** restructure the docs, then **(2)** build the v1.0 engine against the designs.
Work on branches. Do NOT merge to `main` without showing the diff and asking — per CLAUDE.md.

---

## JOB 1 — Docs restructure  (branch: `docs/restructure`)

Apply exactly, then show the diff and `ls docs/`; wait for approval before merge to main.

1. RENAME (preserve history):
   - `git mv docs/PROJECT_PLANS.md docs/HISTORY.md` — then PREPEND the frozen-header block
     (from HISTORY_HEADER.md). KEEP all existing Plan 1–5 content below it.
   - `git mv docs/PROJECT_OVERVIEW.md docs/OVERVIEW.md` — then REPLACE contents with provided OVERVIEW.md.
2. REPLACE in place: `docs/REQUIREMENTS.md` with provided REQUIREMENTS.md.
3. CREATE: `docs/ROADMAP.md`, `docs/DESIGN.md`, `docs/CASE_FORMAT.md` from provided files.
4. LEAVE UNTOUCHED: docs/DEPLOYMENT.md, docs/DEPLOY_DEMO.md, all source, content/cases, config.
5. UPDATE `CLAUDE.md` (root) — add near top, keep existing git convention:
   "## Doc reading order
    OVERVIEW.md (direction, authoritative) → REQUIREMENTS.md (what, phase-tagged) →
    ROADMAP.md (how/when) → DESIGN.md (hard-part tech design) → CASE_FORMAT.md (case schema).
    HISTORY.md is a frozen log. Build ONLY 🟢 MVP scope (OVERVIEW §7)."
6. Verify `ls docs/` == OVERVIEW REQUIREMENTS ROADMAP DESIGN CASE_FORMAT HISTORY DEPLOYMENT DEPLOY_DEMO.
7. Commit: "docs: restructure + add DESIGN and CASE_FORMAT; align to MVP strategy".

---

## JOB 2 — Build v1.0 engine  (branch: `feat/v1.0-history-phase`)

**Build ONLY v1.0 (History phase). Everything else is deferred — see OVERVIEW §7 / ROADMAP.**
Treat the existing build as a REFERENCE (a process-test POC), not a foundation. Re-examine it
against these designs; reuse only what's sound; correct the pan-Australian positioning to UWA.

Authoritative specs: **DESIGN.md** (rubric schema, examiner contract, data model, phase machine)
and **CASE_FORMAT.md** (case file schema + the worked Aboriginal Health example).

**FIRST, produce an implementation plan (do not code yet).** Read the existing repo, DESIGN.md,
CASE_FORMAT.md, REQUIREMENTS.md and ROADMAP.md, then write a grounded step-by-step implementation
plan as a doc/PR: what exists and is reusable, what must be rebuilt to match the designs, exact
file/module layout, the build order, **and implementation-level FR/NFR with acceptance criteria**
(engineering requirements derived from the design and grounded in the real codebase/libraries —
e.g. schema validation behaviour, examiner retry/error handling, atomic transcript writes, seed
idempotency). Show it and wait for approval before writing code. (The product FR/NFR live in
REQUIREMENTS.md; the *implementation-level* FR/NFR belong here, grounded in the repo — not in the
chat/design docs, which deliberately stop at the design level.)

### Scope (v1.0 acceptance gate — from REQUIREMENTS §5)
A UWA final-year can: log in (Clerk allowlist) → pick a real UWA case → take a **history** from
the **AI patient (Haiku)** → finish → receive an **AI examiner (Sonnet)** score against the
**exact UWA history-section rubric (as DATA)** → see coaching **+ a model-answer worked-example
view** → rate it **fair/unfair** — all persisted server-side, on a public URL, within cost targets.

### Build order
1. **Case loader + schema validator** for CASE_FORMAT.md YAML (fail loudly on malformed cases).
   Seed the Aboriginal Health case from CASE_FORMAT §example.
2. **Data model** (DESIGN 3): users, cases, attempts, transcript_turns, scores, score_feedback.
   `station_phases` on case; rubric as JSONB; no tenant_id yet.
3. **Phase state machine** (DESIGN 4): BRIEFING → Hx → SCORING → DEBRIEF. v1.0 runs Hx only.
4. **AI patient** (Haiku, DESIGN + FR-PAT): streaming, in-character, reveals only what's asked;
   cache-friendly system prompt; mock fallback preserved.
5. **AI examiner** (Sonnet, DESIGN 2): forced `submit_score` tool; per-criterion + section-overall
   + global (independent, not averaged); label+number; cites transcript turns; raw response saved.
6. **Empathy = examiner-inferred for MVP** (labelled as such).
7. **Scorecard + debrief**: labels (not false-precision %), global, coaching, **model-answer view**
   (worked example from case `model_answer`; NOT a standalone library).
8. **score_feedback** fair/unfair prompt persisted.
9. **Provenance field** present in schema (authentic-uwa | ai-generated); MVP seeds authentic only;
   student-facing display deferred.
10. **Deploy gate**: disable Vercel Deployment Protection; confirm live Sonnet examiner (not mock).

### Cost discipline (NFR-COST)
Haiku patient + Sonnet examiner + prompt caching. Examiner may be sync for MVP.

### NOT in v1.0 — but SCHEDULED (build next, do not treat as cut)
These ARE part of the product (Option B: full integrated stations, phased). They are simply not
in the first ~4-week slice. Build v1.0 so they slot in cleanly — the phase state machine and
per-section rubric already anticipate them.
- **v1.1 — Examination phase** (state exams → reveal findings; Ex-section rubric)
- **v1.2 — Investigation phase** (present image/result; Ix-section rubric)
- **v1.3 — Management/Counselling phase** (Mx rubric + Empathy + Global + gates) → completes the
  full UWA integrated station.

### Genuinely DEFERRED / out of MVP (do not build)
group role-play · multi-tenancy / other universities · payments · progress
dashboard/trends/mobile · Type-B AI case generation · standalone worked-examples *library* (the
per-attempt model-answer VIEW is in v1.0) · examiner expert-validation harness.

Show the plan + diffs; ask before merging to main.

---

## Files to provide Claude Code (from this session's outputs)
Repo docs: OVERVIEW.md · REQUIREMENTS.md · ROADMAP.md · DESIGN.md · CASE_FORMAT.md · HISTORY_HEADER.md
(Not for repo: EXECUTIVE_BRIEF.md, DECISION_LEDGER.md — your reference; CLAUDE_CODE_HANDOFF.md — this file.)

## End state of docs/
```
OVERVIEW.md  REQUIREMENTS.md  ROADMAP.md  DESIGN.md  CASE_FORMAT.md  HISTORY.md  DEPLOYMENT.md  DEPLOY_DEMO.md
```
