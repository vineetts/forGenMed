### CR6 · Support dual rubric formats + year metadata + 10 new cases · 2026-07-08 · STATUS: propagating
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
**Impact assessment:**
```
CR6-DESIGN → DESIGN.md         — rubric schema §1 gains format discriminator; scoring math branches;
                                  examiner contract handles both; OP/PS component added               [ ]
CR6-CASE   → CASE_FORMAT.md    — schema gains rubric_format, year, op_ps fields; add FOSCE worked
                                  example reference                                                   [ ]
CR6-REQ    → REQUIREMENTS.md   — new FR: year/vintage shown per case in UI; examiner handles both
                                  rubric shapes; 11 cases in MVP scope                                [ ]
CR6-TEST   → TEST_SPEC.md      — new acceptance test: one old-format + one new-format case both
                                  score correctly end-to-end                                          [ ]
CR6-OVER   → OVERVIEW.md       — note dual-format support; 11 cases                                  [ ]
CR6-ROAD   → ROADMAP.md        — 10 new cases added; MVP = 11 total (9 old + 2 new format)           [ ]
CR6-SCHEMA → content/cases/_schema.ts — Zod schema extended for fosce-2tier fields (rubric_format,
                                  year, op_ps, checklist_scale, section_scale, sub_items,
                                  contributes_marks on GS)                                            [ ]
CR6-SCORE  → src/lib/scoring.ts — branch scoring math on rubric_format (GS contributes vs not;
                                  OP/PS inclusion)                                                    [ ]
CR6-EXAM   → src/ai/examiner*  — examiner prompt/tool schema handle both formats                     [ ]
CR6-UI     → scorecard + cases browser — show year/vintage; render both rubric shapes                 [ ]
CR6-SEED   → scripts/seed-cases.ts + 10 new case YAML files                                         [ ]
CR6-IMAGES → content/cases/uwa-ed-trauma-mva/images/{ct-cspine,ct-abdomen,cxr}.jpeg +
             content/cases/uwa-oncology-mscc/images/mri-thoracic-mscc.jpeg — extracted from
             source PDFs, verified against case content, place per AQ1 (in-repo, relative path)     [ ]
```
