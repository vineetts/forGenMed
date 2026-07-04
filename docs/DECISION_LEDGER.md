# forGenMed — Decision Ledger & Change Control

**Status:** AUTHORITATIVE record of decisions. On any conflict with another doc, THIS wins.
**Last updated:** 2026-07-01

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
*Not built yet — see `docs/FLAGSHIP_E2E_IMPLEMENTATION_PLAN.md`.*
**Supersedes:** the earlier "Option B via phased delivery (Hx first)" decision.

### CR2 · Support BYO Anthropic key (optional), managed key default · 2026-07-01 · STATUS: docs-synced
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
                                BYO path works, no key in client bundle or logs; NT-BYOKEY green [ ]
```
*Not built yet — see `docs/FLAGSHIP_E2E_IMPLEMENTATION_PLAN.md` §5.*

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

---

## Build-time decisions log (`BD-n`) — review before alpha release

> **Purpose:** small build-time decisions that don't warrant a full CR (no doc-propagation impact
> map) but still need to be recorded so they can be **reviewed before the alpha release** to the
> 5–10 UWA students. Every `deferred-revisit` entry MUST be revisited at the pre-release gate; every
> `resolved` entry documents what was decided and why. **See CLAUDE.md §11.**
>
> **Format:** `BD-n · title · date · status: resolved | open | deferred-revisit(trigger)`.
> On resolution, note the outcome and (if applicable) what triggers a future revisit.
>
> **Pre-release review gate (must complete before onboarding real students):**
> `grep -n "deferred-revisit" docs/DECISION_LEDGER.md` → each hit is a decision to reopen with
> the user before flipping the alpha on.

### BD-1 · CR & Mx = scripted examiner-probe phases (DP-1) · 2026-07-04 · resolved
**Decision:** CR and Mx run as scripted examiner-probe phases: the runner presents the authored
`examiner.questions` for that phase; the student answers free text; answers are persisted as
`transcript_turns` stamped with the phase; the single end-of-station Sonnet call scores them against
the phase's rubric section using `questions[].model` as the marking key.
**Why:** deterministic, cheap, testable; matches how the case YAML already splits Q1 (CR) / Q2 (Mx).

### BD-2 · CR/Mx probes stay scripted, not conversational (DP-2) · 2026-07-04 · deferred-revisit(post-MVP)
**Decision:** No conversational LLM examiner follow-ups in the MVP.
**Trigger to revisit:** post-MVP student feedback — if AT-EXAM debriefs are consistently marked
"unfair" for missing "the examiner would have asked a follow-up", reconsider.

### BD-3 · Gates engine end-to-end + full test strategy; clinician sign-off on gate CONTENT deferred (DP-3) · 2026-07-04 · resolved (engine); deferred-revisit (content)
**Decision:** Build the must-pass / critical-error gates feature end-to-end (schema → prompt →
scoring → mock → persistence → scorecard) with UNIT + INTEGRATION + ACCEPTANCE + NFR tests per
TEST_SPEC §4. For the alpha, gate *content* for ARF is AI-drafted from case ground truth (no
clinician sign-off yet); engine ships regardless.
**Trigger to revisit (content):** pre-B2B / any real-student use beyond the closed alpha — gate
content requires clinician review before it drives high-stakes feedback.

### BD-4 · Single sync Sonnet scoring call at end of station (DP-4) · 2026-07-04 · resolved
**Decision:** One end-of-station Sonnet call over the full multi-phase transcript (not per-phase).
Re-measure per-attempt cost on a full [Hx,CR,Mx] run (NFR-COST-03) and confirm within envelope.
**Trigger to revisit:** NFR-COST-03 fails → consider batch API (~50% cheaper) or partial per-phase
scoring.

### BD-5 · CR2 = `resolveKey` seam + managed default; BYO entry UI NOT built for MVP (DP-5) · 2026-07-04 · resolved (seam); see BD-6 (BYO)
**Decision:** Build `src/lib/key-source.ts` (`resolveKey(userId) → { source, apiKey }`); both AI
paths consume it; managed default returns `env.ANTHROPIC_API_KEY`. No BYO settings UI, no BYO
storage table, no BYO submit action in this build. CR2's BUILD-gate satisfaction is the seam +
managed default working end-to-end + NT-BYOKEY(a) green + a UNIT test on the `byo` branch using a
stub credential.

### BD-6 · BYO key entry deferred; alpha runs on the user's Anthropic key · 2026-07-04 · deferred-revisit(before alpha release)
**Decision:** The 5–10-student alpha runs on the user's own Anthropic key held server-side as the
managed key (BD-5). BYO end-user entry is not built.
**Trigger to revisit:** **BEFORE onboarding the 5–10 alpha students** — confirm cost expectations on
the user's key with real usage, and decide whether BYO entry ships with the alpha or stays deferred
past it. **This entry is a hard checkpoint at the pre-release gate.**

### BD-7 · Destructive migration permitted; data is dummy (DP-6) · 2026-07-04 · resolved
**Decision:** Destructive migrations are permitted during the flagship-E2E build because current DB
contents are dummy/demo data only. In practice this build only needs an **additive** migration
(`scores.gates` + `must_pass`); no destructive reset is *planned*, but I'm not blocked from one if a
cleaner schema is easier than migrating dummy rows.
**Trigger to revisit:** the moment the DB holds any real (non-demo) student attempts — flip to
additive-only from that point onwards. This entry becomes a hard checkpoint at the pre-release gate.
