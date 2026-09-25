# forGenMed — Decision Ledger & Change Control

**Status:** AUTHORITATIVE record of decisions. On any conflict with another doc, THIS wins.
**Last updated:** 2026-07-12

> **How this works (for Claude Code — see CLAUDE.md §8):**
> - Each change is a `CRn` entry with an **impact assessment** listing child IDs (e.g. `CR1-REQ`).
>   The impact list keeps the DOCS in sync; it is a **floor, not a ceiling** — a CR also overrides
>   any conflicting downstream doc **not** listed (this ledger is authoritative; reconcile + flag).
> - **`STATUS: propagating`** → Claude applies each impact to its target doc, stamps the `CRn-xxx`
>   tag at the change site (HTML comment), and ticks the box here.
> - **`STATUS: docs-synced`** → every child appears in its target (verify: `grep -rn "CRn-"`) AND
>   any conflicting downstream doc has been reconciled. **Docs are in sync — but this is NOT `done`.**
> - **`STATUS: done`** → docs-synced **AND** the CR's **BUILD & VERIFY** gate is ticked (the
>   functionality it describes is implemented in code and its tests pass). A code-bearing CR is
>   **NEVER** marked `done` on documentation alone. A CR that needs no code is `done` at docs-synced.
> - This ledger holds the change HISTORY. Docs carry only the tag + a pointer back here.

---

## Standing scope (the three tiers)

**🟢 MVP (build now):** ONE complete flagship OSCE station — **Aboriginal Health (ARF)** — run and
scored **end-to-end across all phases** (History → Examination-findings → Investigation →
Management/Counselling) against the exact UWA rubric, with AI patient (Haiku) + AI examiner
(Sonnet), server-side capture, model-answer worked-example view, student fairness feedback, free
allowlisted access, disclaimer + closed-beta terms. Managed AI key by default; BYO-key optional.

**🔵 Direction (decided, not built now):** free-to-student → convert UWA to B2B later ·
narrow-and-deep positioning (own the AI-examiner axis) · champion-led UWA conversion.

**⚪ Deferred:** additional cases beyond the flagship (cheap follow-ons) · group role-play ·
multi-tenancy/other unis · payments · dashboards/trends/mobile · Type-B AI case generation ·
standalone worked-examples library · examiner expert-validation harness.

---

## Change register

### CR1 · Drop phased delivery — build one COMPLETE E2E station · 2026-07-01 · STATUS: docs-synced
**Decision:** MVP is no longer "History phase first, then light up Ex/Ix/Mx over 13 weeks." MVP is
ONE flagship case (Aboriginal Health) built **complete end-to-end across all phases**, scored
against the full UWA rubric. Additional cases are cheap follow-ons after the E2E loop works once.
**Rationale:** a complete station is the true test of the moat (examiner quality across ALL
phases, incl. the hard management/counselling judgment). History-only never tested that.
**Impact assessment (docs):**
```
CR1-REQ    → REQUIREMENTS.md  — remove v1.0–v1.3 phase tags; all FR (Hx/Ex/Ix/Mx) are MVP     [x]
CR1-DESIGN → DESIGN.md        — phase state machine runs ALL phases in MVP (not Hx-only)       [x]
CR1-ROAD   → ROADMAP.md       — replace phased schedule with "flagship E2E, then add cases"    [x]
CR1-TEST   → TEST_SPEC.md     — ship gate = full E2E flagship (all phases), not Hx-only        [x]
CR1-NFR    → REQUIREMENTS.md  — recheck per-attempt cost with all 4 phases scored              [x]
CR1-OVER   → OVERVIEW.md      — §7 tiers: MVP = complete flagship station                       [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR1-BUILD  → code + tests     — flagship runs all declared phases E2E (Hx→findings→CR→Mx); the
                                Sonnet examiner scores every section + Empathy + Global + gates;
                                AT-STATION-E2E + AT-EXAM green                                  [ ]
```
*Code-complete (steps 1–6, PR #11). All UNIT + INTEGRATION suites green (`pnpm test:unit`:
scoring math, phase machine, examiner pipeline incl. gates, CR2 key seam, flagship content);
`pnpm typecheck` + `pnpm build` clean. **2026-07-07: the full AT-STATION-E2E acceptance
walkthrough PASSED against a running production build in mock mode** (Hx chat → findings reveal →
CR probe → Mx probe → debrief with all 3 sections + ES + GS + 3 cleared gates + fairness pulse).
The box ticks when the same walk passes LIVE (real Sonnet examiner on the deployed URL) at the
pre-alpha deploy step — the last unproven element is live-model behaviour, not the engine.*
**Supersedes:** the earlier "Option B via phased delivery (Hx first)" decision.

### CR2 · Support BYO Anthropic key (optional), managed key default · 2026-07-01 · STATUS: done
**Decision:** Carry forward Build A's bring-your-own-key capability as an OPTIONAL path. Default
experience uses a managed server-side key (frictionless; alpha cost is trivial). Build the
key-source abstraction (managed | byo) now; don't force BYO on students.
**Rationale:** BYO is the cost escape-valve at scale (hundreds of students → their keys) and lets
power users go unlimited. Cheap to keep now, expensive to retrofit. Access-first ⇒ managed default.
**Impact assessment (docs):**
```
CR2-DESIGN → DESIGN.md        — key-source abstraction (managed|byo); BYO opt-in; keys server-side [x]
CR2-REQ    → REQUIREMENTS.md  — FR for optional BYO-key entry; NFR-SEC for BYO handling            [x]
CR2-TEST   → TEST_SPEC.md     — test: managed default works; BYO path works; no key in client      [x]
CR2-OVER   → OVERVIEW.md      — §6 key technical decisions: state managed-default/BYO-optional     [x]
CR2-ROAD   → ROADMAP.md       — MVP note: managed key only for alpha; BYO seam built, not required [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR2-BUILD  → code + tests     — resolveKey(managed|byo) seam implemented; managed default works,
                                BYO path works, no key in client bundle or logs; NT-BYOKEY green [x]
```
*Satisfied per BD-5 scope: `src/lib/key-source.ts` seam; `getAnthropicFor(userId)` in both AI
paths (patient + examiner); `scripts/test-key-source.ts` proves managed default + BYO branch +
reset + missing-key error + no key material in log-safe returns. The BYO **entry UI** is deferred
to BD-6 (pre-alpha revisit) — not part of this CR's BUILD-gate.*

### CR3 · Flagship-first content strategy · 2026-07-01 · STATUS: docs-synced
**Decision:** Build depth-first — one excellent complete case (Aboriginal Health) before breadth.
Additional cases are authored (YAML) once the E2E engine works, as low-effort follow-ons.
**Rationale:** de-risk the whole loop on one case; fail cheap, fix once; case #2 is then data-entry.
**Impact assessment (docs):**
```
CR3-ROAD   → ROADMAP.md       — MVP = flagship only; "add cases" is post-E2E, cheap               [x]
CR3-CASE   → CASE_FORMAT.md   — confirm Aboriginal Health as the seeded flagship reference        [x]
CR3-OVER   → OVERVIEW.md      — content plan: flagship-first, then follow-on cases                 [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR3-BUILD  → content + proof  — the ONE flagship case (Aboriginal Health) is authored and proven
                                E2E (rides on CR1-BUILD); no additional cases added before then   [ ]
```
*Realised alongside the CR1 flagship build.*

### CR4 · Post-build documentation reconciliation (2026-07-05 audit) · 2026-07-05 · STATUS: done
**Decision:** Reconcile every doc to the as-built, post-merge state (`da4f9ff`): finish CR1-REQ's
tag removal, refresh REQUIREMENTS statuses to as-built, document `questions[].phase` + `gates` in
CASE_FORMAT, record the tool-choice implementation deviation + gate shapes in DESIGN, close D-1 in
DESIGN 4, unify the cost story on NFR-COST-02, fix stale OVERVIEW/DEPLOY_DEMO claims, make
CLAUDE.md §9 evergreen and close the §8 verify loophole (superseded content must be REMOVED, not
just tags present), stamp the flagship plan DELIVERED.
**Rationale:** the 2026-07-05 audit found the docs lagging the merged build — traceability broken
(≈20 stale statuses, 37 leftover v1.0 tags), the authoring source of truth missing two load-bearing
fields, and two docs contradicting the ledger. Docs-only CR → `done` at docs-synced.
**Impact assessment (docs):**
```
CR4-REQ    → REQUIREMENTS.md  — v1.0 tags → MVP; statuses refreshed to as-built; FR-SCORE-05 added [x]
CR4-OVER   → OVERVIEW.md      — §4 as-built truth; §9 aligned to CR1/CR3 + pre-alpha gate; cost →
                                NFR-COST-02                                                        [x]
CR4-CASE   → CASE_FORMAT.md   — worked example gains questions[].phase + rubric.gates              [x]
CR4-DESIGN → DESIGN.md        — gates in submit_score + DESIGN-3 scores table; tool-choice note;
                                DESIGN-4 CR probe row (closes D-1); DQ1/DQ2 stamped resolved       [x]
CR4-TEST   → TEST_SPEC.md     — NT-BYOKEY(b) BD-6 note; §4 as-built CI wiring note (BD-28)         [x]
CR4-DEPLOY → DEPLOY_DEMO.md   — 1 flagship case; PATIENT_MODEL/EXAMINER_MODEL; cost → NFR-COST-02  [x]
CR4-MAP    → CLAUDE.md        — §9 evergreen; §8 verify step checks superseded content removed     [x]
CR4-PLAN   → FLAGSHIP_E2E_IMPLEMENTATION_PLAN.md — DELIVERED banner                                [x]
```

### CR5 · Enforce the test strategy in CI + survivable live scoring · 2026-07-05 · STATUS: done
**Decision:** (a) `ci.yml` runs `pnpm test:unit` (UNIT + INTEGRATION, blocking) on every push/PR —
the TEST_SPEC §4 trigger was specified but never wired, so a scoring-math or gates regression could
merge green. (b) Live-scoring duration fix (BD-30): `maxDuration = 60` on the two scoring page
segments; examiner per-call timeout 60s → 50s. Without (b), the examiner call (up to 2×60s) dies at
Vercel's ~10–15s default the moment MOCK_AI flips off — every real-key scoring would fail on alpha
day. Worst case now: the action dies at 60s and the attempt stays retryable via the existing
"Retry scoring" button (non-destructive, INFR-RETRY-01).
**Impact assessment (code; doc note lands via CR4-TEST):**
```
CR5-CI     → .github/workflows/ci.yml — blocking `pnpm test:unit` step on push/PR                  [x]
CR5-TIME   → run/[attemptId]/page.tsx + attempts/[id]/page.tsx + src/ai/examiner.ts —
             maxDuration=60 on scoring segments; EXAMINER_TIMEOUT_MS 50s                           [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR5-BUILD  → tests + CI       — test:unit/typecheck/build green locally AND the PR CI run passes
                                with the new blocking test step                                    [x]
```
*Local: 5 suites + typecheck + build green (2026-07-05). The PR CI run with the new blocking step
is confirmed green before this lands on `main` — merge is conditional on it.*

### CR6 · Support dual rubric formats + year metadata + 10 new cases · 2026-07-08 · STATUS: done
**Decision:** The platform supports TWO rubric formats as data:
  (a) `classic-7pt` — the 9-PDF format (PD→E 7-point, GS 0–6 at 30% contributing marks)
  (b) `fosce-2tier` — the newer FOSCE template format (Not done/Partially done/Done checklist +
      Not Attempted/Poor/BE/ME/AE/Excellent section-overall, OP/PS at 25%, GS 1–5 NON-contributing,
      used for standard setting only)
Each case declares its `rubric_format` and `year`. Old-format cases keep the old rubric; new-format
cases use the FOSCE rubric. The examiner contract and scoring math branch on format. UI shows the
year/vintage per case so students know which exam style they're practising against.
10 new case YAML files authored (8 old-format from PDFs + 2 new-format from FOSCE templates) for
a total of 11 cases (incl. the existing Aboriginal Health flagship).
**Rationale:** UWA uses both formats across different exam years/disciplines. Students need to
practise against whichever format their upcoming exam will use. Authenticity demands supporting both
rather than forcing all cases into one schema.
**Superseded in part by CR7 (below):** <!-- CR7 cross-reference, added per CR7's explicit instruction -->
this entry's `rubric_format` classic-7pt/fosce-2tier **fork** was never built — CR7 (decided
2026-07-11, before CR6's code landed) found the "classic" format was itself wrong (conflating a
per-criterion checklist with a section-quality scale) and unified BOTH formats onto one model
(`checklist_scale` + `section_scale` + `has_op_ps` flag) instead of a format-discriminated fork.
`CR6-SCHEMA`, `CR6-SCORE`, `CR6-EXAM` below are satisfied via CR7's unified shape, not this
entry's original fork design — see CR7 for the actual implemented model. CR6's non-scale scope
(year, body_system, structured provenance, images, UI year/format badges, 11-case seeding) is
unaffected and implemented as planned.
**Impact assessment:**
```
CR6-DESIGN → DESIGN.md         — rubric schema §1 gains format discriminator; scoring math branches;
                                  examiner contract handles both; OP/PS component added               [x]
CR6-CASE   → CASE_FORMAT.md    — schema gains rubric_format, year, op_ps fields; add FOSCE worked
                                  example reference                                                   [x]
CR6-REQ    → REQUIREMENTS.md   — new FR: year/vintage shown per case in UI; examiner handles both
                                  rubric shapes; 11 cases in MVP scope                                [x]
CR6-TEST   → TEST_SPEC.md      — new acceptance test: one old-format + one new-format case both
                                  score correctly end-to-end                                          [x]
CR6-OVER   → OVERVIEW.md       — note dual-format support; 11 cases                                  [x]
CR6-ROAD   → ROADMAP.md        — 10 new cases added; MVP = 11 total (9 old + 2 new format)           [x]
CR6-SCHEMA → content/cases/_schema.ts — Zod schema extended for fosce-2tier fields (rubric_format,
                                  year, op_ps, checklist_scale, section_scale, sub_items,
                                  contributes_marks on GS) — SUPERSEDED: built via CR7-SCHEMA's
                                  unified shape instead of a rubric_format fork (no fork field
                                  exists in the schema)                                               [x]
CR6-SCORE  → src/lib/scoring.ts — branch scoring math on rubric_format (GS contributes vs not;
                                  OP/PS inclusion) — SUPERSEDED: built via CR7-SCORE's
                                  has_op_ps/contributes_marks flags instead of a format branch        [x]
CR6-EXAM   → src/ai/examiner*  — examiner prompt/tool schema handle both formats — SUPERSEDED:
                                  built via CR7-EXAM's unified checklist/section-scale schemas        [x]
CR6-UI     → scorecard + cases browser — show year/vintage; render both rubric shapes                 [x]
CR6-SEED   → scripts/seed-cases.ts + 10 new case YAML files — placed at
             content/cases/<id>/case.yaml; `_incoming_cases/`/`_incoming_images/` staging dirs
             removed                                                                                  [x]
CR6-IMAGES → content/cases/uwa-ed-trauma-mva/images/{ct-cspine,ct-abdomen,cxr}.jpeg +
             content/cases/uwa-oncology-mscc/images/mri-thoracic-mscc.jpeg — extracted from
             source PDFs, verified against case content, placed per AQ1 (in-repo, relative path).
             Served via the new `/api/cases/[caseId]/images/[...path]` route (auth-gated, path-
             traversal-checked); the 5th referenced image (surgery case CXR) intentionally NOT
             sourced — see BD-41.                                                                     [x]
```
**BUILD & VERIFY (required for `done`):**
```
CR6-BUILD  → code + content + tests — 11 cases validate against the schema and seed cleanly;
                                  case browser shows year/body_system/provenance badges; a
                                  FOSCE-template case scores end-to-end with an op_ps verdict and
                                  a non-contributing global score                                     [x]
```
*Verified 2026-07-12 — see the shared verification note under CR7-BUILD (same test run covers
both CRs): `pnpm seed:cases` inserted all 11 cases including both FOSCE-template ones; the
FOSCE-shaped mock scoring path (`scripts/test-examiner.ts`'s CR7 companion assertions) is green;
case browser badges (year/FOSCE-OP-PS/provenance) and a no-patient FOSCE case's runner (null
patient, `at_start` card, corrected phase order) visually confirmed via screenshots.*

### CR7 · Unify rubric model — checklist + section-quality scale (supersedes the classic-7pt/fosce-2tier fork) · 2026-07-11 · STATUS: done · URGENT (pre-alpha, affects already-live scoring)

**Resolves:** BD-32 (definitively — confirmed against the physical Aboriginal Health/ENT mark
sheet, user-supplied image, 2026-07-11).

**Finding:** The real UWA sheet does NOT use one continuous 7-point ladder
(`PD<D<P<BE<ME<AE<E`) per criterion. It uses **two separate scales**, visually distinguished on
the sheet itself (white/unshaded vs grey/bold cells):
  - **Per-criterion checklist** (2-point, per the physical sheet): `Partially done` / `Done`
    (unmarked = not done; no explicit third option on this sheet).
  - **Section-overall quality** (5-point, per the physical sheet): `Poor` / `Below Expectation` /
    `Meets Expectation` / `Above Expectation` / `Excellent`.

This is structurally the SAME shape already built for the 2 new FOSCE cases
(`checklist_scale` + `section_scale`). **Decision: unify — one rubric model for all cases,**
differentiated only by two optional flags, not a `rubric_format` string fork:
  - `has_op_ps: boolean` (FOSCE templates: true / classic UWA sheets: false)
  - `contributes_marks: boolean` (classic: true, GS 0–6 at 30% adds to the total / FOSCE:
    false, GS 1–5 is standard-setting only)

**Implementation note (Claude Code, 2026-07-12) — deviation from the worked example above, flagged
for confirmation, not silently resolved:** built `checklist_scale` as **3-point**
(`Not_done`/`Partially_done`/`Done`) and `section_scale` as **6-point** (adding `Not_Attempted` at
the bottom) rather than the 2-point/5-point sets described above. Reason: the two FOSCE case files
this entry itself cites as "already using the correct shape" (`uwa-intmed-copd-prescribing.yaml`,
`uwa-surgery-acute-abdomen.yaml`) actually declare `checklist_scale: [Not_done, Partially_done,
Done]` and `section_scale: [Not_Attempted, Poor, Below_Expectation, Meets_Expectation,
Above_Expectation, Excellent]` verbatim — 3 and 6 values, not 2 and 5. Built against the actual
file content (the primary source of truth) rather than this entry's prose summary, since (a) an
explicit `Not_done` gives every criterion a real value under the engine's "every active criterion
marked exactly once" invariant, with no way to represent "absent" otherwise, (b) `Not_Attempted`
is meaningful, real content for multi-task FOSCE stations where a candidate may run out of time
before a later section, and (c) reverting to 2-point/5-point would mean editing those two
already-authored FOSCE files to remove `Not_done`/`Not_Attempted` values this entry asserts are
already correct — a bigger, more destructive change than proceeding on the file content as
authored. **Needs user confirmation against the physical sheet** — logged as **BD-43** for
pre-alpha review. Field name is `contributes_marks` (not `gs_contributes_marks` as the prose
above says) — matching this entry's own worked YAML example, which uses `contributes_marks`.

**Severity — why this is urgent, not a normal BD:** the Aboriginal Health flagship is
**already built, merged, and live** (CR1) using the wrong single-ladder model for BOTH
per-criterion marks and the section-overall. This is a scoring-correctness defect in shipped
code, not a documentation gap. Fix before real students touch it. No real student data exists
yet (pre-alpha) — blast radius is contained to demo/mock runs.

**Sequencing:** CR6 (fosce schema support) had NOT been built yet — folded this correction
directly into CR6's build rather than building the fork first and refactoring immediately after.

**The mechanical fix, AS BUILT (applied to the flagship + all 8 classic files; see the
implementation note above for the 3-pt/6-pt vs 2-pt/5-pt deviation):**
```yaml
# BEFORE (wrong — one flat 7-point scale):
rubric:
  scale: [PD, D, P, BE, ME, AE, E]

# AFTER (as built — two separate scales, matching the real sheet):
rubric:
  checklist_scale: [Not_done, Partially_done, Done]
  section_scale: [Not_Attempted, Poor, Below_Expectation, Meets_Expectation, Above_Expectation, Excellent]
  has_op_ps: false                              # classic sheets don't have OP/PS
global:
  code: GS
  weight: 0.30
  scale: "0-6"
  half_marks: false
  contributes_marks: true    # classic: explicit now, instead of implied
```

**Impact assessment:**
```
CR7-DESIGN  → DESIGN.md          — DESIGN-1 (rubric schema): replace scale with checklist_scale +
                                    section_scale + has_op_ps/contributes_marks flags, for ALL
                                    cases (not a format fork). DESIGN-2 (examiner contract):
                                    criteria[].mark draws from checklist_scale (3-pt, as built);
                                    section_overall.mark draws from section_scale (6-pt, as
                                    built) — NOT the same label set. Worked JSON example updated. [x]
CR7-CASE    → CASE_FORMAT.md     — rewrote the rubric shape section + worked ARF example to the
                                    unified two-tier model; removed references to a flat 7-point
                                    scale per criterion.                                          [x]
CR7-SCHEMA  → content/cases/_schema.ts — RubricSchema: checklist_scale, section_scale,
                                    has_op_ps (bool), op_ps block optional-if-true,
                                    global.contributes_marks (bool, required). Removed the old
                                    flat `scale` field and `rubric_format` enum fork — replaced
                                    with the two flags.                                           [x]
CR7-SCORE   → src/lib/scoring.ts — split into CHECKLIST_TO_NUM (Not_done=1…Done=3) and
                                    SECTION_SCALE_TO_NUM (Not_Attempted=1…Excellent=6).
                                    weightedTotal(): section-overall math uses
                                    SECTION_SCALE_TO_NUM; GS term included only when
                                    contributes_marks===true; op_ps term added when has_op_ps.
                                    No real student data existed under the old model — nothing to
                                    recompute (BUILD-time-only defect, confirmed via git history). [x]
CR7-EXAM    → src/ai/prompts/examiner-tool-schema.ts + examiner-system.ts — criteria[].mark enum
                                    → checklist_scale values only; section_overall.mark enum →
                                    section_scale values only (NOT the same enum — this was the
                                    core defect). Cached stable-prefix instructions rewritten to
                                    teach Sonnet the two-scale distinction explicitly. op_ps
                                    verdict block added, present when has_op_ps.                  [x]
CR7-UI      → attempts/[id]/page.tsx (scorecard) — ChecklistMarkChip (criteria) and
                                    SectionMarkChip (section-overall/empathy/op_ps) are separate
                                    components with separate legends — no shared "7-point" caption.[x]
CR7-FLAGSHIP → content/cases/uwa-abhealth-arf/case.yaml — mechanical fix applied (already-LIVE
                                    case). Acceptance walkthrough re-run post-fix, mock mode:
                                    Hx chat → CR probe → Mx probe → finish → debrief rendered
                                    all 3 sections + gates + coaching correctly. PASSED.          [x]
CR7-CASES10 → all 8 classic-format incoming case files (_incoming_cases/) — mechanical fix
                                    applied BEFORE placement into content/cases/.                  [x]
CR7-TEST    → TEST_SPEC.md + AT-EXAM/AT-RUBRIC-MATH — pass criteria now reference the two
                                    separate scales, not one 7-point label set.                    [x]
CR7-BD      → docs/DECISION_LEDGER.md — BD-32 marked resolved (superseded by CR7).                [x]
CR7-REQ     → REQUIREMENTS.md — FR-RUB-02 and FR-SCORE-01 rewritten: per-criterion =
                                    checklist_scale (3-pt, as built); section-overall =
                                    section_scale (6-pt, as built).                                [x]
CR7-OVER2   → OVERVIEW.md §6 — "the exact UWA 7-point scale" corrected to describe the two-tier
                                    model. (Distinct from CR6-OVER.)                               [x]
CR7-ROAD2   → ROADMAP.md — "(7-point scale, criteria, section overall)" corrected to the two-tier
                                    model. (Distinct from CR6-ROAD.)                               [x]
CR7-PLANNOTE → docs/FLAGSHIP_E2E_IMPLEMENTATION_PLAN.md — frozen historical delivery record;
                                    added a corrective footnote pointing to CR7 (CR4-PLAN pattern)
                                    rather than editing the historical narrative.                  [x]
```

**Cross-reference note for CR6:** applied above — `CR6-SCHEMA` now carries a "SUPERSEDED" note
pointing here rather than describing its own fork.

**BUILD & VERIFY (required for `done`; added per CLAUDE.md §8 — the source entry didn't separate
this from the impact list):**
```
CR7-BUILD  → code + tests     — schema/scoring/examiner/mock/UI rewritten to the two-scale model;
                                `pnpm typecheck && pnpm test:unit && pnpm build` green; the
                                flagship acceptance walkthrough re-run post-fix in mock mode
                                (CR7-FLAGSHIP) and the 11-case `pnpm seed:cases` run (CR6-BUILD)   [x]
```
*Verified 2026-07-12: `pnpm typecheck`, `pnpm build`, and all 6 `pnpm test:unit` suites (scoring
math incl. CR7 op_ps/non-contributing-GS cases, phase machine, examiner pipeline incl. CR7
op_ps/no-empathy shapes, key-source seam, flagship content, growth-loop stats) green. Local
Postgres migrated + `pnpm seed:cases` inserted all 11 cases cleanly (schema-valid, images
resolved). `pnpm e2e:acceptance` (the flagship, mock mode) PASSED end-to-end: Hx chat → CR probe →
Mx probe → finish → debrief, rendering the two DISTINCT scale legends (checklist for criteria,
section-scale for section-overall/empathy) and correct chips — visually confirmed via captured
screenshots. A no-patient FOSCE case (`uwa-surgery-acute-abdomen`) spot-checked separately:
`patient: null` skips the chat UI correctly, the `at_start` progression card fires immediately,
the phase stepper shows the corrected `Ix1 → Mx → Ix2 → CR` order, and phase-tagged examiner
questions route correctly. One bug found and fixed during this verification pass: `ScoreReveal`
hardcoded a "/6" suffix that duplicated a new per-station-scale suffix added alongside it —
fixed by making the denominator a `max` prop instead. STATUS flips to `done` now that both docs
and build+verify are complete (CLAUDE.md §8).*

---

### CR8 · Browser-only alpha build — client-side app, student-supplied key, no server · 2026-09-22 · STATUS: propagating

**Context:** The hosted path (Vercel + Neon + Clerk) is ~90% working but the remaining distance is
all *infrastructure*, not product: Clerk account/restriction setup, per-environment variable
scoping, allowlist configuration, and an open runtime failure on the first real authenticated
request. Students are waiting and the timeline is short. The bottleneck is access control and
infrastructure — neither of which is the thing being validated in an alpha. What the alpha needs to
answer is "does the Sonnet examiner mark sensibly against the real UWA rubric," and that question
needs zero server.

**Decision:** Build a **parallel, browser-only variant** on its own long-lived branch
(`browser-only`), deployed to students as the alpha vehicle. **This does NOT replace the hosted
product** — `main` keeps the server architecture, stays buildable, and continues to receive
feedback-driven fixes. The two share ~two-thirds of the codebase (all domain logic, all UI).

**Shape of the browser-only variant:**
- **No server runtime.** Next.js static export; deployable to any static host (or opened from disk).
  Vercel becomes a CDN, not an application host. Students click a link; the app then runs entirely
  in their own browser.
- **No auth, no database, no env-var surface.** `middleware.ts`, `src/lib/auth.ts`, Clerk, Neon,
  `ALLOWLIST_EMAILS`, `DEMO_MODE` all removed from this branch's build.
- **Persistence = IndexedDB** in the student's browser. The Drizzle *types* port over unchanged;
  only the persistence layer is swapped. Attempt/turn/score invariants (unique turn numbering, one
  score per attempt) are re-implemented against the store.
- **Cases bundled at build time** — `content/cases/*/case.yaml` validated by the existing Zod schema
  and emitted as a static module, instead of being seeded into Postgres. Case images are copied to
  `public/` instead of served through the auth-gated image route.
- **Student-supplied Anthropic key**, entered once and held in browser storage, used to call
  Anthropic directly from the browser (`dangerouslyAllowBrowser`). Resolves the cost-exposure
  objection to an unauthenticated public deployment: there is no platform key to drain.
  `src/ai/mock.ts` remains available as a keyless fallback so a student without a key can still
  walk the flow.
- **Alpha telemetry by export, not by database** — a "copy/export my session data" action producing
  the transcript + marks as JSON, paired with a feedback form (BD-47).

**Why a branch and not a flag:** a build-target flag inside one codebase is the more elegant answer
and avoids drift, but it costs upfront design time this timeline doesn't have. Divergence is the
accepted price; see BD-50 for the revisit trigger.

**Doc-propagation scope (deliberate deviation from the usual CR pattern):** this CR's children are
applied **on the `browser-only` branch only**. `main`'s docs continue to describe the hosted
architecture, because the hosted architecture is still real and still the post-alpha direction.
If the browser-only variant is later adopted as the primary product, this CR is re-propagated to
`main` and that decision gets its own entry. Recording this explicitly rather than leaving the
branch's docs silently out of step with `main`'s.

**Impact assessment (branch-scoped, see note above):**
```
CR8-PLAN    → docs/BROWSER_ONLY_IMPLEMENTATION_PLAN.md — new: reusable-vs-rebuild inventory,
                                    module layout, build order, FR/NFR with acceptance criteria
                                    (CLAUDE.md §5).                                               [ ]
CR8-SPIKE   → PASSED 2026-09-25 — Anthropic's CORS preflight allows any origin when the request
                                    carries `anthropic-dangerous-direct-browser-access`, and
                                    rejects it (400, no allow-origin) without. Streaming rides the
                                    same preflight. Full evidence in BD-46. CR8 is viable.        [x]
CR8-STORE   → src/lib/store/* — IndexedDB layer mirroring the existing src/server/* query
                                    signatures so call sites change as little as possible.        [ ]
CR8-CASES   → scripts/build-cases.ts + src/generated/ — build-time YAML→static module, reusing
                                    content/cases/_schema.ts validation.                          [ ]
CR8-AI      → src/ai/* — key resolution moves from process.env (src/lib/key-source.ts, server-only
                                    by contract) to browser storage; prompt builders, tool schema
                                    and mock are pure and carry over unchanged.                   [ ]
CR8-ROUTES  → src/app/* — pages become client components; runtime-generated ids (attemptId) move
                                    off path params, which static export cannot pre-render.       [ ]
CR8-EXPORT  → session export + feedback hook (BD-47).                                             [ ]
CR8-DEPLOY  → docs/DEPLOYMENT.md (branch copy) — static export + Vercel Deployment Protection as
                                    the access-control mechanism, replacing Clerk + allowlist.    [ ]
CR8-TEST    → docs/TEST_SPEC.md (branch copy) + acceptance walkthrough re-pointed at the static
                                    build. Scoring-math parity with main is a required check —
                                    the pure modules must produce identical results.              [ ]
CR8-CLAUDE  → CLAUDE.md (branch copy) §10 — stack/run section describes the browser-only target.  [ ]
```

**BUILD & VERIFY (required for `done`):**
```
CR8-BUILD  → code + tests     — static export builds; acceptance walkthrough passes against it;
                                unit suites (scoring, phase, examiner shapes) green and parity-
                                checked against main's results.                                   [ ]
```

---

## Build-time decisions log (`BD-n`) — categorised by release milestone

> **Purpose:** small build-time decisions (defaults chosen, features deferred, workarounds,
> "revisit before release X" items) that don't warrant a full CR (no doc-propagation impact map)
> but still need to be recorded so they can be **reviewed at the right release milestone**.
> **See CLAUDE.md §8.1** for the mandate to log decisions as they are made.
>
> **Format:** `BD-n · title · date · status: resolved | open | deferred-revisit(trigger)
> · milestone: this-build | pre-alpha | post-alpha | pre-B2B | pre-multi-uni | long-term`.
>
> **Milestone legend** (the release/stage at which the decision needs to be made or re-examined):
> - **this-build** — during the current flagship-E2E build (before code lands).
> - **pre-alpha** — before onboarding the 5–10 UWA final-year students (the closed alpha).
> - **post-alpha** — after the ~50-attempt alpha review (student value + requirements clarity).
> - **pre-B2B** — before opening the UWA institutional-licence conversation.
> - **pre-multi-uni** — before expanding beyond UWA to other universities.
> - **long-term** — vision items with no fixed timeline.
>
> **Milestone review gates — grep before crossing each milestone:**
> ```
> grep -En "milestone: (pre-alpha|deferred-revisit\(before alpha)" docs/DECISION_LEDGER.md
> grep -En "milestone: post-alpha"                                docs/DECISION_LEDGER.md
> grep -En "milestone: pre-B2B"                                   docs/DECISION_LEDGER.md
> grep -En "milestone: pre-multi-uni"                             docs/DECISION_LEDGER.md
> ```
> Every hit at the milestone under review is a decision to reopen with the user before crossing it.

---

### Decisions with pre-alpha impact (must resolve before the 5–10 alpha students touch it)

#### BD-1 · CR & Mx = scripted examiner-probe phases (DP-1) · 2026-07-04 · resolved · milestone: this-build
**Decision:** CR and Mx run as scripted examiner-probe phases: the runner presents the authored
`examiner.questions` for that phase; the student answers free text; answers are persisted as
`transcript_turns` stamped with the phase; the single end-of-station Sonnet call scores them against
the phase's rubric section using `questions[].model` as the marking key.
**Why:** deterministic, cheap, testable; matches how the case YAML already splits Q1 (CR) / Q2 (Mx).

#### BD-4 · Single sync Sonnet scoring call at end of station (DP-4) · 2026-07-04 · resolved · milestone: this-build
**Decision:** One end-of-station Sonnet call over the full multi-phase transcript (not per-phase).
Re-measure per-attempt cost on a full [Hx,CR,Mx] run (NFR-COST-03) and confirm within envelope.
**Trigger to revisit:** NFR-COST-03 fails → consider batch API (~50% cheaper — DESIGN DQ2) or
partial per-phase scoring. (Also resolves DESIGN DQ2: sync for MVP.)

#### BD-5 · CR2 = `resolveKey` seam + managed default; BYO entry UI NOT built for MVP (DP-5) · 2026-07-04 · resolved · milestone: this-build
**Decision:** Build `src/lib/key-source.ts` (`resolveKey(userId) → { source, apiKey }`); both AI
paths consume it; managed default returns `env.ANTHROPIC_API_KEY`. No BYO settings UI, no BYO
storage table, no BYO submit action in this build. CR2's BUILD-gate satisfaction is the seam +
managed default working end-to-end + NT-BYOKEY(a) green + a UNIT test on the `byo` branch using a
stub credential.

#### BD-7 · Destructive migration permitted; data is dummy (DP-6) · 2026-07-04 · resolved · milestone: this-build
**Decision:** Destructive migrations are permitted during the flagship-E2E build because current DB
contents are dummy/demo data only. In practice this build only needs an **additive** migration
(`scores.gates` + `must_pass`); no destructive reset is *planned*, but I'm not blocked from one if a
cleaner schema is easier than migrating dummy rows.
**Trigger to revisit:** the moment the DB holds any real (non-demo) student attempts — flip to
additive-only from that point onwards (hard checkpoint before alpha release).

#### BD-34 · Visual identity: "aurora" violet gradient, dark-mode default · 2026-07-07 · resolved · milestone: this-build
**Decision:** Gen-Z-oriented reskin (user-requested): electric-violet primary with a violet→
fuchsia→orange "aurora" gradient as the brand accent (headline, active phase chip, progress bar,
primary CTA, student bubbles), dark theme as the DEFAULT with a light/dark toggle (next-themes),
radius 1rem, glassy blurred headers/cards. Semantic exam colours (success/warning/destructive)
and WCAG-viable contrast kept untouched — examiner credibility outranks aesthetics.
**Trigger to revisit:** alpha student feedback; any UWA-institutional branding conversation (pre-B2B).

#### BD-35 · Growth loop: training-log register, not arcade gamification · 2026-07-07 · resolved · milestone: this-build
**Decision:** User-directed ("fun to learn and grow" for next-gen students): a **training-log**
growth loop — practice streak, form trend (last 3 vs prior 3 scored attempts), best Global Score,
per-section skill growth (latest vs previous station), a Global-Score count-up reveal with a
"Personal best" chip on the debrief, and tiered celebratory framing (🔥/💪/🌱). All computed from
data already captured (attempts + scores) — no schema change; marks themselves are never invented
or altered. **Explicitly rejected:** leaderboards/cohort comparison (privacy + demotivating in a
5–10-person alpha), XP/points/mascots (undermines rubric credibility with faculty at pre-B2B).
This pulls a deliberate SLICE of the deferred "progress dashboards/trends" (BD-16) forward at the
user's direction; the full analytics suite stays deferred.
**Trigger to revisit:** post-alpha review alongside BD-16 — do streaks/growth chips correlate with
retention, and what do students ask for next?

#### BD-36 · README.md reconciled to as-built product · 2026-07-08 · resolved · milestone: this-build
**Decision:** `README.md` was never listed as a CR1/CR3/CR4 target doc and had drifted all the way
back to the pre-CR1 "Build A" product: pan-Australian positioning (USyd/UNSW/Monash/UQ), a generic
11-section SOCRATES rubric, no mention of the multi-phase engine, gates, mock/demo seams, the
key-source seam, or the growth loop. Per CLAUDE.md §8 ("the ledger wins over any conflicting
downstream doc not listed"), rewrote it to the as-built product: UWA-first framing, the
Hx→CR→Mx flagship flow, rubric-as-data, `MOCK_AI`/`DEMO_MODE` keyless dev path, accurate project
layout and scripts (`test:unit`, `e2e:acceptance`), and a pointer to `docs/` + `CLAUDE.md` as the
actual source of truth.
**Why not a CRn tag:** README.md isn't one of the docs/*.md files the CRn impact-assessment
mechanism governs, and no new *decision* was made here — this is drift correction, logged as a BD
for traceability rather than inventing an untracked CR-child tag.

#### BD-8 · MOCK_AI everywhere except the alpha URL itself · 2026-07-04 · resolved · milestone: this-build → pre-alpha flip
**Decision:** Local dev, CI, Vercel preview URLs, and the shareable demo all run with `MOCK_AI=true`
(scripted patient + examiner, no Anthropic key, zero cost). **Real Claude** (Haiku patient / Sonnet
examiner) is activated only on the alpha production URL for the 5–10 students, driven by the user's
own Anthropic key held server-side (see BD-6).
**Why:** cost containment during build/test; real AI quality at alpha where it matters.
**Trigger to revisit:** at the pre-alpha flip — set `MOCK_AI=false` + `ANTHROPIC_API_KEY` on the
production env only; verify the flip with a live Sonnet examiner probe (per NT-DEPLOY, NT-MODEL-ROUTING).

#### BD-6 · BYO key entry deferred; alpha runs on the user's Anthropic key · 2026-07-04 · deferred-revisit(before alpha release) · milestone: pre-alpha
**Decision:** The 5–10-student alpha runs on the user's own Anthropic key held server-side as the
managed key (BD-5). BYO end-user entry is not built.
**Trigger to revisit:** **BEFORE onboarding the 5–10 alpha students** — confirm cost expectations on
the user's key with real usage, and decide whether BYO entry ships with the alpha or stays deferred
past it. **Hard checkpoint at the pre-alpha gate.**

#### BD-9 · Anthropic zero-retention / no-training configuration · 2026-07-04 · open · milestone: pre-alpha
**Decision needed:** Confirm the Anthropic organisation used for the alpha has zero-retention +
no-training on before real students touch it (NFR-SEC-03).
**Why it matters:** student conversations flow to Anthropic; without this setting we're outside our
own privacy stance and the closed-beta Terms.
**Trigger to decide:** at the pre-alpha readiness review; screenshot/confirm the org setting.

#### BD-10 · Closed-beta Terms & Privacy notice content · 2026-07-04 · open · milestone: pre-alpha
**Decision needed:** Author the closed-beta T&P text (NFR-SEC-04). Boilerplate is not enough —
should cover: data flow to Anthropic, retention posture (per BD-9), disclaimer of clinical
advice, alpha-participant expectations.
**Trigger to decide:** at the pre-alpha readiness review; publish at `/legal`.

#### BD-11 · Alpha allowlist — the specific 5–10 UWA emails · 2026-07-04 · open · milestone: pre-alpha
**Decision needed:** The concrete `ALLOWLIST_EMAILS` env for production. Ties to recruitment
(ROADMAP §5).
**Trigger to decide:** at the pre-alpha readiness review; set env before flipping deployment
protection off.

#### BD-12 · Cultural review of the Aboriginal Health flagship case · 2026-07-04 · open · milestone: pre-alpha
**Decision needed:** The MVP flagship case features an Aboriginal mother (Grace) and child (Thomas)
in a rural ED setting with a diagnosis (ARF) that disproportionately affects Aboriginal and Torres
Strait Islander communities. **Before real students use this case**, obtain review by a culturally
appropriate reviewer (Aboriginal Medical Service clinician, AHW, or UWA cultural safety lead) of:
patient portrayal, examiner phrasing, model-answer framing, and the "high-risk population" language.
(This was flagged as "Deferred / When cultural reviewer engaged" in the earlier delivery log — CR3's
flagship-first strategy makes this a pre-alpha blocker for THIS case.)
**Trigger to decide:** at the pre-alpha readiness review — engage a reviewer as part of alpha prep;
absent that, defer the flagship to a non-Aboriginal-Health case or hold the alpha.

#### BD-13 · Cost/latency monitoring cadence · 2026-07-04 · open · milestone: pre-alpha (initial), post-alpha (cadence)
**Decision needed:** How cost-per-attempt (NFR-COST-02/03), first-token latency, and examiner p50/p95
are watched during the alpha. TEST_SPEC §4 says "scheduled (weekly): re-run NFR (cost drift,
availability)" — not built.
**Proposal:** manual SQL cost query after every batch of ~10 attempts during alpha; a scheduled
weekly NFR run for cost drift is a post-alpha item.

#### BD-30 · Serverless duration strategy for live scoring · 2026-07-05 · resolved · milestone: this-build (verify at pre-alpha)
**Decision:** `export const maxDuration = 60` on the two segments that invoke scoring
(`/stations/[caseId]/run/[attemptId]`, `/attempts/[id]`); examiner per-call timeout trimmed to 50s.
60s is the Hobby-plan ceiling and also valid on Pro — chosen as the plan-agnostic safe default (the
user's Vercel tier is unconfirmed). If the first call is slow AND invalid, the in-band retry may
blow the 60s window — the action then dies and the attempt stays retryable via the existing manual
"Retry scoring" button (non-destructive by design).
**Trigger to revisit:** pre-alpha NT-DEPLOY/NT-LATENCY live run — if scoring regularly needs the
retry, either move to a Pro plan with `maxDuration = 300` or adopt batch/async scoring (DQ2/BD-4).

#### BD-31 · Alpha engagement pacing — fast-follow cases · 2026-07-05 · open · milestone: pre-alpha
**Decision needed:** 5–10 students on ONE station may take a long time to reach the ~50-attempt
review checkpoint, and repeat attempts on a memorised case dilute the signal. Proposal: author 2–3
cheap follow-on YAML cases (per CR3) as soon as the live E2E loop is proven — do NOT gate case #2
on the full 50-attempt review.
**Trigger to decide:** at the pre-alpha review, once NT-DEPLOY is green.

#### BD-32 · Verify the 7-point scale's ordinal semantics against the physical UWA sheet · 2026-07-05 · resolved (superseded by CR7) · milestone: pre-alpha
**Decision needed:** The scale is stored as `PD D P BE ME AE E` mapped PD=1…E=7 "ascending
quality" — which ranks "Done" (2) BELOW "Poor" (3). A plausible reading of the real mark sheet is
that PD/D is a separate *completion* scale and P…E the *quality* scale, collapsed during
transcription. The examiner prompt teaches Sonnet this ascending order, so if the collapse is
wrong it distorts live marking (not just the analytics-only weighted total).
**Resolution (2026-07-11):** confirmed against the physical Aboriginal Health / ENT mark sheets —
exactly two separate scales, as suspected. See **CR7** for the full fix (checklist_scale +
section_scale, unified across all cases) — this BD is superseded by that entry, not separately
actioned.

#### BD-37 · LEAPS case — estimated section weights · 2026-07-08 · open · milestone: pre-alpha
**Context:** UWA source sheet for the LEAPS COVID-vaccine-counselling case (`uwa-leaps-covid-vaccine`)
labels section weights as "(weighting %)" with the percentage left blank on both the Hx and CS
sections. Only ES (10%) and GS (30%) were explicit.
**Decision taken (interim):** estimated Hx = 20%, CS = 40%, based on relative content volume and
the station's counselling-dominant focus, to let the case be schema-valid and scorable now.
**Needs:** clinician sign-off on the actual weight split before this case is used with real
students — the estimate is a placeholder, not a verified figure.

#### BD-38 · Rural GP case — estimated section weights · 2026-07-08 · open · milestone: pre-alpha
**Context:** UWA source sheet for the Rural GP STI-results case (`uwa-ruralgp-sti`) labels section
weights as "(weighting %)" with the percentage left blank on both the Hx and CS sections. Only ES
(10%) and GS (30%) were explicit.
**Decision taken (interim):** estimated Hx = 25%, CS = 35%, based on relative content volume.
**Needs:** clinician sign-off on the actual weight split before this case is used with real
students.

#### BD-39 · ED trauma case — estimated section weights (no explicit % on source) · 2026-07-08 · open · milestone: pre-alpha
**Context:** the ED trauma case (`uwa-ed-trauma-mva`) source sheet uses a structurally different
rubric layout from the other 8 classic-format cases — two large sections (History+Assessment,
Investigations+Impression) plus Management, with NO explicit percentage weight stated anywhere on
the sheet (unlike other cases which at least had "Hx 40%" etc. even if some were blank).
**Decision taken (interim):** estimated Hx+Ex = 35%, Ix = 30%, Mx = 25%, based on content volume
and clinical weight of each phase in a trauma primary/secondary survey. GS assumed at the standard
30% (not stated either).
**Needs:** clinician review of both the section split AND whether GS=30% is the right
assumption for this case, since the source sheet's silence here is more complete than the other
two (BD-37/38 at least had a "%" placeholder; this one has none).

#### BD-40 · All 10 CR6 cases (+ the flagship) ship with `provenance.reviewed_by: ""` · 2026-07-11 · open · milestone: pre-alpha
**Context:** every case in the MVP — the flagship and all 10 CR6 follow-ons — has an empty
`provenance.reviewed_by`. None has had clinician sign-off on rubric fidelity yet; the loader
(`lintCase`) warns on this (non-blocking) so it stays visible rather than silently shipping.
**Decision taken (interim):** ship with the warning rather than block seeding — clinician
bandwidth is scarce and the alpha is small/closed, so a warned, tracked gap is preferable to
delaying the whole build on 11 sign-offs at once.
**Needs:** before real students are scored against these rubrics, at minimum the cases actually
used in the alpha need a clinician's read-through (rubric weights, gate content, cultural
sensitivity where relevant — see also BD-12 for the flagship specifically). Grep
`reviewed_by: ""` across `content/cases/*/case.yaml` at the pre-alpha review to see what's still
outstanding.

#### BD-41 · Surgery FOSCE case — CXR image not sourced; needs verified open-licence image or UI fallback · 2026-07-11 · open · milestone: pre-alpha
**Context:** `uwa-surgery-acute-abdomen` references a chest X-ray showing free air under the
diaphragm (pneumoperitoneum). No authentic UWA source image exists for this case (the FOSCE
templates were text-only documents, unlike the PDF-ZIPs which had real embedded scan images).
An image-search pass found no result with confirmable licensing — search result titles/thumbnails
don't carry verifiable license metadata; a source with an explicit license tag (Wikimedia Commons
file page, or Radiopaedia's Public Domain filter) must be checked manually before any image is
placed in the repo.
**Decision needed:** Either (a) source a verified public-domain / CC0 image directly from
Wikimedia Commons or Radiopaedia (checking the licence tag on the actual file page, not a search
result), and add it at `content/cases/uwa-surgery-acute-abdomen/images/cxr-air-under-diaphragm.jpeg`;
or (b) keep the case text-only indefinitely for this finding.
**Interim UI requirement (built regardless of (a)/(b)):** the case-images route
(`/api/cases/[caseId]/images/[...path]`) plus a client-side `CardImage` component render a clear
fallback — *"Image not yet available for '<label>' — see the findings text above."* — in place of
a broken image on `onError`, rather than a broken image icon or silent omission. This fallback is
general-purpose (any future case missing an image hits the same path), not a one-off patch for
this case. **Built and verified** (2026-07-12) — the interim requirement's status is `resolved`;
only the (a)/(b) image-sourcing decision itself remains open.
**Trigger to decide:** at the pre-alpha readiness review — resolve (a) or explicitly accept (b)
before real students see this case.

#### BD-43 · CR7's checklist/section-scale value counts — built 3-pt/6-pt, not the 2-pt/5-pt worked example · 2026-07-12 · open · milestone: pre-alpha
**Context:** CR7_LEDGER_ENTRY.md's prose and worked YAML example specify `checklist_scale` as
2-point (`Partially_done`/`Done`) and `section_scale` as 5-point (`Poor`→`Excellent`, no
`Not_Attempted`) — read directly off the physical mark sheet. But the two FOSCE case files that
same entry cites as "already using the correct shape" declare 3-point (`Not_done` added) and
6-point (`Not_Attempted` added) respectively, and were built/authored before this session.
**Decision taken (interim):** built the engine (schema, scoring, examiner prompt/tool-schema,
mock, UI) against the 3-point/6-point set actually present in the FOSCE case files, not the
2-point/5-point set in CR7's prose — see the implementation note inside the CR7 ledger entry
above for the full reasoning (explicit not-done state; Not_Attempted is real content for
multi-task stations; reverting would mean destructively editing already-authored file content).
**Needs:** confirm against the physical sheet whether the 3rd checklist value / 6th section-scale
value are genuinely present (e.g. an unmarked checkbox = a real "Not_done" cell vs. simply absent)
or whether CR7's 2-pt/5-pt reading was the more literal transcription and the FOSCE files
themselves need correcting instead. Either outcome is a small, contained fix (the value sets are
defined in exactly one place each — `drizzle/schema.ts`'s `CHECKLIST_LABELS`/`SECTION_SCALE_LABELS`).
**Trigger to decide:** pre-alpha, against the same physical sheet used to resolve BD-32/CR7.

#### BD-44 · Classic-sheet weight-sum convention is inconsistent across the 8 CR6 classic-format cases · 2026-07-12 · open · milestone: pre-alpha
**Context:** the flagship's rubric convention (per D-3) is: section weights alone sum to ≈1.00,
with Empathy and Global sitting additionally "on top" (flagship total = 1.40 across
sections+ES+GS). Validating the 8 new classic-format cases against that same convention, only 2
of 8 (`uwa-ed-trauma-mva`, `uwa-ent-ssnhl` — both already flagged in BD-38/39-adjacent notes as
estimated) come close to it, and even those don't land cleanly. The other 6 — including several
whose `authenticity_notes` say weights were "transcribed verbatim," not estimated — have section
weights that sum to ≈0.60, matching a DIFFERENT convention: sections + ES + GS together ≈1.00.
**Why this isn't a bug being silently fixed:** `weightedTotal()` normalises by the actual sum of
weights used regardless of which convention a case follows, so scoring math is correct either
way — this only affects the RELATIVE proportion sections vs. ES/GS carry in the weighted total,
which is a real content-fidelity question, not an engine defect. The loader's lint warns on
`sections-alone` sums outside 0.9–1.1 for classic-format cases (matching the flagship/D-3
convention) — 6 of 8 warn.
**Decision taken (interim):** ship with the warnings rather than assume either convention is
"right" and silently renormalise content authored by an earlier session working from real sheets.
**Needs:** clinician/content review against the physical sheets for the 6 "verbatim" cases —
confirm whether their section weights are meant to be read as "100% of the mark, with ES/GS
separate" (flagship convention) or "60% of a 100% total that ES/GS complete" (their as-authored
convention). Affects: `uwa-anaesthetics-ponv`, `uwa-gensurg-postop-fever`, `uwa-leaps-covid-vaccine`
(also BD-37), `uwa-oncology-mscc`, `uwa-palliative-hf`, `uwa-ruralgp-sti` (also BD-38).
**Trigger to decide:** pre-alpha readiness review, alongside BD-37/38/39/40.

#### BD-46 · Browser→Anthropic direct access (incl. streaming) is unproven · 2026-09-22 · resolved 2026-09-25 · milestone: this-build
**Was:** whether the Anthropic API can be called directly from a browser. CR8's entire
architecture rested on this; failure meant a relay server and withdrawal of the CR.
**Resolved — PASSES.** Probed Anthropic's CORS policy directly (preflight `OPTIONS
/v1/messages`, 2026-09-25):
- **With** `anthropic-dangerous-direct-browser-access` among the requested headers → `HTTP 200`,
  `access-control-allow-origin: *`, `access-control-allow-methods` includes POST, and
  `access-control-allow-headers: content-type,x-api-key,anthropic-version,anthropic-dangerous-direct-browser-access`.
- **Without** it → `HTTP 400` and no `access-control-allow-origin`, i.e. the browser blocks.

That header is therefore the switch that enables browser access, and it is honoured for any
origin. Streaming needs no separate allowance: it is the same endpoint (`stream: true` is body
content, not a CORS-visible property) and `allow-origin: *` lets the browser read the response
body stream.
**Residual risk (low, not blocking):** a live streamed completion has not been executed
end-to-end — that needs a real key in a real browser. The sandbox's TLS interception prevents
testing the browser path here (`ERR_CERT_AUTHORITY_INVALID`, an environment artifact unrelated to
Anthropic). Confirm with a two-minute manual check once the key-entry screen exists (build step 4).

#### BD-47 · Alpha telemetry by student export + feedback form, not a central database · 2026-09-22 · resolved · milestone: pre-alpha
**Decision:** CR8 removes the server database, so the platform captures nothing centrally. Alpha
evidence is gathered instead by (a) an in-app "export/copy my session data" action producing the
transcript + marks as JSON, and (b) a feedback form surfaced at session start (so it isn't
forgotten at the end) collecting the subjective read.
**Why:** the alpha's question is whether the Sonnet examiner marks sensibly — answerable only from
real transcripts and marks. A feedback form alone captures impressions, not evidence; the export
is what makes the pilot produce reviewable data at all.
**Cost accepted:** collection is manual and opt-in; some students will not return data.
**Trigger to revisit:** if return rate is too low to support the ~50-attempt review, or when a
server exists again post-alpha.

#### BD-48 · UWA case content on an unauthenticated public deployment · 2026-09-22 · resolved 2026-09-25 · milestone: pre-alpha
**Decision (user, 2026-09-25): no access gate for this version — anyone with the link may use it,
since each user supplies their own Anthropic key.** Cost abuse is therefore impossible (there is no
platform key to drain), which was the primary objection.
**Explicitly accepted, not overlooked:** the *content* exposure is a separate matter from cost. The
case library ships inside the JavaScript bundle every visitor downloads, and case provenance is
`authentic-uwa`. Branch/repository access controls do not mitigate this — they protect source, not
the deployed bundle.
**Applied anyway (zero cost, gates no student):** `noindex` plus an unlisted URL, so the content is
not search-indexable even though it is reachable.
**Trigger to revisit:** before any distribution wider than the closed alpha cohort, and alongside
BD-40 / CLAUDE.md §10 (cases still carry `reviewed_by: ""` and lack clinician sign-off).

#### BD-49 · Who funds and issues the student Anthropic keys · 2026-09-22 · resolved 2026-09-25 · milestone: pre-alpha
**Decision (user, 2026-09-25): students bring their own key.** Framed deliberately as cost control
— each student sees and bears their own spend, and the project carries no API cost or key-custody
burden at all.
**Alternative considered and rejected:** project-issued, spend-capped keys (one per student).
Rejected in favour of the above; it would have put cost and key management back on the project.
**Cost accepted:** each student must create an Anthropic console account with billing attached.
For a non-technical audience this remains the largest adoption risk in CR8 — if uptake stalls, this
is the first thing to re-examine.
**Trigger to revisit:** if students fail to onboard because of key setup during the alpha.

#### BD-50 · `browser-only` branch divergence from `main` · 2026-09-22 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** CR8 ships as a separate long-lived branch rather than a build-target flag in one
codebase. A flag is the cleaner engineering answer and avoids drift; a branch is faster now and
keeps `main` stable while it continues to receive feedback fixes.
**Cost accepted:** the shared two-thirds (domain logic, UI) will drift between the branches, and
fixes may need applying twice.
**Trigger to revisit:** after the alpha — either fold the browser variant back in behind a flag, or
retire one of the two paths.

#### BD-51 · Browser-local storage is the only copy of a student's history · 2026-09-22 · resolved · milestone: pre-alpha
**Decision:** accept that clearing site data, switching browser, or switching device loses a
student's attempt history entirely. No sync, no account, no recovery.
**Why:** acceptable for a short pilot, and removing accounts is the entire point of CR8.
**Mitigation:** tell students plainly in-app, and make the export action prominent.
**Trigger to revisit:** post-alpha, if history loss actually bites during the pilot.

---

### Decisions with post-alpha impact (revisit after the ~50-attempt alpha review)

#### BD-2 · CR/Mx probes stay scripted, not conversational (DP-2) · 2026-07-04 · deferred-revisit(post-MVP) · milestone: post-alpha
**Decision:** No conversational LLM examiner follow-ups in the MVP.
**Trigger to revisit:** post-alpha student feedback — if AT-EXAM debriefs are consistently marked
"unfair" for missing "the examiner would have asked a follow-up", reconsider.

#### BD-14 · Follow-on UWA cases beyond the flagship (breadth) · 2026-07-04 · deferred-revisit(post-flagship-E2E) · milestone: post-alpha
**Decision:** No additional cases authored until the flagship E2E loop is proven (per CR3). After
that, the remaining UWA PDFs become cheap follow-on YAML files.
**Trigger to revisit:** flagship E2E green + alpha students want more content.

#### BD-15 · Ex / Ix interactive request loops for future cases · 2026-07-04 · deferred-revisit(per-case) · milestone: post-alpha
**Decision:** The flagship's `Ex` findings are given (`after_history` reveal); it declares no `Ix`
phase. Interactive **student-requests-exams** and **image-based Ix interpretation** interaction
models (DESIGN §4 table) aren't built. Future cases that declare Ex/Ix will need them.
**Trigger to revisit:** when a follow-on case authored per BD-14 declares Ex or Ix.

#### BD-16 · Progress dashboards / multi-attempt trends / mobile web polish · 2026-07-04 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** No dashboards, trend views, or mobile-app packaging in MVP. OVERVIEW §7 ⚪ Deferred.
**Trigger to revisit:** post-alpha review — do students ask for these? (mobile app itself sits at
long-term; responsive web works today.)

#### BD-17 · Standalone worked-example library (browsable) · 2026-07-04 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** MVP has `model_answer` shown only on the debrief of a scored attempt (per
CASE_FORMAT §6). A standalone browsable worked-examples library is deferred.
**Trigger to revisit:** post-alpha demand.

#### BD-18 · Type-B AI case generation · 2026-07-04 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** MVP authors cases by hand from real UWA sheets (Type-A). AI-generated cases (Type-B)
are deferred, though CASE_FORMAT AQ2 (AI-drafted `model_answer`) is the pilot pattern for it.
**Trigger to revisit:** post-alpha when scaling content becomes the bottleneck.

#### BD-19 · Group role-play with AI examiner · 2026-07-04 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** Deferred (OVERVIEW §7).
**Trigger to revisit:** post-alpha student interest / competitor pressure (eMedici has group mode).

#### BD-28 · ACCEPTANCE tier runs pre-deploy, not in PR-gate CI · 2026-07-05 · deferred-revisit(post-alpha) · milestone: post-alpha
**Decision:** `ci.yml` runs UNIT + INTEGRATION (`pnpm test:unit`) + typecheck + build on every
push/PR (CR5). The ACCEPTANCE tier (`pnpm e2e:acceptance`, Playwright) needs a running app + DB and
is run manually against a live URL (mock locally; production pre-deploy) instead of inside the PR
gate — a deviation from TEST_SPEC §4's "on PR → main: add ACCEPTANCE".
**Why:** no hermetic app+DB boot in CI yet; the manual pre-deploy run covers the alpha's risk.
**Trigger to revisit:** post-alpha — wire a CI job that boots Postgres + the app in mock mode and
runs the acceptance walk on PR → main.

#### BD-42 · Progression-card reveals fire only at phase BOUNDARIES, not mid-phase · 2026-07-12 · resolved · milestone: post-alpha
**Decision:** generalized the original single hardcoded Hx→`examination_findings` reveal (BD-15)
into a data-driven `after_phase`/`at_start` field on any progression card, fired as a `system`
transcript turn when the student leaves the named phase (or immediately at attempt start). This
covers every CR6 case's reveal with one mechanism instead of one-off code per case.
**What this does NOT do:** several source sheets describe reveals that happen *within* one phase
— e.g. `uwa-ed-trauma-mva`'s primary-survey findings and secondary-survey findings are both
nominally "during Ex," and `uwa-gensurg-postop-fever`'s wound findings are "during_examination."
The engine has no mid-phase/conversational trigger detection, so these cases' cards are collapsed
to fire together at the nearest phase boundary (e.g. both trauma survey cards fire entering Ex)
rather than progressively as the student describes each survey. Functionally the station still
completes and scores correctly; the findings just arrive earlier/together rather than
incrementally.
**Trigger to revisit:** if alpha students or content review flag the collapsed-reveal cases
(`uwa-ed-trauma-mva`, `uwa-gensurg-postop-fever`) as confusing or too easy (all findings visible
before the relevant question is even asked) — would need a real intra-phase trigger mechanism
(e.g. matching on the student having sent ≥1 message in the phase, or an explicit "reveal on
request" UI action) to do better.

#### BD-45 · Holistic rubric sections (CS, CS2) render as empty phase-stepper steps · 2026-07-12 · resolved · milestone: post-alpha
**Context:** a few CR6 FOSCE/classic cases (`uwa-intmed-copd-prescribing`'s `CS`,
`uwa-palliative-hf`'s `CS2`) score a "communication skill" section holistically across the WHOLE
encounter rather than at a dedicated interaction stage — there's no card or examiner question
tied to entering that phase. Since `station_phases` is currently both "the walked interaction
sequence" AND "the set of rubric sections considered active for scoring" (a section not in
`station_phases` is silently excluded from scoring), these phase codes have to stay in
`station_phases` to keep the section scoreable, which means the phase stepper shows a step with
nothing to do at it beyond clicking "Continue."
**Decision taken (interim):** keep it — a slightly awkward empty step is far cheaper than
decoupling "phases walked" from "sections scored," which would be a real engine change (two
separate case-level lists instead of one, threaded through the state machine, the runner, and the
examiner's active-section filter).
**Trigger to revisit:** post-alpha, if this UX rough edge shows up in student feedback or a
future case makes it worse (e.g. more than one holistic no-op section per station).

---

### Decisions with pre-B2B impact (revisit before the UWA institutional-licence conversation)

#### BD-3 · Gates engine end-to-end + full test strategy; clinician sign-off on gate CONTENT deferred (DP-3) · 2026-07-04 · resolved (engine) · milestone: this-build / pre-B2B (content)
**Decision:** Build the must-pass / critical-error gates feature end-to-end (schema → prompt →
scoring → mock → persistence → scorecard) with UNIT + INTEGRATION + ACCEPTANCE + NFR tests per
TEST_SPEC §4. For the alpha, gate *content* for ARF is AI-drafted from case ground truth (no
clinician sign-off yet); engine ships regardless.
**Trigger to revisit (content):** pre-B2B / any real-student use beyond the closed alpha — gate
content requires clinician review before it drives high-stakes feedback.

#### BD-20 · Examiner expert-validation harness (gold-standard cases) · 2026-07-04 · deferred-revisit(pre-B2B) · milestone: pre-B2B
**Decision:** Expert-validated gold-standard cases and an examiner-agreement harness are deferred
(OVERVIEW §6). Alpha uses the student `score_feedback` fair/unfair pulse instead.
**Trigger to revisit:** before selling to UWA as an institution — expected due-diligence question.

#### BD-21 · Payments / pricing model · 2026-07-04 · deferred-revisit(pre-B2B) · milestone: pre-B2B
**Decision:** Free-to-student throughout MVP and alpha. Any pricing (Stripe tiers etc.) waits until
the UWA B2B conversation.
**Trigger to revisit:** at the B2B pivot — the offer is institution-paid, student-free.

#### BD-22 · WCAG formal accessibility audit · 2026-07-04 · deferred-revisit(pre-B2B) · milestone: pre-B2B
**Decision:** REQUIREMENTS §4 defers formal WCAG audit; build with reasonable defaults (semantic
HTML, keyboard-usable) but no formal certification. *(2026-07-07 UX audit hardened the defaults:
aria-labels on all exam-flow controls, role=alert on errors, aria-live transcript, contrast-safe
success/warning tokens, visible mobile nav.)*
**Trigger to revisit:** institutional buyer will ask.

#### BD-33 · Hard station timer is a deliberate WCAG 2.2.1 exception · 2026-07-07 · resolved · milestone: pre-B2B
**Decision:** The station timer cannot be extended/paused by the student — a deliberate exception
to WCAG 2.2.1 (Timing Adjustable) because timed pressure IS the exam realism being practised.
Expiry is non-destructive (auto-submit for marking, transcript intact).
**Trigger to revisit:** at the BD-22 WCAG conversation — an institutional buyer may require an
accommodations mode (extended-time percentage per student), which the data model can support.

#### BD-23 · UWA champion — identify and cultivate · 2026-07-04 · open · milestone: pre-B2B
**Decision needed:** Which UWA staffer (likely the rubric source / a sympathetic lecturer) becomes
the internal champion for the B2B conversation. ROADMAP §5 lists this as an immediate action; it
IS an alpha-era action, but its DECISION belongs to the pre-B2B milestone.
**Trigger to decide:** ongoing during alpha; must have a named champion before opening the B2B
conversation.

#### BD-24 · B2B licence deal shape · 2026-07-04 · deferred-revisit(pre-B2B) · milestone: pre-B2B
**Decision:** Specific licence terms (per-student pricing, hosting, exclusivity, IP) deferred to the
B2B conversation itself.
**Trigger to revisit:** at the champion-led pitch.

#### BD-29 · Examiner consistency spot-check (cheap precursor to BD-20) · 2026-07-05 · open · milestone: pre-B2B
**Decision needed:** The fairness pulse is the only examiner-validity signal in the alpha. A cheap
strengthener before the B2B conversation: re-score a handful of captured transcripts (raw responses
are already persisted for reproducibility) and compare marks across runs — examiner *consistency*
is the first thing an institutional buyer will probe. Costs cents; needs no new infrastructure.
**Trigger to decide:** post-alpha review (run it on the ~50 captured attempts); mandatory before
the BD-20 expert-validation conversation.

---

### Decisions with pre-multi-uni impact (revisit before expanding beyond UWA)

#### BD-25 · Multi-tenancy / per-uni rubrics · 2026-07-04 · deferred-revisit(pre-multi-uni) · milestone: pre-multi-uni
**Decision:** MVP is UWA-only; no `tenant_id`, no per-uni rubric switching. DESIGN §3 notes
"nothing blocks adding it later." OVERVIEW §3 flags this as the ceiling of the "tailored to UWA"
wedge — resolved by keeping rubric as data (DESIGN §1).
**Trigger to revisit:** when a second university is on the table (usually via UWA champion's
recommendation).

---

### Long-term / vision items

#### BD-26 · Voice interface · 2026-07-04 · deferred-revisit(long-term) · milestone: long-term
**Decision:** Voice-based patient interaction is deferred (REQUIREMENTS §4). Text-only in MVP.
**Trigger to revisit:** no fixed timeline — vision item.

#### BD-27 · Native mobile app · 2026-07-04 · deferred-revisit(long-term) · milestone: long-term
**Decision:** No native iOS/Android app in MVP. Responsive web is the surface.
**Trigger to revisit:** post-alpha student demand (may push it to post-alpha) or B2B institutional
requirement (may push it to pre-B2B).
