# forGenMed — Decision Ledger & Change Control

**Status:** AUTHORITATIVE record of decisions. On any conflict with another doc, THIS wins.
**Last updated:** 2026-07-01

> **How this works (for Claude Code — see CLAUDE.md §Change Control):**
> - Each change is a `CRn` entry with an **impact assessment** listing child IDs (e.g. `CR1-REQ`).
> - When a CR is `STATUS: propagating`, Claude Code applies each impact to its target doc, stamps
>   the matching `CRn-xxx` tag at the change site (HTML comment), and ticks the box here.
> - A CR is `done` only when every child ID appears in its target (verify: `grep -rn "CRn-"`).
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

### CR1 · Drop phased delivery — build one COMPLETE E2E station · 2026-07-01 · STATUS: propagating (5/6 placed — CR1-TEST blocked on missing TEST_SPEC.md)
**Decision:** MVP is no longer "History phase first, then light up Ex/Ix/Mx over 13 weeks." MVP is
ONE flagship case (Aboriginal Health) built **complete end-to-end across all phases**, scored
against the full UWA rubric. Additional cases are cheap follow-ons after the E2E loop works once.
**Rationale:** a complete station is the true test of the moat (examiner quality across ALL
phases, incl. the hard management/counselling judgment). History-only never tested that.
**Impact assessment:**
```
CR1-REQ    → REQUIREMENTS.md  — remove v1.0–v1.3 phase tags; all FR (Hx/Ex/Ix/Mx) are MVP     [x]
CR1-DESIGN → DESIGN.md        — phase state machine runs ALL phases in MVP (not Hx-only)       [x]
CR1-ROAD   → ROADMAP.md       — replace phased schedule with "flagship E2E, then add cases"    [x]
CR1-TEST   → TEST_SPEC.md     — ship gate = full E2E flagship (all phases), not Hx-only        [ ]  ⚠ BLOCKED — TEST_SPEC.md does not exist yet
CR1-NFR    → REQUIREMENTS.md  — recheck per-attempt cost with all 4 phases scored              [x]
CR1-OVER   → OVERVIEW.md      — §7 tiers: MVP = complete flagship station                       [x]
```
**Supersedes:** the earlier "Option B via phased delivery (Hx first)" decision.

### CR2 · Support BYO Anthropic key (optional), managed key default · 2026-07-01 · STATUS: propagating (4/5 placed — CR2-TEST blocked on missing TEST_SPEC.md)
**Decision:** Carry forward Build A's bring-your-own-key capability as an OPTIONAL path. Default
experience uses a managed server-side key (frictionless; alpha cost is trivial). Build the
key-source abstraction (managed | byo) now; don't force BYO on students.
**Rationale:** BYO is the cost escape-valve at scale (hundreds of students → their keys) and lets
power users go unlimited. Cheap to keep now, expensive to retrofit. Access-first ⇒ managed default.
**Impact assessment:**
```
CR2-DESIGN → DESIGN.md        — key-source abstraction (managed|byo); BYO opt-in; keys server-side [x]
CR2-REQ    → REQUIREMENTS.md  — FR for optional BYO-key entry; NFR-SEC for BYO handling            [x]
CR2-TEST   → TEST_SPEC.md     — test: managed default works; BYO path works; no key in client      [ ]  ⚠ BLOCKED — TEST_SPEC.md does not exist yet
CR2-OVER   → OVERVIEW.md      — §6 key technical decisions: state managed-default/BYO-optional     [x]
CR2-ROAD   → ROADMAP.md       — MVP note: managed key only for alpha; BYO seam built, not required [x]
```

### CR3 · Flagship-first content strategy · 2026-07-01 · STATUS: done
**Decision:** Build depth-first — one excellent complete case (Aboriginal Health) before breadth.
Additional cases are authored (YAML) once the E2E engine works, as low-effort follow-ons.
**Rationale:** de-risk the whole loop on one case; fail cheap, fix once; case #2 is then data-entry.
**Impact assessment:**
```
CR3-ROAD   → ROADMAP.md       — MVP = flagship only; "add cases" is post-E2E, cheap               [x]
CR3-CASE   → CASE_FORMAT.md   — confirm Aboriginal Health as the seeded flagship reference        [x]
CR3-OVER   → OVERVIEW.md      — content plan: flagship-first, then follow-on cases                 [x]
```
