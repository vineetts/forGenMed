# forGenMed
## An AI Clinical Examiner for Australian Medical Students
### Executive Brief · July 2026

---

## Executive summary

Australian medical students sit high-stakes **OSCEs** (Objective Structured Clinical
Examinations) — timed, role-played clinical encounters marked against a strict rubric — yet have
almost no way to *rehearse* them affordably and on demand. At the University of Western Australia
(UWA), practice resources amount to a handful of static case PDFs and scarce peer role-play.

**forGenMed** closes that gap. A student consults a realistic **AI patient**, then an **AI
examiner** reads the actual conversation and marks it against **UWA's exact OSCE rubric** —
delivering examiner-grade, personalised feedback in seconds, alone, unlimited, at a cost of
cents per attempt.

The product is **built and one step from live**. The immediate goal is deliberately modest: a
small, genuinely useful tool for **5–10 UWA final-year students** within 1–3 months, validated by
real usage. The longer arc — earned only if demand appears — is to grow across Australian medical
schools and, ultimately, license the platform to universities as a low-cost way to run OSCE
practice at scale.

This is a **bootstrapped, access-first project**: affordability and student value come first; the
business is a consequence of demand, not its driver.

---

## 1. The problem

- **OSCEs are decisive and stressful.** Passing requires fluent, structured clinical
  conversations under time pressure — a *performance* skill that improves only with repetition.
- **Practice is scarce and uneven.** Options are expensive weekend courses, hard-to-schedule peer
  role-play, and a small library of static PDFs. None offer *interactive rehearsal with feedback*.
- **Self-marking doesn't work.** A student practising alone can't reliably judge what they missed
  — not knowing is the very reason they need practice.
- **The result:** students walk into OSCEs under-rehearsed, and universities spend heavily running
  physical practice stations (actors, examiners, rooms, scheduling).

---

## 2. The solution

forGenMed turns a static case into a **living encounter**:

1. **Consult an AI patient.** The student takes a history from a simulated patient that responds
   dynamically and only reveals what's asked — like the real exam.
2. **Get marked by an AI examiner.** At the end, an AI examiner reads the transcript and scores it
   against UWA's exact rubric — per-section marks, an empathy score, a global impression, and
   must-pass safety gates.
3. **Learn from examiner-grade feedback.** The student sees precisely what they missed, why it
   mattered, and how a strong candidate would have performed — with the examiner citing specific
   moments in their own conversation.

The experience is available any time, repeatable without limit, and costs a few cents per attempt
to run.

---

## 3. Why it's different — and defensible

The Australian market has a strong incumbent, **eMedici**: free to students (universities fund
it), established, mobile, national, and endorsed by UWA's own Medical School Dean. It offers a
broad bank of OSCE stations, solo and group modes, and cohort benchmarking.

**forGenMed does not compete on breadth.** A focused project cannot out-feature a funded, endorsed
incumbent — and shouldn't try. Instead it wins on one axis the incumbent does not own:

| | **Incumbent (eMedici)** | **forGenMed** |
|---|---|---|
| Practice model | Structured stations, **self- or peer-marked** | **AI-in-the-loop**: live AI patient + AI examiner |
| Feedback | Marksheet you apply yourself | Examiner-grade, personalised, cites your transcript |
| Tailoring | Generic, pan-Australian | **Built for UWA** — exact rubric, case style |
| Breadth | Very broad | Deliberately narrow & deep |

### The moat — three legs
1. **AI-in-the-loop assessment.** The student never marks their own work. This is a genuinely
   different product, not a cheaper clone.
2. **UWA-tailored depth.** Better *for UWA* precisely *because* it is only for UWA — at first.
3. **Cost as an institutional lever.** Irrelevant to students (the incumbent is free to them), but
   a real argument when selling *assessment* to a university: run unlimited OSCE practice for a
   fraction of the cost of physical stations.

**Positioning:** *eMedici is the broad Australian question bank. forGenMed is the AI examiner that
marks your UWA history exactly like the real exam.*

**Honest limitation.** "Tailored to UWA" is both the wedge and a ceiling: scaling to other
universities later means making the tailoring reusable rather than hand-built. The architecture
already anticipates this (the rubric is stored as data, not hardwired), so the door is open — but
it is a real future step, not a solved problem.

---

## 4. What exists today

This is not a concept. A complete working product is built:

- **Modern, production-grade stack** — Next.js, TypeScript, a Postgres database, managed
  authentication, and cloud hosting.
- **AI patient** — realistic, streaming, in-character responses.
- **AI examiner** — produces structured, rubric-shaped scores with reproducible outputs and
  transcript-cited coaching.
- **Full data capture** — every attempt, transcript, score, and a student "was this fair?" rating
  are recorded, enabling genuine learning from usage.
- **Safe, low-cost operations** — a keyless local "mock" mode for development, and a
  cost-optimised model setup (a lightweight model for the patient, a stronger model for the
  examiner) targeting **cents per attempt**.

**The single remaining step to go live** is an operational toggle (making the deployment publicly
reachable and confirming the live examiner) — not new engineering.

---

## 5. The plan

### Phase 0 — Alpha (now, 1–3 months)
A closed group of **5–10 UWA final-year students** use it free and unlimited. The product ships in
stages, but each stage is genuinely usable:

- **Weeks 1–4:** the **history phase** of real UWA stations, marked by the exact UWA history
  rubric. *This is the shippable milestone.*
- **Weeks 4–13:** progressively add examination, investigation interpretation, and
  management/counselling — reaching the **complete integrated station** UWA actually examines.

**Success is measured two ways, equally:** (a) do students find it genuinely useful and prefer it
to the PDFs, and (b) does real usage tell us exactly what to build next. Reviewed after roughly 50
completed attempts.

### Phase 1 — Grow (demand-led)
If students value it, widen access across UWA and other WA / Australian schools. Costs remain
minimal (cents per attempt); the platform is free to students throughout.

### Phase 2 — Institutional (endgame)
Convert demonstrated student demand into a **university licence** — the model by which the
incumbent already succeeds (the university pays; students get it free). Entry is via an internal
academic champion, closed with usage data and the cost argument. The exact commercial shape is
deliberately left open until a real conversation exists.

---

## 6. Business model

- **Now:** free to students. At alpha scale, running costs are effectively nil; even at a few
  hundred students, costs are on the order of tens to low-hundreds of dollars per month — carried
  comfortably by a bootstrapped project.
- **Later:** institutional licensing to universities. The compelling pitch is replacing or
  augmenting expensive physical practice OSCEs with unlimited AI practice at a fraction of the
  cost.
- **Funding:** bootstrapped. No capital is being raised; this brief is to inform, not to solicit.

The strategic sequence is **free → prove usage → license to the university** — which turns the
incumbent's "free to students" advantage into a non-issue (forGenMed is also free at first) while
accumulating the usage evidence that makes the institutional sale credible.

---

## 7. Trust, safety & compliance

For a medical-education product these are treated as non-negotiable from day one:

- **Scope discipline.** Positioned strictly as *exam practice / education* — never diagnosis or
  clinical decision support, in wording or in feature scope. A disclaimer accompanies every case.
  This keeps it clearly outside medical-device regulation.
- **Privacy.** No real patient information is used; student data is treated as sensitive under the
  Privacy Act; the AI provider is configured for zero data retention and no training on
  conversations; a closed-beta privacy notice governs the alpha.
- **Examiner trustworthiness.** Because the examiner *is* the product, its credibility is the key
  risk. In the alpha, every score carries a student "fair / unfair" rating as a continuous quality
  pulse. Before any institutional sale, the examiner will be validated against expert (clinician)
  marking to produce a defensible agreement figure.

---

## 8. Key risks (and how they're managed)

| Risk | Management |
|---|---|
| **Incumbent is free & endorsed** | Don't compete on breadth; win on AI-in-the-loop depth + UWA fidelity. Free-to-student neutralises price. |
| **Examiner not trusted** | Student fairness signal now; expert-agreement validation before B2B. |
| **Scope creep** (fatal for a solo effort) | A strict three-tier decision ledger; only "build-now" items are resourced. |
| **UWA-tailoring becomes a ceiling** | Rubric stored as data, not logic — other universities remain possible at low cost. |
| **Slow institutional sales** | Not depended on early; free student usage builds the evidence first. |
| **Regulatory misstep** | Firm education-only positioning; disclaimers; no diagnostic claims. |

---

## 9. What success looks like in 3 months

- A public, working product used by **5–10 UWA final-years**.
- Real attempts, transcripts, and fairness ratings captured and reviewed.
- Clear evidence of whether students find it more useful than the status quo.
- A validated, prioritised list of what to build next — and, if the signal is strong, a warm
  path toward a UWA institutional conversation.

**In one line:** *forGenMed gives UWA students something they simply don't have today — an AI
examiner that lets them rehearse real OSCE encounters and get marked exactly like the real exam,
for cents, any time.*

---

*Prepared as an informational brief. forGenMed is an independent, bootstrapped project and is
not affiliated with or endorsed by the University of Western Australia. "eMedici" and other
names are the property of their respective owners.*
