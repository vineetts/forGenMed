# forGenMed — Requirements Specification

**Product:** forGenMed — AI-in-the-loop OSCE practice for UWA medical students
**Status:** Reflects the **Build B** (Vercel + Neon + Claude) product and the MVP scope in
[`ROADMAP.md`](./ROADMAP.md). Supersedes the earlier static-POC requirements.
**Last updated:** 2026-07-05

---

## 1. Introduction

### 1.1 Purpose
Specifies the Functional (FR) and Non-Functional (NFR) requirements for forGenMed. Each is
tagged with a **phase** so build scope is unambiguous. Only 🟢 MVP items are in scope now.

### 1.2 Phase legend
<!-- CR1-REQ | see DECISION_LEDGER CR1 | 2026-07-01 -->
<!-- CR4-REQ | see DECISION_LEDGER CR4 | 2026-07-05 -->
Phased delivery is **superseded (CR1)**: the MVP is **one complete flagship station scored
end-to-end across ALL phases** — History, Examination-findings, Investigation,
Management/Counselling. Every FR below (including the former `v1.1`–`v1.3` rows) is therefore
**in the MVP** — the Phase column reads `MVP` throughout. Deferred items live in §4 and
OVERVIEW §7, not in a phase tag.
- 🔭 **Deferred** — parked (see OVERVIEW §7)

### 1.3 Status legend
✅ built · 🔨 to build for the tagged phase · ⚠️ partial/constrained · 🔭 deferred

### 1.4 Architecture snapshot
| Aspect | Implementation |
|---|---|
| Framework | Next.js 15 (App Router), React 19, TypeScript |
| DB / ORM | Postgres on Neon · Drizzle |
| Auth | Clerk (allowlist for alpha; bypassed in mock mode) |
| AI | Anthropic Claude — **Haiku patient / Sonnet examiner** + prompt caching (mock fallback) |
| Hosting | Vercel (+ per-branch preview); keyless local mock mode |
| Persistence | Server-side: attempts, transcripts, scores, `score_feedback` |

---

## 2. Functional Requirements

### 2.1 Case library (`FR-CASES`)
<!-- CR6-REQ | see DECISION_LEDGER CR6 | 2026-07-08 -->
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-CASES-01 | List available UWA stations with specialty, difficulty, time — **11 cases** in MVP scope (the flagship + 10 CR6 follow-ons) | MVP | ✅ |
| FR-CASES-02 | Free-text search + specialty/difficulty filters | MVP | ✅ |
| FR-CASES-03 | Open a station from a card | MVP | ✅ |
| FR-CASES-04 | Show optional year/body-system/provenance badges per case (source-sheet vintage; authentic-UWA vs AI-generated) | MVP | ✅ |

### 2.2 Station briefing (`FR-BRIEF`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-BRIEF-01 | Show the candidate door note / brief | MVP | ✅ |
| FR-BRIEF-02 | Show station stats (time limit, station type) | MVP | ✅ |
| FR-BRIEF-03 | Start the station → Active phase, start timer | MVP | ✅ |

### 2.3 Active consultation — History phase (`FR-ACT`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-ACT-01 | Patient context panel (name, age, setting) | MVP | ✅ |
| FR-ACT-02 | Chat with the **AI patient** (Haiku), streaming replies | MVP | ✅ |
| FR-ACT-03 | Countdown timer with warning + expiry (non-destructive) | MVP | ✅ |
| FR-ACT-04 | Persist transcript server-side per turn | MVP | ✅ |
| FR-ACT-05 | Anti-prompt-injection guard on student utterances | MVP | ✅ |
| FR-ACT-06 | Finish station → Examiner scoring | MVP | ✅ |

### 2.4 AI patient (`FR-PAT`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-PAT-01 | Cache-friendly system prompt (role/persona/ground-truth/AU context/style) | MVP | ✅ |
| FR-PAT-02 | Patient reveals only what's asked; stays in character | MVP | ✅ |
| FR-PAT-03 | Mock fallback (keyless) for local dev / demo | MVP | ✅ |
| FR-PAT-04 | Model = Haiku (cost discipline) | MVP | ✅ |

### 2.5 AI examiner (`FR-EXAM`) — *the moat*
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-EXAM-01 | Score transcript via forced tool-use (`submit_score`), structured JSON | MVP | ✅ |
| FR-EXAM-02 | Score against the **exact UWA rubric** for the active phase | MVP | ✅ |
| FR-EXAM-03 | Model = Sonnet (quality where it matters) | MVP | ✅ |
| FR-EXAM-04 | Persist raw examiner response for reproducibility | MVP | ✅ |
| FR-EXAM-05 | Coaching feedback: what was missed and why | MVP | ✅ |
| FR-EXAM-06 | Examiner cites transcript turns for its judgements | MVP | ✅ |

### 2.6 UWA rubric model (`FR-RUB`) — *exact, as data*
<!-- CR7-REQ | see DECISION_LEDGER CR7 | 2026-07-11 -->
<!-- CR6-REQ | see DECISION_LEDGER CR6 | 2026-07-08 -->
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-RUB-01 | Weighted sections (Hx/Ex/Ix/CR/Mx/CS/…) stored as data (JSONB) | MVP | ✅ |
| FR-RUB-02 | Two independent scales, not one flat ladder: a 3-point per-criterion checklist (Not done→Partially done→Done) and a 6-point section-overall quality scale (Not Attempted→Poor→Below→Meets→Above→Excellent) | MVP | ✅ |
| FR-RUB-03 | Empathy Score (10%, section-scale) as a distinct rubric element — omitted for no-patient stations | MVP | ✅ |
| FR-RUB-04 | Global Score with descriptors, on the station's own scale (e.g. 0–6 classic, 1–5 FOSCE); contributes to the weighted total only when the sheet says so | MVP | ✅ |
| FR-RUB-05 | Must-pass / critical-error gates ("feedback if ≤3") *(engine + 3 ARF gates; gate-content sign-off pre-B2B — BD-3)* | MVP | ✅ |
| FR-RUB-06 | Rubric specifics live in DATA, never hardcoded in scoring logic | MVP | ✅ |
| FR-RUB-07 | FOSCE-template stations (CR6) add an Overall Process/Performance component (section-scale, weighted) alongside the sections | MVP | ✅ |

### 2.7 Scorecard & debrief (`FR-SCORE`)
<!-- CR7-REQ | see DECISION_LEDGER CR7 | 2026-07-11 -->
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-SCORE-01 | Show per-section scores, weighted, with the checklist mapping (criteria) and the section-scale mapping (section overall) shown as two DISTINCT legends, not one shared 7-point scale | MVP | ✅ |
| FR-SCORE-02 | Show Empathy + Global (+ Overall Process/Performance, when the station declares it) scores | MVP | ✅ |
| FR-SCORE-03 | Show coaching tips + turn-cited feedback | MVP | ✅ |
| FR-SCORE-04 | Reveal must-pass gate outcomes | MVP | ✅ |
| FR-SCORE-05 | Model-answer worked-example view on the debrief of a scored attempt (not a browsable library) | MVP | ✅ |

### 2.8 Student feedback loop (`FR-FB`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-FB-01 | After scoring, prompt `score_feedback` (fair/unfair + comment) | MVP | ✅ |
| FR-FB-02 | Persist feedback linked to the score (examiner-trust pulse) | MVP | ✅ |

### 2.9 Identity & access (`FR-AUTH`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-AUTH-01 | Clerk login | MVP | ✅ |
| FR-AUTH-02 | Allowlist of 5–10 alpha emails *(mechanism built; the actual 5–10 emails are set at pre-alpha — BD-11)* | MVP | ✅ |
| FR-AUTH-03 | Auth bypass in mock/demo mode only | MVP | ✅ |

### 2.9a AI key source (`FR-KEY`)
<!-- CR2-REQ | see DECISION_LEDGER CR2 | 2026-07-01 -->
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-KEY-01 | Managed server-side key is the default; students need no key of their own | MVP | ✅ |
| FR-KEY-02 | Optional BYO-key entry: a user may supply their own Anthropic key; stored server-side, never sent to the client *(seam branch reachable; entry UI + encrypted store deferred — BD-6)* | MVP | ⚠️ |
| FR-KEY-03 | Key-source abstraction (`managed \| byo`) selects the key at call time; managed is the default path | MVP | ✅ |

### 2.10 MVP flagship — remaining phases (in scope per CR1)
<!-- CR1-REQ | see DECISION_LEDGER CR1 | 2026-07-01 -->
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-EX-01 | Examination phase: student states exam → system reveals findings; Ex rubric *(after_history findings-reveal built; interactive request loop is per-case future work — BD-15)* | MVP | ⚠️ |
| FR-IX-01 | Investigation phase: present image/result at the right moment; Ix rubric *(flagship declares no Ix phase; interaction model deferred — BD-15)* | MVP | ⚠️ |
| FR-MX-01 | Management/counselling phase; Mx + Empathy + Global + gates | MVP | ✅ |

---

## 3. Non-Functional Requirements

### 3.1 Cost (`NFR-COST`)
<!-- CR1-NFR | see DECISION_LEDGER CR1 | 2026-07-01 -->
| ID | Requirement | Status |
|---|---|---|
| NFR-COST-01 | Haiku patient + Sonnet examiner + prompt caching | ✅ |
| NFR-COST-02 | Target ≤ ~AU$0.05 (patient) / ≤ ~AU$0.25 (examiner) per attempt *(measure on live attempts at pre-alpha — BD-13)* | 🔨 |
| NFR-COST-03 | Re-validate per-attempt cost with **all four phases scored** in one flagship station (CR1): a full E2E station makes more/larger examiner calls than history-only — confirm the whole attempt stays within the target envelope *(pre-alpha — BD-13)* | 🔨 |

### 3.2 Security & privacy (`NFR-SEC`)
| ID | Requirement | Status |
|---|---|---|
| NFR-SEC-01 | No secrets in repo; keys server-side only | ✅ |
| NFR-SEC-02 | No real patient PII sent to the LLM *(all case content is authored/synthetic)* | ✅ |
| NFR-SEC-03 | Anthropic zero-retention / no-training enabled *(confirm the Anthropic org setting — BD-9)* | 🔨 |
| NFR-SEC-04 | Closed-beta Terms & Privacy notice *(pages live at /legal + /closed-beta; content authoring — BD-10)* | ⚠️ |
| NFR-SEC-05 | BYO Anthropic keys handled server-side only — never exposed to the client or logs <!-- CR2-REQ | see DECISION_LEDGER CR2 | 2026-07-01 --> *(seam enforces server-side-only; BYO store not built — BD-6)* | ⚠️ |

### 3.3 Regulatory (`NFR-REG`)
| ID | Requirement | Status |
|---|---|---|
| NFR-REG-01 | Education/exam-practice framing only — never diagnostic/CDS | ✅ |
| NFR-REG-02 | Disclaimer on every case | ✅ |

### 3.4 Data capture (`NFR-DATA`)
| ID | Requirement | Status |
|---|---|---|
| NFR-DATA-01 | Server-side attempts, transcripts, timings, scores | ✅ |
| NFR-DATA-02 | Data queryable for alpha review (~50 attempts) | ✅ |

### 3.5 Reliability & build (`NFR-BUILD`)
| ID | Requirement | Status |
|---|---|---|
| NFR-BUILD-01 | Reproducible build; typecheck clean | ✅ |
| NFR-BUILD-02 | CI (typecheck + build, no secrets) | ✅ |
| NFR-BUILD-03 | Turnkey self-seeding Vercel + Neon deploy | ✅ |
| NFR-BUILD-04 | Local mock mode (keyless) | ✅ |
| NFR-BUILD-05 | **Deployment Protection disabled → public URL** | 🔨 |

---

## 4. Deferred (out of scope now)
Multi-attempt history/trends · progress analytics · group role-play · multi-tenancy / per-uni
rubrics · payments · mobile app · voice · examiner expert-validation harness · WCAG formal audit.
See OVERVIEW §7 for the full deferred list and rationale.

---

## 5. The MVP acceptance gate
<!-- CR1-REQ | see DECISION_LEDGER CR1 | 2026-07-01 -->
The MVP is "done" when: a UWA final-year can log in and take the **Aboriginal Health flagship
station end-to-end across all phases** (history with the AI patient → examination findings →
investigation → management/counselling), receive a Sonnet-examiner score against the **exact full
UWA rubric (as data)** — per-section marks + Empathy + Global + gate outcomes — see coaching **and
the model-answer worked example**, and rate it fair/unfair — all captured server-side, on a public
URL, within cost targets. *(Supersedes the earlier history-only gate, per CR1.)*
