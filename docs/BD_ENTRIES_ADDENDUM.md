<!-- Append to the existing "Build-time decisions log (BD-n)" section in docs/DECISION_LEDGER.md -->

### BD-33 · LEAPS case — estimated section weights · 2026-07-08 · status: open · milestone: pre-alpha
**Context:** UWA source sheet for the LEAPS COVID-vaccine-counselling case (`uwa-leaps-covid-vaccine`)
labels section weights as "(weighting %)" with the percentage left blank on both the Hx and CS
sections. Only ES (10%) and GS (30%) were explicit.
**Decision taken (interim):** estimated Hx = 20%, CS = 40%, based on relative content volume and
the station's counselling-dominant focus, to let the case be schema-valid and scorable now.
**Needs:** clinician (V) sign-off on the actual weight split before this case is used with real
students — the estimate is a placeholder, not a verified figure.

### BD-34 · Rural GP case — estimated section weights · 2026-07-08 · status: open · milestone: pre-alpha
**Context:** UWA source sheet for the Rural GP STI-results case (`uwa-ruralgp-sti`) labels section
weights as "(weighting %)" with the percentage left blank on both the Hx and CS sections. Only ES
(10%) and GS (30%) were explicit.
**Decision taken (interim):** estimated Hx = 25%, CS = 35%, based on relative content volume.
**Needs:** clinician (V) sign-off on the actual weight split before this case is used with real
students.

### BD-35 · ED trauma case — estimated section weights (no explicit % on source) · 2026-07-08 · status: open · milestone: pre-alpha
**Context:** the ED trauma case (`uwa-ed-trauma-mva`) source sheet uses a structurally different
rubric layout from the other 8 classic-format cases — two large sections (History+Assessment,
Investigations+Impression) plus Management, with NO explicit percentage weight stated anywhere on
the sheet (unlike other cases which at least had "Hx 40%" etc. even if some were blank).
**Decision taken (interim):** estimated Hx+Ex = 35%, Ix = 30%, Mx = 25%, based on content volume
and clinical weight of each phase in a trauma primary/secondary survey. GS assumed at the standard
30% (not stated either).
**Needs:** clinician (V) review of both the section split AND whether GS=30% is the right
assumption for this case, since the source sheet's silence here is more complete than the other
two (BD-33/34 at least had a "%" placeholder; this one has none).

---
**Review gate:** all three are `milestone: pre-alpha` — must be resolved (or explicitly re-affirmed)
before the 5–10 UWA student alpha begins, since students will be scored against these weights.
