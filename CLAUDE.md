# CLAUDE.md — Operating Instructions for Claude Code

> This file is read automatically at the start of every Claude Code session. It is the **map**:
> it tells you which docs to read and which rules to enforce. Do not build from memory — read the
> docs this file points to.

---

## 1. What this project is (one line)
forGenMed — an AI-in-the-loop OSCE practice platform tailored to UWA medical students. A student
consults an AI patient and is marked by an AI examiner against UWA's exact rubric.

## 2. Doc reading order (read before building)
1. **docs/OVERVIEW.md** — direction & strategy (authoritative on "why/what").
2. **docs/REQUIREMENTS.md** — product FR/NFR, phase-tagged (what to build).
3. **docs/ROADMAP.md** — build path (one complete flagship station end-to-end, then follow-on cases).
4. **docs/DESIGN.md** — technical design for the hard parts (rubric, examiner, data model, phases, BYO-key).
5. **docs/CASE_FORMAT.md** — the case file schema + a worked UWA case.
6. **docs/TEST_SPEC.md** — the test strategy you MUST apply (see §4).
7. **docs/HISTORY.md** — frozen delivery log (context only; do not append).

## 3. Build rules (non-negotiable)
- **Build only 🟢 MVP scope** (OVERVIEW §7). Per **CR1**, the MVP is **one complete flagship
  station (Aboriginal Health) scored end-to-end across all its declared phases** — not History-only.
- **All declared phases (Hx/Ex/Ix/Mx) are IN the MVP flagship (CR1)** — built end-to-end in one
  station, not staged over v1.1–v1.3.
- **UWA rubric = exact, as DATA** (JSONB), never hardcoded in scoring logic.
- **AI routing:** Haiku patient · Sonnet examiner · prompt caching. Managed key by default;
  **BYO-key path supported as optional** (see DESIGN — keep the seam, don't force it on students).
- **Treat the existing build as reference, not foundation** — re-examine against DESIGN; reuse only
  what's sound; correct any pan-Australian positioning to UWA-first.
- **Provenance field present** in the case schema from day one (authentic-uwa | ai-generated).

## 4. Test strategy — you MUST apply this
Read **docs/TEST_SPEC.md** and implement it. Specifically:
- Every FR/NFR must have tests tagged with a **tier**: UNIT · INTEGRATION · ACCEPTANCE · NFR.
- **Wire CI to the triggers:**
  - on push (any branch): run UNIT + INTEGRATION (blocking)
  - on PR → main: add ACCEPTANCE (FR)
  - on release / pre-deploy: add NFR gates (cost, privacy, deploy, latency)
- **Do not merge to `main` if any MVP flagship gate test is red** (TEST_SPEC §5).
- You also **derive and write the UNIT + INTEGRATION tests** yourself, grounded in the real code,
  as part of your implementation plan. TEST_SPEC defines the ACCEPTANCE/NFR layer; you fill the rest.

## 5. Implementation plan first (before coding)
For any build task, FIRST produce an implementation plan for review: what exists/reusable, what to
rebuild to match DESIGN, file/module layout, build order, **and implementation-level FR/NFR with
acceptance criteria** (grounded in the repo). Show it; wait for approval before writing code.

## 6. Git workflow — IMPORTANT, follow exactly
*(Preserved from the project's established workflow — do not weaken.)*
- **`main` is protected and stable. NEVER commit directly to `main`.**
- **All work happens on a dev/feature branch** (the long-lived dev branch is
  `claude/upbeat-bell-Jt4dU`; task-scoped branches like `docs/apply-CR1-3` are also fine).
  - Keep it synced to `main` when starting fresh work: `git fetch origin main && git reset --hard origin/main` (when the branch has no unmerged work), or rebase its commits onto `main` if it does.
  - Commit and push freely to the dev branch; open a PR for it.
- **ALWAYS show the diff and prompt the user before merging into `main`. Never auto-merge.**
  Merge only on the user's explicit approval. (Squash-merge; after merging, re-sync the dev
  branch to `main` to avoid divergence.)
- Conventional-ish commit messages; one logical change per commit where practical.

## 7. When in doubt
If a decision isn't covered by these docs, ASK — don't invent scope. Anything that would move an
item from Deferred/Direction into Build-now is a scope change requiring explicit approval.

## 8. Change control (correlation-ID mechanism)
**docs/DECISION_LEDGER.md is AUTHORITATIVE.** Read it first. On any conflict with another doc, the
ledger wins — follow it and flag the conflict. The impact assessment's child IDs are the **docs that
must stay in sync**; that list is a **floor, not a ceiling** — if a CR conflicts with any downstream
doc NOT listed (including this file), the ledger still wins: reconcile that doc too and flag it.

Each change is a `CRn` entry with an **impact assessment** listing child IDs (e.g. `CR1-REQ`,
`CR1-TEST`). For every CR marked `STATUS: propagating`, you MUST:
1. Apply the change to each target doc named in the impact assessment (edit the actual body), plus
   any other downstream doc that conflicts with the decision.
2. Stamp the matching tag at the change site as an HTML comment:
   `<!-- CR1-TEST | see DECISION_LEDGER CR1 | 2026-07-01 -->`
3. Tick that child's checkbox in the ledger.
4. When every child ID is placed (verify: `grep -rn "CR1-"` — every child must appear in its target;
   any missing = fix or flag) and every conflicting downstream doc is reconciled, set the CR
   `STATUS: docs-synced`. Never leave a CR half-propagated silently.
   <!-- CR4-MAP | see DECISION_LEDGER CR4 | 2026-07-05 -->
   **Verification is TWO-sided:** the new tag/content must be present AND the superseded content
   must actually be removed or rewritten — grep for the OLD wording too. Placing a tag next to
   stale text does not count as propagated (lesson from CR1-REQ's 37 leftover v1.0 tags, CR4).

**`done` ≠ docs-synced. A CR is `STATUS: done` ONLY when BOTH hold:**
   **(a)** docs-synced (above); **AND**
   **(b)** built & verified — the functionality the CR describes is implemented in code and its tests
   pass (its **BUILD & VERIFY** gate in the ledger is ticked).
   **NEVER mark a code-bearing CR `done` on documentation alone.** A CR that needs no code is `done`
   at (a). Status flow: `propagating` → `docs-synced` (docs in sync, build pending) → `done`.

Docs carry only the tag + pointer back to the ledger — the ledger holds the full change history.
Do NOT duplicate change history into individual docs.

### 8.1 Build-time decisions log (`BD-n`)
Not every decision needs a CR-scale impact assessment. **Smaller build-time decisions** — defaults
chosen, features deferred, workarounds, "revisit before release X" items — are logged as **`BD-n`
entries in `docs/DECISION_LEDGER.md`** (the "Build-time decisions log" section). You MUST:
1. **Log every non-trivial decision as it is made.** Anything you'd want a future session (or the
   user) to be able to look up later — defaults picked, alternatives rejected, deferrals with a
   revisit trigger — gets a `BD-n` entry the moment it's decided. Do not batch or defer logging.
2. **Set status AND milestone accurately.**
   - `status`: `resolved` (decided, done) · `open` (still needs a decision) ·
     `deferred-revisit(trigger)` (decided *for now* but MUST be reopened when the trigger fires).
   - `milestone` — the release/stage at which the decision must be made or re-examined:
     `this-build` · `pre-alpha` (before the 5–10-student closed alpha) · `post-alpha` (after the
     ~50-attempt alpha review) · `pre-B2B` (before the UWA institutional-licence conversation) ·
     `pre-multi-uni` (before expanding beyond UWA) · `long-term` (vision, no fixed timeline).
3. **Every milestone is a review gate.** Before crossing a milestone, `grep` the ledger for
   `milestone: <name>` (and `deferred-revisit`) and reopen each hit with the user. In particular:
   - Before the alpha flips on for real students: review every `milestone: pre-alpha` entry.
   - After the alpha's ~50-attempt review: review every `milestone: post-alpha` entry.
   - Before opening the B2B conversation: review every `milestone: pre-B2B` entry.
   - Before expanding beyond UWA: review every `milestone: pre-multi-uni` entry.
4. Keep entries terse (decision · why · trigger to revisit if any). BDs are additive; do not delete.

## 9. Session protocol
<!-- CR4-MAP | see DECISION_LEDGER CR4 | 2026-07-05 -->
On every session: read the ledger first (§8), then the docs (§2). Execute any CR marked
`propagating`; honour the BD milestone gates (§8.1) before crossing a release milestone. For any
build task, produce the implementation plan first (§5). Never merge to `main` without explicit
approval (§6).

---

## 10. Stack, run & safety (quick reference)
*(Preserved from the prior project guide — operational detail, not strategy.)*

**Stack:** Next.js 15 (App Router) + TypeScript · Drizzle ORM on Neon Postgres · Clerk auth ·
Anthropic Claude (Haiku patient / Sonnet examiner). Validation with Zod.

- **Env-gated modes:** `DEMO_MODE` (bypass Clerk, stub user) · `MOCK_AI` (scripted patient +
  examiner, no API key) · DB driver auto-detects Neon (HTTP) vs local Postgres (node-postgres).
  Production behaviour is unchanged when these flags are unset.
- **Cases** are version-controlled YAML in `content/cases/<id>/case.yaml` (Zod schema in
  `content/cases/_schema.ts`), seeded via `scripts/seed-cases.ts`. Add a case = add a YAML file.
- **AI seams:** `src/ai/patient.ts` (streaming patient), `src/ai/examiner.ts` (structured
  tool-use scoring), `src/ai/mock.ts` (keyless fallback), `src/lib/anthropic.ts` (model resolver).

**Run & verify:**
```bash
pnpm install
# DATABASE_URL = local Postgres or Neon
pnpm db:migrate && pnpm seed:cases
pnpm dev                     # http://localhost:3000
pnpm typecheck && pnpm build # checks (also what CI runs)
pnpm test:unit               # scoring math
pnpm e2e:acceptance          # REQUIREMENTS §5 walkthrough (mock mode)
```
Hosted shareable demo: see [`docs/DEPLOY_DEMO.md`](docs/DEPLOY_DEMO.md). Production deploy:
[`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

**Safety / product notes:**
- Keep `MOCK_AI=true` for any **public, unauthenticated** URL — a real `ANTHROPIC_API_KEY` on an
  open URL = unbounded API cost.
- Stay on the **education** side of the line (not a regulated medical device); cases need
  clinician sign-off before real student use.
