# Browser-Only Alpha — Implementation Plan

<!-- CR8-PLAN | see DECISION_LEDGER CR8 | 2026-09-22 -->

> Plan for the `browser-only` branch. Governed by **CR8**. `main` keeps the hosted
> (Vercel + Neon + Clerk) architecture and is unaffected by anything here.

## 1. Goal and scope boundary

Ship the alpha vehicle: a **fully client-side** forGenMed that students reach by clicking a link
and that then runs entirely in their own browser — no login, no server, no database, no platform
API key.

**In scope:** all 11 stations, the real Haiku patient, the real Sonnet examiner against the exact
UWA rubric, local score history, session export.

**Explicitly out of scope:** accounts, cross-device sync, central analytics, the allowlist, CI/CD
for a server, anything requiring infrastructure time.

**The alpha question this must answer:** *does the Sonnet examiner mark sensibly against the real
rubric?* Every decision below is subordinate to preserving that.

---

## 2. Gate 0 — the blocking spike (BD-46) — **PASSED 2026-09-25**

Anthropic's CORS policy was probed directly (preflight `OPTIONS /v1/messages`):

| Requested headers | Result |
|---|---|
| include `anthropic-dangerous-direct-browser-access` | `200` · `access-control-allow-origin: *` · POST allowed · all four headers allowed |
| omit it | `400`, no `access-control-allow-origin` → browser blocks |

That header is the switch enabling browser access, honoured for any origin. Streaming needs no
separate allowance — same endpoint, `stream: true` is body content, and `allow-origin: *` lets the
browser read the response body stream.

**Remaining confirmation (low risk, fold into build step 4):** execute one live streamed completion
with a real key in a real browser. Not doable in the dev sandbox, whose TLS interception breaks the
browser path (`ERR_CERT_AUTHORITY_INVALID` — an environment artifact, unrelated to Anthropic).

**Still true if that check ever fails:** a relay server would be required, which defeats CR8 — stop
and report rather than quietly reintroducing a server.

---

## 3. Inventory — what survives vs what gets rebuilt

### Survives untouched (the majority of the value)

| Area | Files | Why it ports cleanly |
|---|---|---|
| Scoring math | `src/lib/scoring.ts` | imports only types/constants from `drizzle/schema` — verified, no DB client |
| Phase machine | `src/server/phase.ts` | same — pure functions over case data |
| Rubric/case model | `drizzle/schema.ts` (types), `content/cases/_schema.ts` | type-level + Zod validation, no runtime DB dependency |
| Prompt builders | `src/ai/prompts/**` | pure string construction |
| Examiner tool schema + validation | `src/ai/prompts/examiner-tool-schema.ts` | pure Zod + semantic checks |
| Keyless mock | `src/ai/mock.ts` | pure — becomes the no-key fallback |
| Case content | `content/cases/*/case.yaml` | unchanged; only the *loading* mechanism changes |
| All UI | `src/components/**`, the Aurora design system | presentation only |
| Stats/growth loop | `src/lib/stats.ts` | pure functions over attempt arrays |

### Rebuilt

| Area | Current | Becomes |
|---|---|---|
| Persistence | Drizzle + Postgres (`src/lib/db.ts`, `src/server/attempts.ts`, `src/server/cases.ts`) | IndexedDB store, same query signatures |
| Mutations | 5 server actions (`src/actions/*`) | plain async client functions |
| Patient streaming | `src/app/api/patient/stream/route.ts` | direct browser→Anthropic stream |
| Key resolution | `src/lib/key-source.ts` (server-only by contract) | browser storage, entered by the student |
| Auth | `src/lib/auth.ts`, `middleware.ts`, Clerk | **deleted** |
| Case images | auth-gated API route | static files under `public/` |

### Deleted outright

`middleware.ts` · `src/lib/auth.ts` · `src/lib/key-source.ts` · `src/app/sign-in/**` ·
`src/app/sign-up/**` · `src/app/closed-beta/**` · `src/app/api/**` (all three routes) ·
Clerk dependency · Neon/`pg` dependencies.

---

## 4. Module layout

```
src/
  lib/
    store/
      db.ts            IndexedDB open/upgrade; object stores: attempts, turns, scores, profile
      attempts.ts      mirrors src/server/attempts.ts signatures
      cases.ts         reads the generated static module (no async DB)
      export.ts        session → JSON (BD-47)
    key.ts             get/set/clear the student's Anthropic key (browser storage)
  ai/
    client.ts          Anthropic client from the stored key (dangerouslyAllowBrowser)
    patient.ts         streams in-browser; same PatientStreamHandle shape
    examiner.ts        unchanged logic, browser client, same validate-and-retry-once
  generated/
    cases.ts           build-time output — validated case data as a typed module
  attempt/             the 5 former server actions, as client functions
scripts/
  build-cases.ts       YAML → src/generated/cases.ts + copy images → public/cases/
```

**Design rule:** the store layer mirrors the existing `src/server/*` function signatures
(`listCases`, `getCaseById`, `listUserAttempts`, `getAttemptWithCase`, `getTranscript`,
`nextTurnNo`, `getScore`). Call sites then change as little as possible, and the diff stays
reviewable.

**Invariants to re-implement** (currently enforced by Postgres constraints, per `drizzle/schema.ts`):
- `UNIQUE(attempt_id, turn_no)` — turn numbering must stay citation-stable for examiner evidence.
- `UNIQUE(attempt_id)` on scores — one score per attempt, ever.
- Single-browser execution removes the concurrency races the server code defends against
  (`scoring_started_at` claims, insert-conflict retries), so those can simplify — but the
  *uniqueness* guarantees must hold, because the examiner cites turn numbers.

---

## 5. Route restructure (forced by static export)

Static export cannot pre-render a path segment whose value is created at runtime.

| Route | Action |
|---|---|
| `/`, `/about`, `/legal` | keep |
| `/cases` | keep (client) |
| `/cases/[id]` | keep — `generateStaticParams` over the 11 known case ids |
| `/dashboard`, `/attempts` | keep (client, reads IndexedDB) |
| `/attempts/[id]` | → `/attempts/view?id=<uuid>` (query param) |
| `/stations/[caseId]/run/[attemptId]` | → `/station?case=<id>&attempt=<uuid>` |
| `/sign-in`, `/sign-up`, `/closed-beta`, `/api/**` | delete |

`next.config.ts` gains `output: "export"` and drops the `serverActions` block.

---

## 6. Build order

| # | Step | Gate |
|---|---|---|
| 0 | **Spike (§2)** | blocking — stop if direct access fails |
| 1 | `scripts/build-cases.ts`; generated case module; images → `public/` | all 11 cases validate via existing Zod schema |
| 2 | IndexedDB store layer + invariants | unit tests for turn-numbering and one-score-per-attempt |
| 3 | Key entry/storage + `ai/client.ts`; mock fallback when no key | can save, use, and clear a key |
| 4 | Port patient streaming to browser | a live Hx turn streams from Haiku |
| 5 | Port examiner to browser | a real station scores end-to-end, validated tool call |
| 6 | Port the 5 mutations; convert pages to client components; route restructure | full station runs start→debrief |
| 7 | Session export + feedback-form hook (BD-47) | export produces transcript + marks JSON |
| 8 | `output: "export"`; Vercel static project; Deployment Protection (BD-48) | static build serves the whole flow |
| 9 | Acceptance walkthrough against the static build + scoring parity vs `main` | CR8-BUILD gate |

---

## 7. Implementation-level FR/NFR

| ID | Requirement | Acceptance criteria |
|---|---|---|
| FR-BO-01 | Student supplies their own Anthropic key | Key can be entered, persisted across reloads, and cleared. App is usable in mock mode with no key. |
| FR-BO-02 | Full case library available client-side | All 11 stations load and start with no network call to any forGenMed-owned service. |
| FR-BO-03 | Attempt lifecycle persists locally | start → phase advance → probe answers → finish survives a page reload at every step. |
| FR-BO-04 | Patient turns stream from Haiku in-browser | Tokens render incrementally; the completed turn persists with a unique turn number. |
| FR-BO-05 | Examiner scores in-browser | Sonnet returns a schema-valid, semantically-validated score; one retry on invalid output; failure leaves the attempt retryable and persists no partial score. |
| FR-BO-06 | Session export | One action yields JSON containing the transcript (with turn numbers) and all marks. |
| FR-BO-07 | Local score history | Dashboard streak/form/personal-best and the debrief render from IndexedDB, matching `main`'s behaviour. |
| NFR-BO-01 | No server runtime | `output: "export"` build serves the complete flow from static files. |
| NFR-BO-02 | Key confidentiality | The key is sent only to `api.anthropic.com`; it is never logged, never embedded in the bundle, and is clearable. |
| NFR-BO-03 | Scoring parity with `main` | Unit suites for `scoring.ts` and `phase.ts` pass unchanged; identical inputs produce identical marks on both branches. |
| NFR-BO-04 | Deployment exposure | No access gate — anyone with the link may use it (BD-48). The deployment sets `noindex` and the URL stays unlisted, so case content is not search-indexable. |

---

## 8. Accepted losses (recorded, not discovered later)

- **No central analytics** — evidence arrives only via student export + feedback form (BD-47).
- **History is per-browser** — clearing site data or switching device loses it (BD-51).
- **Students fund their own keys** — deliberate cost control; the main adoption risk (BD-49).
- **Branch divergence** — shared code will drift from `main` (BD-50).
- **Case content is readable by anyone with the link** — no gate by decision; `noindex` only
  limits discovery, not access (BD-48). Revisit before any distribution wider than the alpha
  cohort, alongside BD-40 and CLAUDE.md §10 (cases still lack clinician sign-off).
