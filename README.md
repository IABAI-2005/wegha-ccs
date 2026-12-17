# WEGHA CCS — Breast Cancer Naive Bayes Workspace

An offline-first, single-page dashboard that turns every output of `BreastCancer_NaiveBayes.ipynb` into a working interactive workspace.

**Live demo:** https://iabai-2005.github.io/wegha-ccs/

## What is inside

| Page | Linked notebook output |
|---|---|
| Dashboard | KPI summary (569 samples, 357 benign / 212 malignant), best Precision / Recall / F1, notebook output map |
| Dataset | `X.head()` (5 × 30) and `X.describe().T` (30 features) with live search, group filter and CSV export |
| Features | Cohen's d (top 10) + class-conditional histograms, normality RMSD raw 0.0478 → power 0.0229 |
| Evaluation | Repeated nested CV table (8 configurations), interactive confusion-matrix explorer per rule, error-cost decisions (r = 1, 3, 5, 10), notebook figure of the 4 confusion matrices |
| Insights | ROC-AUC / PR-AUC / Brier (raw & Platt-calibrated), model comparison (NB, NB + power, Logistic Regression, SVM RBF), PR & calibration figure |
| Assessment | Live in-browser replay of the final `GaussianNaiveBayes(power=True)`; notebook case 385 gives P(malignant) = 0.564 (uncalibrated) |
| Reports | CSV downloads for every table + printable workspace summary |
| Settings | Workspace name and chart reference line (saved in `localStorage`) |

The sidebar **Download notebook** button downloads `assets/wegha_ccs_notebook.ipynb`: the complete notebook (all 29 cells, markdown + code + outputs) with every Python comment removed.

## Team report & presentation

- **Interactive presentation (32 slides · 10 member profiles):** https://iabai-2005.github.io/wegha-ccs/docs/presentation/
- **Project report (web):** https://iabai-2005.github.io/wegha-ccs/docs/team-report.html
- **Project report (PDF, 13 pages):** https://iabai-2005.github.io/wegha-ccs/docs/WEGHA_CCS_Team_Report.pdf
- **Classic web presentation (13 slides):** https://iabai-2005.github.io/wegha-ccs/docs/presentation.html

The report documents the dataset, EDA, methodology, evaluation, calibration & cost analysis, benchmarking, case 385, the digital product, and the work split across the team (team leader: Ismail Ahmed).

The 32-slide deck mirrors the workspace look (dark glass UI, ambient canvas, 3D transitions) and adds interactive explorers: Cohen's d, case-385 evidence, the confusion matrix per decision rule, the cost-sensitive selector, and a live simulator that replays the final NB + power model with the notebook's exact equations (case 385 → P(malignant) = 0.564). It also includes screenshot/figure lightboxes and clickable profiles for all 10 team members. Navigate with `←` / `→` / `Space` / `PgUp` / `PgDn` or swipe; open `#17` directly; `O` for the slide grid, `N` for Arabic speaker notes, `?` for shortcuts, `F` for fullscreen, `Esc` to close overlays. Fonts are bundled locally, so it works offline.

## Run locally

No server or internet connection is required — open `index.html` in any modern browser.

```
wegha ccs/
├── index.html
├── styles.css
├── app.js
├── data.js                      # every notebook output + final-model parameters
├── assets/
│   ├── fig_histograms.png
│   ├── fig_confusion_matrices.png
│   ├── fig_pr_calibration.png
│   ├── fig_case_evidence.png
│   ├── dashboard_ui.png
│   ├── assessment_ui.png
│   └── wegha_ccs_notebook.ipynb # cleaned notebook (comments removed)
└── docs/
    ├── team-report.html         # team report (print-ready A4)
    ├── WEGHA_CCS_Team_Report.pdf
    ├── presentation.html        # classic 13-slide web presentation
    ├── assets/
    │   ├── team/                # 10 member portraits
    │   └── shots/               # 8 workspace screenshots for the deck
    └── presentation/            # interactive 32-slide deck (offline, local fonts)
        ├── index.html
        ├── presentation.css
        ├── presentation.js
        └── fonts/               # Cairo + Plus Jakarta Sans + JetBrains Mono (woff2)
```

## Notes

- All values come from the outputs of the source notebook; derived fields (per-rule confusion-matrix counts, accuracy/specificity, live case probabilities) come from re-running the notebook's exact pipeline.
- This is a research / educational prototype, **not** a validated clinical tool.
