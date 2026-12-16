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

## Run locally

No server or internet connection is required — open `index.html` in any modern browser.

```
wegha ccs/
├── index.html
├── styles.css
├── app.js
├── data.js                      # every notebook output + final-model parameters
└── assets/
    ├── fig_histograms.png
    ├── fig_confusion_matrices.png
    ├── fig_pr_calibration.png
    ├── fig_case_evidence.png
    └── wegha_ccs_notebook.ipynb # cleaned notebook (comments removed)
```

## Notes

- All values come from the outputs of the source notebook; derived fields (per-rule confusion-matrix counts, accuracy/specificity, live case probabilities) come from re-running the notebook's exact pipeline.
- This is a research / educational prototype, **not** a validated clinical tool.
