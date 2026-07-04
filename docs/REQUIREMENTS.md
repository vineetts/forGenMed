# forGenMed — Requirements Specification

**Product:** forGenMed — AI-in-the-loop OSCE practice for UWA medical students
**Status:** Reflects the **Build B** (Vercel + Neon + Claude) product and the MVP scope in
[`ROADMAP.md`](./ROADMAP.md). Supersedes the earlier static-POC requirements.
**Last updated:** 2026-07-01

---

## 1. Introduction

### 1.1 Purpose
Specifies the Functional (FR) and Non-Functional (NFR) requirements for forGenMed. Each is
tagged with a **phase** so build scope is unambiguous. Only 🟢 MVP items are in scope now.

### 1.2 Phase legend
<!-- CR1-REQ | see DECISION_LEDGER CR1 | 2026-07-01 -->
Phased delivery is **superseded (CR1)**: the MVP is **one complete flagship station scored
end-to-end across ALL phases** — History, Examination-findings, Investigation,
Management/Counselling. Every FR below (including the former `v1.1`–`v1.3` rows) is therefore
**in the MVP**. A phase label now denotes *which section of the one flagship station* a
requirement serves — not a shipping order.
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
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-CASES-01 | List available UWA stations with specialty, difficulty, time | v1.0 | ✅ |
| FR-CASES-02 | Free-text search + specialty/difficulty filters | v1.0 | ✅ |
| FR-CASES-03 | Open a station from a card | v1.0 | ✅ |

### 2.2 Station briefing (`FR-BRIEF`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-BRIEF-01 | Show the candidate door note / brief | v1.0 | ✅ |
| FR-BRIEF-02 | Show station stats (time limit, station type) | v1.0 | ✅ |
| FR-BRIEF-03 | Start the station → Active phase, start timer | v1.0 | ✅ |

### 2.3 Active consultation — History phase (`FR-ACT`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-ACT-01 | Patient context panel (name, age, setting) | v1.0 | ✅ |
| FR-ACT-02 | Chat with the **AI patient** (Haiku), streaming replies | v1.0 | ✅ |
| FR-ACT-03 | Countdown timer with warning + expiry (non-destructive) | v1.0 | ✅ |
| FR-ACT-04 | Persist transcript server-side per turn | v1.0 | ✅ |
| FR-ACT-05 | Anti-prompt-injection guard on student utterances | v1.0 | ✅ |
| FR-ACT-06 | Finish station → Examiner scoring | v1.0 | ✅ |

### 2.4 AI patient (`FR-PAT`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-PAT-01 | Cache-friendly system prompt (role/persona/ground-truth/AU context/style) | v1.0 | ✅ |
| FR-PAT-02 | Patient reveals only what's asked; stays in character | v1.0 | ✅ |
| FR-PAT-03 | Mock fallback (keyless) for local dev / demo | v1.0 | ✅ |
| FR-PAT-04 | Model = Haiku (cost discipline) | v1.0 | 🔨 |

### 2.5 AI examiner (`FR-EXAM`) — *the moat*
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-EXAM-01 | Score transcript via forced tool-use (`submit_score`), structured JSON | v1.0 | ✅ |
| FR-EXAM-02 | Score against the **exact UWA rubric** for the active phase | v1.0 | 🔨 |
| FR-EXAM-03 | Model = Sonnet (quality where it matters) | v1.0 | 🔨 |
| FR-EXAM-04 | Persist raw examiner response for reproducibility | v1.0 | ✅ |
| FR-EXAM-05 | Coaching feedback: what was missed and why | v1.0 | ✅ |
| FR-EXAM-06 | Examiner cites transcript turns for its judgements | v1.0 | ✅ |

### 2.6 UWA rubric model (`FR-RUB`) — *exact, as data*
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-RUB-01 | Weighted sections (Hx/Ex/PS/Ix/CR/Mx/CS) stored as data (JSONB) | v1.0 | 🔨 |
| FR-RUB-02 | 7-point per-criterion scale (Partially done→Done→Poor→Below→Meets→Above→Excellent) | v1.0 | 🔨 |
| FR-RUB-03 | Empathy Score (10%) as a distinct rubric element | v1.0 | 🔨 |
| FR-RUB-04 | Global Score (0–6, 30%) with descriptors | v1.0 | 🔨 |
| FR-RUB-05 | Must-pass / critical-error gates ("feedback if ≤3") | v1.0 | 🔨 |
| FR-RUB-06 | Rubric specifics live in DATA, never hardcoded in scoring logic | v1.0 | 🔨 |

### 2.7 Scorecard & debrief (`FR-SCORE`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-SCORE-01 | Show per-section scores, weighted, with the 7-point mapping | v1.0 | 🔨 |
| FR-SCORE-02 | Show Empathy + Global scores | v1.0 | 🔨 |
| FR-SCORE-03 | Show coaching tips + turn-cited feedback | v1.0 | ✅ |
| FR-SCORE-04 | Reveal must-pass gate outcomes | v1.0 | 🔨 |

### 2.8 Student feedback loop (`FR-FB`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-FB-01 | After scoring, prompt `score_feedback` (fair/unfair + comment) | v1.0 | ✅ |
| FR-FB-02 | Persist feedback linked to the score (examiner-trust pulse) | v1.0 | ✅ |

### 2.9 Identity & access (`FR-AUTH`)
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-AUTH-01 | Clerk login | v1.0 | ✅ |
| FR-AUTH-02 | Allowlist of 5–10 alpha emails | v1.0 | 🔨 |
| FR-AUTH-03 | Auth bypass in mock/demo mode only | v1.0 | ✅ |

### 2.9a AI key source (`FR-KEY`)
<!-- CR2-REQ | see DECISION_LEDGER CR2 | 2026-07-01 -->
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-KEY-01 | Managed server-side key is the default; students need no key of their own | MVP | 🔨 |
| FR-KEY-02 | Optional BYO-key entry: a user may supply their own Anthropic key; stored server-side, never sent to the client | MVP | 🔨 |
| FR-KEY-03 | Key-source abstraction (`managed \| byo`) selects the key at call time; managed is the default path | MVP | 🔨 |

### 2.10 MVP flagship — remaining phases (in scope per CR1)
<!-- CR1-REQ | see DECISION_LEDGER CR1 | 2026-07-01 -->
| ID | Requirement | Phase | Status |
|---|---|---|---|
| FR-EX-01 | Examination phase: student states exam → system reveals findings; Ex rubric | MVP | 🔨 |
| FR-IX-01 | Investigation phase: present image/result at the right moment; Ix rubric | MVP | 🔨 |
| FR-MX-01 | Management/counselling phase; Mx + Empathy + Global + gates | MVP | 🔨 |

---

## 3. Non-Functional Requirements

### 3.1 Cost (`NFR-COST`)
<!-- CR1-NFR | see DECISION_LEDGER CR1 | 2026-07-01 -->
| ID | Requirement | Status |
|---|---|---|
| NFR-COST-01 | Haiku patient + Sonnet examiner + prompt caching | 🔨 |
| NFR-COST-02 | Target ≤ ~AU$0.05 (patient) / ≤ ~AU$0.25 (examiner) per attempt | 🔨 |
| NFR-COST-03 | Re-validate per-attempt cost with **all four phases scored** in one flagship station (CR1): a full E2E station makes more/larger examiner calls than history-only — confirm the whole attempt stays within the target envelope | 🔨 |

### 3.2 Security & privacy (`NFR-SEC`)
| ID | Requirement | Status |
|---|---|---|
| NFR-SEC-01 | No secrets in repo; keys server-side only | ✅ |
| NFR-SEC-02 | No real patient PII sent to the LLM | 🔨 |
| NFR-SEC-03 | Anthropic zero-retention / no-training enabled | 🔨 |
| NFR-SEC-04 | Closed-beta Terms & Privacy notice | 🔨 |
| NFR-SEC-05 | BYO Anthropic keys handled server-side only — never exposed to the client or logs <!-- CR2-REQ | see DECISION_LEDGER CR2 | 2026-07-01 --> | 🔨 |

### 3.3 Regulatory (`NFR-REG`)
| ID | Requirement | Status |
|---|---|---|
| NFR-REG-01 | Education/exam-practice framing only — never diagnostic/CDS | 🔨 |
| NFR-REG-02 | Disclaimer on every case | 🔨 |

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
