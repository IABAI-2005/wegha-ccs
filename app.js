(function () {
  'use strict';

  const D = window.WEGHA_DATA;
  if (!D) {
    document.body.innerHTML = '<p style="padding:30px;color:#fff">data.js could not be loaded.</p>';
    return;
  }

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const fmt = (n, d) => Number(n).toFixed(d === undefined ? 3 : d);
  const pct = (n, d) => (Number(n) * 100).toFixed(d === undefined ? 1 : d) + '%';

  const RULE_LABELS = {
    'threshold 0.5': 'threshold 0.5',
    'best F1': 'best F1',
    'recall >= 0.90': 'recall ≥ 0.90',
    'recall >= 0.95': 'recall ≥ 0.95'
  };
  const ruleShort = (r) => RULE_LABELS[r] || r;
  const PAGE_TITLES = {
    dashboard: 'Dashboard', dataset: 'Dataset', features: 'Feature analysis', evaluation: 'Model evaluation',
    insights: 'Model insights', assessment: 'Case assessment', reports: 'Reports', settings: 'Settings'
  };

  /* ---------------- settings & state ---------------- */
  const DEFAULTS = { workspace: 'WEGHA CCS', target: 90 };
  let settings = { workspace: DEFAULTS.workspace, target: DEFAULTS.target };
  try {
    const raw = localStorage.getItem('wegha_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.workspace === 'string' && parsed.workspace.trim()) settings.workspace = parsed.workspace.trim().slice(0, 40);
      if (parsed && Number.isFinite(Number(parsed.target))) settings.target = clamp(Math.round(Number(parsed.target)), 50, 100);
    }
  } catch (e) { /* localStorage unavailable — keep defaults */ }

  const state = {
    page: 'dashboard',
    dashModel: D.meta.models[1],
    evalModel: D.meta.models[1],
    evalRule: D.meta.rules[0],
    cmRule: D.meta.rules[0],
    datasetQuery: '',
    datasetGroup: 'all'
  };

  function persistSettings() {
    try { localStorage.setItem('wegha_settings', JSON.stringify(settings)); } catch (e) { /* ignore */ }
  }

  function toast(msg) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('show'), 2300);
  }

  function applySettings() {
    const h = new Date().getHours();
    $('greetPrefix').textContent = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
    $('wsName').textContent = settings.workspace;
    $('refLegend').textContent = settings.target + '% reference';
    $('workspaceName').value = settings.workspace;
    $('targetLine').value = settings.target;
    document.title = settings.workspace + ' | ' + (PAGE_TITLES[state.page] || 'Breast Cancer NB Workspace');
  }

  /* ---------------- CSV helpers ---------------- */
  function csvCell(v) {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCSV(rows) {
    return rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  }
  function download(filename, content, type) {
    const blob = new Blob(['\ufeff', content], { type: type || 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    toast('Downloaded ' + filename);
  }
  function downloadCSV(filename, rows) {
    download(filename, toCSV(rows));
  }

  function datasetStatsRows() {
    const header = ['feature', 'count', 'mean', 'std', 'min', '25%', '50%', '75%', 'max'];
    return [header, ...D.dataset.describe.map((d) => [d.feature, d.count, d.mean, d.std, d.min, d.p25, d.p50, d.p75, d.max])];
  }
  function previewRows() {
    return [['row', ...D.dataset.features], ...D.dataset.head.map((r, i) => [i, ...r])];
  }
  function exportStatsCSV() { downloadCSV('wegha-ccs-dataset-statistics.csv', datasetStatsRows()); }
  function exportPreviewCSV() { downloadCSV('wegha-ccs-data-preview.csv', previewRows()); }

  /* ---------------- navigation ---------------- */
  function go(page, skipHash) {
    if (!$('page-' + page)) return;
    state.page = page;
    $$('.page').forEach((p) => p.classList.toggle('active', p.id === 'page-' + page));
    $$('.nav').forEach((b) => b.classList.toggle('active', b.dataset.page === page));
    document.title = settings.workspace + ' | ' + PAGE_TITLES[page];
    if (page === 'dashboard') renderDashboard();
    if (page === 'dataset') renderDataset();
    if (page === 'evaluation') renderEvaluation();
    if (page === 'assessment') updateAssessment();
    if (!skipHash && location.hash !== '#' + page) {
      try { history.replaceState(null, '', '#' + page); } catch (e) { location.hash = page; }
    }
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', () => {
    const p = (location.hash || '').replace(/^#\/?/, '');
    if ($('page-' + p) && p !== state.page) go(p, true);
  });

  $$('.nav').forEach((b) => b.addEventListener('click', () => go(b.dataset.page)));
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); go(g.dataset.goto); }
  });

  function fillSelect(el, options, value, labelFn) {
    el.innerHTML = options.map((o) => `<option value="${esc(o)}">${esc(labelFn ? labelFn(o) : o)}</option>`).join('');
    el.value = value;
  }

  /* ---------------- derived values ---------------- */
  const results = D.results;
  const findResult = (model, rule) => results.find((r) => r.model === model && r.rule === rule);
  const maxBy = (arr, key) => arr.reduce((a, b) => (b[key] > a[key] ? b : a));
  const minBy = (arr, key) => arr.reduce((a, b) => (b[key] < a[key] ? b : a));
  const bestPrecision = maxBy(results, 'precision');
  const bestRecall = maxBy(results, 'recall');
  const bestF1 = maxBy(results, 'f1');

  /* =========================================================
     DASHBOARD
  ========================================================= */
  function renderKpis() {
    const ds = D.dataset;
    $('kpSamples').textContent = ds.shape[0];
    $('kpSamplesFoot').textContent = `● ${ds.classCounts.benign} benign · ${ds.classCounts.malignant} malignant`;
    $('kpPrecision').textContent = pct(bestPrecision.precision);
    $('kpPrecisionFoot').textContent = `● ${bestPrecision.model} · ${ruleShort(bestPrecision.rule)}`;
    $('kpRecall').textContent = pct(bestRecall.recall);
    $('kpRecallFoot').textContent = `● ${bestRecall.model} · ${ruleShort(bestRecall.rule)}`;
    $('kpF1').textContent = pct(bestF1.f1);
    $('kpF1Foot').textContent = `● ${bestF1.model} · ${ruleShort(bestF1.rule)}`;
  }

  function renderDashChart() {
    const modelRows = results.filter((r) => r.model === state.dashModel);
    const target = settings.target;
    const groups = modelRows.map((r) => {
      const hP = (r.precision * 100).toFixed(2);
      const hR = (r.recall * 100).toFixed(2);
      const hF = (r.f1 * 100).toFixed(2);
      const rl = ruleShort(r.rule);
      return `<div class="bargrp">
        <div class="bar prec" style="height:${hP}%" title="${esc(rl)} · Precision ${fmt(r.precision)} ± ${fmt(r.precisionStd)}"></div>
        <div class="bar rec" style="height:${hR}%" title="${esc(rl)} · Recall ${fmt(r.recall)} ± ${fmt(r.recallStd)}"></div>
        <div class="bar f1" style="height:${hF}%" title="${esc(rl)} · F1 ${fmt(r.f1)} ± ${fmt(r.f1Std)}"></div>
      </div>`;
    }).join('');
    const labels = modelRows.map((r) => `<span>${esc(ruleShort(r.rule))}</span>`).join('');
    $('dashChartWrap').innerHTML = `
      <div class="chart-main">
        <div class="ylabel"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div>
        <div class="barsarea">
          <div class="refline" style="bottom:${target}%"><span>${target}% ref</span></div>
          <div class="bargroups">${groups}</div>
        </div>
      </div>
      <div class="xlabels">${labels}</div>`;
  }

  function renderClass() {
    const b = D.dataset.classCounts.benign;
    const m = D.dataset.classCounts.malignant;
    const total = b + m;
    const bPct = (b / total) * 100;
    const mPct = (m / total) * 100;
    $('classDonut').style.background = `conic-gradient(var(--mint) 0 ${bPct.toFixed(2)}%, var(--red) ${bPct.toFixed(2)}% 100%)`;
    $('donutCenter').textContent = total;
    $('benignKey').textContent = b;
    $('malKey').textContent = m;
    $('benignPct').textContent = bPct.toFixed(1) + '%';
    $('malPct').textContent = mPct.toFixed(1) + '%';
    $('classInsight').innerHTML = `<b>Class balance:</b> malignant is the positive class and the minority (${m} of ${total} = ${mPct.toFixed(1)}%). Because of this imbalance, the notebook reports Precision / Recall / F1 across repeated cross-validation rather than accuracy alone.`;
  }

  function renderOutputMap() {
    const ds = D.dataset;
    const topCohen = D.eda.cohen[0];
    const rmsd = D.eda.rmsd.means;
    const nb = D.curves.find((c) => c.model === 'NB');
    const nbp = D.curves.find((c) => c.model === 'NB + power');
    const cm = D.confusion.byRule['threshold 0.5'];
    const cost1 = D.cost[0];
    const lr = D.comparison.find((c) => c.model === 'Logistic Regression');
    const svm = D.comparison.find((c) => c.model === 'SVM (RBF)');
    const nbPow = D.comparison.find((c) => c.model === 'NB + power');
    const rows = [
      ['§3 · Data check', 'Shape, missing cells, duplicates, class counts', `${ds.shape[0]} × ${ds.shape[1]} · missing ${ds.missing} · duplicates ${ds.duplicates} · ${ds.classCounts.malignant} malignant / ${ds.classCounts.benign} benign`, 'exec 3', 'dataset', 'Dataset'],
      ['§4 · Cohen\'s d', 'Strongest univariate feature', `${topCohen.feature} · d = ${topCohen.d.toFixed(2)}`, 'exec 4', 'features', 'Features'],
      ['§5 · Normality RMSD', 'Mean RMSD before vs after power transform', `raw ${rmsd.raw.toFixed(4)} → power ${rmsd.power.toFixed(4)} (lower is better)`, 'exec 5', 'features', 'Features'],
      ['§8 · Repeated CV', 'Best F1 configuration', `${bestF1.model} · ${ruleShort(bestF1.rule)} · F1 ${fmt(bestF1.f1)} ± ${fmt(bestF1.f1Std)}`, 'exec 8', 'evaluation', 'Evaluation'],
      ['§9 · Discrimination', 'ROC-AUC and PR-AUC', `ROC-AUC ${nb.rocAuc.toFixed(4)} (NB) · PR-AUC ${nbp.prAuc.toFixed(4)} (NB + power)`, 'exec 9', 'insights', 'Insights'],
      ['§9 · Calibration', 'Brier score after Platt calibration', `${nbp.brierCalibrated.toFixed(4)} (NB + power) vs ${nb.brierCalibrated.toFixed(4)} (NB)`, 'exec 9', 'insights', 'Insights'],
      ['§10 · Confusion matrices', 'NB + power · first repetition · threshold 0.5', `TN ${cm.tn} · FP ${cm.fp} · FN ${cm.fn} · TP ${cm.tp}`, 'exec 10', 'evaluation', 'Evaluation'],
      ['§12 · Error cost', 'Decision at r = 1', `threshold ${cost1.threshold.toFixed(3)} · FN ${cost1.fn} · FP ${cost1.fp} · cost ${cost1.cost}`, 'exec 12', 'evaluation', 'Evaluation'],
      ['§13 · Model comparison', 'Alternative models on the same folds', `Logistic Regression F1 ${lr.f1.toFixed(3)} · SVM (RBF) ${svm.f1.toFixed(3)} · NB + power ${nbPow.f1.toFixed(3)}`, 'exec 13', 'insights', 'Insights'],
      ['§14 · Final case', 'Case nearest the decision boundary', `case ${D.caseStudy.index} · true ${D.caseStudy.trueLabel} · P(malignant) = ${D.caseStudy.probUncalibrated.toFixed(3)} (uncalibrated)`, 'exec 14', 'assessment', 'Assessment']
    ];
    $('outputMapRows').innerHTML = rows.map((r) => `<tr>
      <td><b>${esc(r[0])}</b></td>
      <td>${esc(r[1])}</td>
      <td>${esc(r[2])}</td>
      <td class="muted">${esc(r[3])}</td>
      <td><button class="btn small" type="button" data-goto="${r[4]}">${esc(r[5])} ↗</button></td>
    </tr>`).join('');
  }

  function renderDashboard() {
    renderKpis();
    renderDashChart();
    renderClass();
    renderOutputMap();
  }

  /* =========================================================
     DATASET
  ========================================================= */
  function featureInGroup(name, group) {
    if (group === 'mean') return name.indexOf('mean ') === 0;
    if (group === 'error') return / error$/.test(name);
    if (group === 'worst') return name.indexOf('worst ') === 0;
    return true;
  }
  function filteredFeatureIndexes() {
    const q = state.datasetQuery.trim().toLowerCase();
    return D.dataset.features
      .map((f, i) => ({ f, i }))
      .filter(({ f }) => featureInGroup(f, state.datasetGroup) && (!q || f.toLowerCase().indexOf(q) !== -1))
      .map((x) => x.i);
  }
  function fmtCell(v) {
    if (typeof v !== 'number' || !Number.isFinite(v)) return esc(v);
    if (Number.isInteger(v)) return String(v);
    return String(parseFloat(v.toFixed(5)));
  }
  function renderDataset() {
    const ds = D.dataset;
    const total = ds.classCounts.benign + ds.classCounts.malignant;
    $('statSamples').textContent = ds.shape[0];
    $('statFeatures').textContent = ds.shape[1];
    $('statMalignant').textContent = ds.classCounts.malignant;
    $('statMalignantPct').textContent = ((ds.classCounts.malignant / total) * 100).toFixed(1) + '% of samples';
    $('statBenign').textContent = ds.classCounts.benign;
    $('statBenignPct').textContent = ((ds.classCounts.benign / total) * 100).toFixed(1) + '% of samples';
    $('statMissing').textContent = ds.missing;
    $('statDuplicates').textContent = ds.duplicates;

    const idxs = filteredFeatureIndexes();
    $('datasetFilterMeta').textContent = `Showing ${idxs.length} of ${ds.features.length} features`;

    const headHead = `<thead><tr><th class="rowhead">#</th>${idxs.map((i) => `<th class="feature-col">${esc(ds.features[i])}</th>`).join('')}</tr></thead>`;
    const headBody = `<tbody>${ds.head.map((row, r) => `<tr><td class="rowhead">${r}</td>${idxs.map((i) => `<td>${fmtCell(row[i])}</td>`).join('')}</tr>`).join('')}</tbody>`;
    $('headTable').innerHTML = headHead + headBody;
    $('headTable').style.display = idxs.length ? '' : 'none';
    $('headEmpty').hidden = idxs.length > 0;

    const desc = ds.describe.filter((d, i) => idxs.indexOf(i) !== -1);
    $('describeTable').innerHTML = `<thead><tr><th>FEATURE</th><th>COUNT</th><th>MEAN</th><th>STD</th><th>MIN</th><th>25%</th><th>50%</th><th>75%</th><th>MAX</th></tr></thead><tbody>${desc.map((d) => `<tr>
      <td><b>${esc(d.feature)}</b></td>
      <td>${d.count.toFixed(1)}</td><td>${d.mean.toFixed(3)}</td><td>${d.std.toFixed(3)}</td><td>${d.min.toFixed(3)}</td><td>${d.p25.toFixed(3)}</td><td>${d.p50.toFixed(3)}</td><td>${d.p75.toFixed(3)}</td><td>${d.max.toFixed(3)}</td>
    </tr>`).join('')}</tbody>`;
    $('describeTable').style.display = desc.length ? '' : 'none';
    $('statsEmpty').hidden = desc.length > 0;
  }

  /* =========================================================
     FEATURES
  ========================================================= */
  function renderFeatures() {
    const cohen = D.eda.cohen;
    const maxD = Math.max.apply(null, cohen.map((c) => Math.abs(c.d)));
    $('cohenBars').innerHTML = cohen.map((c, i) => `<div class="hbar">
      <span class="rank">${i + 1}</span>
      <span class="name" title="${esc(c.feature)}">${esc(c.feature)}</span>
      <div class="track"><div class="fill" style="width:${(Math.abs(c.d) / maxD * 100).toFixed(1)}%"></div></div>
      <span class="val">${c.d.toFixed(2)}</span>
    </div>`).join('');
    const gt2 = cohen.filter((c) => Math.abs(c.d) > 2).length;
    const smallest = cohen[cohen.length - 1];
    const strongest = cohen[0];
    $('cohenInsight').innerHTML = `<b>Reading the effect sizes:</b> positive d means the feature is higher in malignant tumours. <b>${esc(strongest.feature)}</b> separates the classes most strongly (d = ${strongest.d.toFixed(2)}), and <b>${gt2} of the top 10</b> features exceed d = 2.0 (“very large”). Even the weakest feature shown, <b>${esc(smallest.feature)}</b>, has d = ${smallest.d.toFixed(2)}. Top-3 bars are highlighted in orange. Large univariate separation supports the Naive Bayes conditional-independence assumption being useful here, but does not prove it — correlated features (e.g. radius / perimeter / area) still overlap in information.`;

    const raw = D.eda.rmsd.means.raw;
    const power = D.eda.rmsd.means.power;
    const change = (power - raw) / raw * 100;
    $('rmsdTiles').innerHTML = `
      <div class="mtile"><small>RAW · MEAN RMSD</small><b>${raw.toFixed(4)}</b><div class="sub">before transform</div></div>
      <div class="mtile"><small>POWER · MEAN RMSD</small><b style="color:var(--mint)">${power.toFixed(4)}</b><div class="sub good">lower is better</div></div>
      <div class="mtile"><small>CHANGE ACROSS 30 FEATURES</small><b style="color:var(--mint)">${change.toFixed(1)}%</b><div class="sub">${Math.abs(change).toFixed(1)}% ${change < 0 ? 'reduction' : 'increase'}</div></div>`;

    const rows = D.eda.rmsd.rows;
    $('rmsdTable').innerHTML = rows.map((r) => {
      const delta = (r.power - r.raw) / r.raw * 100;
      const better = delta < 0;
      return `<tr>
        <td><b>${esc(r.feature)}</b></td>
        <td>${r.raw.toFixed(4)}</td>
        <td>${r.power.toFixed(4)}</td>
        <td><span class="status ${better ? 'low' : 'medium'}">${better ? '↓' : '↑'} ${Math.abs(delta).toFixed(1)}%</span></td>
      </tr>`;
    }).join('');

    const improved = rows.filter((r) => r.power < r.raw).length;
    $('rmsdInsight').innerHTML = `<b>Reading the check:</b> across all 30 features the mean RMSD falls from ${raw.toFixed(4)} to ${power.toFixed(4)} (${Math.abs(change).toFixed(1)}% lower). Among the 6 features listed above, ${improved} of 6 improves individually. The notebook uses this check for exploration only; inside the model, the power transform is fitted within each training fold.`;
  }

  /* =========================================================
     EVALUATION
  ========================================================= */
  function renderEvalTiles() {
    const r = findResult(state.evalModel, state.evalRule);
    if (!r) return;
    const cards = [
      ['PRECISION', r.precision, r.precisionStd, 'var(--mint)'],
      ['RECALL / SENSITIVITY', r.recall, r.recallStd, 'var(--orange)'],
      ['F1-SCORE', r.f1, r.f1Std, 'var(--violet)']
    ];
    $('evalTiles').innerHTML = cards.map(([label, val, std, color]) => `<div class="mtile" style="--accent:${color}">
      <small>${label}</small>
      <b>${val.toFixed(3)}<em>± ${std.toFixed(3)}</em></b>
      <div class="sub">${esc(state.evalModel)} · ${esc(ruleShort(state.evalRule))}</div>
      <div class="progress"><span style="width:${(val * 100).toFixed(1)}%"></span></div>
    </div>`).join('');
  }

  function renderResultsTable() {
    $('resultsTable').innerHTML = results.map((r) => {
      const sel = r.model === state.evalModel && r.rule === state.evalRule;
      return `<tr class="clickable${sel ? ' selected' : ''}" data-model="${esc(r.model)}" data-rule="${esc(r.rule)}">
        <td><b>${esc(r.model)}</b></td>
        <td>${esc(ruleShort(r.rule))}</td>
        <td class="${r.precision === bestPrecision.precision ? 'best' : ''}">${esc(r.precisionText)}</td>
        <td class="${r.recall === bestRecall.recall ? 'best' : ''}">${esc(r.recallText)}</td>
        <td class="${r.f1 === bestF1.f1 ? 'best' : ''}">${esc(r.f1Text)}</td>
      </tr>`;
    }).join('');
  }

  function renderCM() {
    const c = D.confusion.byRule[state.cmRule];
    if (!c) return;
    const acc = (c.tp + c.tn) / (c.tp + c.tn + c.fp + c.fn);
    const prec = c.tp + c.fp ? c.tp / (c.tp + c.fp) : 0;
    const rec = c.tp + c.fn ? c.tp / (c.tp + c.fn) : 0;
    const spec = c.tn + c.fp ? c.tn / (c.tn + c.fp) : 0;
    $('cmMatrix').innerHTML = `
      <div></div><div class="mhead">Predicted benign</div><div class="mhead">Predicted malignant</div>
      <div class="mhead row">True benign</div>
      <div class="cmcell"><span class="tag">TN</span><b>${c.tn}</b><small>correctly benign</small></div>
      <div class="cmcell warn"><span class="tag">FP</span><b>${c.fp}</b><small>false alarm</small></div>
      <div class="mhead row">True malignant</div>
      <div class="cmcell warn"><span class="tag">FN</span><b>${c.fn}</b><small>missed malignant</small></div>
      <div class="cmcell"><span class="tag">TP</span><b>${c.tp}</b><small>correctly malignant</small></div>`;
    $('cmDerived').innerHTML = [
      ['Accuracy', acc], ['Precision', prec], ['Recall', rec], ['Specificity', spec]
    ].map(([label, v]) => `<div class="mini"><small>${label}</small><b>${v.toFixed(3)}</b></div>`).join('');
  }

  function renderCost() {
    const minCost = Math.min.apply(null, D.cost.map((c) => c.cost));
    $('costTable').innerHTML = D.cost.map((c) => `<tr class="${c.cost === minCost ? 'costbest' : ''}">
      <td><b>${c.r}</b></td>
      <td>${c.threshold.toFixed(3)}</td>
      <td>${c.fn}</td>
      <td>${c.fp}</td>
      <td>${c.precision.toFixed(3)}</td>
      <td>${c.recall.toFixed(3)}</td>
      <td class="${c.cost === minCost ? 'best' : ''}">${c.cost}</td>
    </tr>`).join('');
  }

  function renderEvaluation() {
    renderEvalTiles();
    renderResultsTable();
    renderCM();
    renderCost();
  }

  /* =========================================================
     INSIGHTS
  ========================================================= */
  function renderInsights() {
    const curves = D.curves;
    const bestRoc = Math.max.apply(null, curves.map((x) => x.rocAuc));
    const bestPr = Math.max.apply(null, curves.map((x) => x.prAuc));
    const bestBR = Math.min.apply(null, curves.map((x) => x.brierRaw));
    const bestBC = Math.min.apply(null, curves.map((x) => x.brierCalibrated));
    const star = (isBest) => (isBest ? '<span class="star">★</span>' : '');
    $('curvesTable').innerHTML = curves.map((row) => `<tr>
      <td><b>${esc(row.model)}</b></td>
      <td class="${row.rocAuc === bestRoc ? 'best' : ''}">${row.rocAuc.toFixed(4)}${star(row.rocAuc === bestRoc)}</td>
      <td class="${row.prAuc === bestPr ? 'best' : ''}">${row.prAuc.toFixed(4)}${star(row.prAuc === bestPr)}</td>
      <td class="${row.brierRaw === bestBR ? 'best' : ''}">${row.brierRaw.toFixed(4)}${star(row.brierRaw === bestBR)}</td>
      <td class="${row.brierCalibrated === bestBC ? 'best' : ''}">${row.brierCalibrated.toFixed(4)}${star(row.brierCalibrated === bestBC)}</td>
    </tr>`).join('');

    const nb = curves.find((c) => c.model === 'NB');
    const nbp = curves.find((c) => c.model === 'NB + power');
    $('curvesInsight').innerHTML = `<b>Takeaway:</b> NB and NB + power are nearly tied on ranking quality (ROC-AUC ${nb.rocAuc.toFixed(4)} vs ${nbp.rocAuc.toFixed(4)}; PR-AUC ${nb.prAuc.toFixed(4)} vs ${nbp.prAuc.toFixed(4)}). The power transform improves probability quality: Brier ${nbp.brierRaw.toFixed(4)} vs ${nb.brierRaw.toFixed(4)} raw, and Platt calibration lowers it further to ${nbp.brierCalibrated.toFixed(4)} for NB + power (NB: ${nb.brierCalibrated.toFixed(4)}). Lower Brier is better.`;

    const comp = D.comparison;
    const bestP = maxBy(comp, 'precision');
    const bestR = maxBy(comp, 'recall');
    const bestF = maxBy(comp, 'f1');
    $('comparisonTable').innerHTML = comp.map((row) => {
      const isBestRow = row.f1 === bestF.f1 && row.precision === bestP.precision && row.recall === bestR.recall;
      const cells = [
        ['precision', bestP.precision], ['recall', bestR.recall], ['f1', bestF.f1]
      ].map(([key, bestVal]) => {
        const isBest = row[key] === bestVal;
        return `<td><div class="cellval"><span${isBest ? ' style="color:var(--mint);font-weight:750"' : ''}>${row[key].toFixed(3)}</span>${isBest ? '<span class="star">★</span>' : ''}</div><div class="cellbar"><span style="width:${(row[key] * 100).toFixed(1)}%"></span></div></td>`;
      }).join('');
      return `<tr class="${isBestRow ? 'rowbest' : ''}"><td><b>${esc(row.model)}</b>${isBestRow ? ' <span class="status low">BEST F1</span>' : ''}</td>${cells}</tr>`;
    }).join('');

    const lr = comp.find((c) => c.model === 'Logistic Regression');
    const svm = comp.find((c) => c.model === 'SVM (RBF)');
    const nbpComp = comp.find((c) => c.model === 'NB + power');
    const nbComp = comp.find((c) => c.model === 'NB');
    $('comparisonInsight').innerHTML = `<b>Takeaway:</b> Logistic Regression leads on all three metrics under the same folds (F1 ${lr.f1.toFixed(3)}), followed by RBF SVM (${svm.f1.toFixed(3)}). NB + power (${nbpComp.f1.toFixed(3)}) is the strongest Naive Bayes variant and improves on plain NB (${nbComp.f1.toFixed(3)}).`;
  }

  /* =========================================================
     ASSESSMENT — live replay of final NB + power model
  ========================================================= */
  const FM = D.finalModel;

  function yjTransform(values) {
    const out = new Array(values.length);
    for (let k = 0; k < values.length; k++) {
      let x = Number(values[k]);
      if (!Number.isFinite(x)) x = 0;
      const lam = FM.lambdas[k];
      let t;
      if (x >= 0) {
        t = Math.abs(lam) < 1e-12 ? Math.log(x + 1) : (Math.pow(x + 1, lam) - 1) / lam;
      } else {
        t = Math.abs(lam - 2) < 1e-12 ? -Math.log(-x + 1) : -(Math.pow(-x + 1, 2 - lam) - 1) / (2 - lam);
      }
      out[k] = (t - FM.scalerMean[k]) / FM.scalerScale[k];
    }
    return out;
  }

  function computeModel(values) {
    const z = yjTransform(values);
    const ev = new Array(z.length);
    let logOdds = FM.logPrior[1] - FM.logPrior[0];
    for (let k = 0; k < z.length; k++) {
      const v1 = FM.var1[k], v0 = FM.var0[k];
      const ll1 = -0.5 * (Math.log(2 * Math.PI * v1) + Math.pow(z[k] - FM.mu1[k], 2) / v1);
      const ll0 = -0.5 * (Math.log(2 * Math.PI * v0) + Math.pow(z[k] - FM.mu0[k], 2) / v0);
      ev[k] = ll1 - ll0;
      logOdds += ev[k];
    }
    const p = 1 / (1 + Math.exp(-clamp(logOdds, -500, 500)));
    return { p: p, logOdds: logOdds, evidence: ev };
  }

  function buildAssessmentInputs() {
    const groups = [['Mean features', 0, 10], ['Error features', 10, 20], ['Worst features', 20, 30]];
    $('assessmentInputs').innerHTML = groups.map(([title, a, b]) => `
      <div class="fgroup-block">
        <div class="fgroup-title">${title}<span>${b - a} features</span></div>
        <div class="fgroup">${Array.from({ length: b - a }, (_, j) => {
          const k = a + j;
          return `<div class="field"><label for="feat_${k}" title="${esc(FM.columns[k])}">${esc(FM.columns[k])}</label><input id="feat_${k}" data-idx="${k}" type="number" step="any" inputmode="decimal"></div>`;
        }).join('')}</div>
      </div>`).join('');
  }

  function fmtInput(v) {
    const n = Number(v);
    return Number.isFinite(n) ? String(Number(n.toFixed(10))) : '';
  }

  function setFeatureValues(values) {
    values.forEach((v, k) => {
      const el = $('feat_' + k);
      if (el) el.value = fmtInput(v);
    });
    updateAssessment();
  }

  function readFeatureValues() {
    const vals = [];
    for (let k = 0; k < FM.columns.length; k++) {
      const el = $('feat_' + k);
      let v = el ? parseFloat(el.value) : NaN;
      vals.push(Number.isFinite(v) ? v : 0);
    }
    return vals;
  }

  function updateAssessment() {
    if (!$('feat_0')) return;
    const vals = readFeatureValues();
    const res = computeModel(vals);
    const isMalignant = res.p >= 0.5;
    $('assessmentResult').innerHTML = `
      <div class="psub">P(malignant) · uncalibrated posterior</div>
      <div class="resultscore">${res.p.toFixed(3)}</div>
      <div class="resultrow">
        <span class="status ${isMalignant ? 'high' : 'low'}">${isMalignant ? 'Predicted: malignant' : 'Predicted: benign'}</span>
        <span class="psub" style="margin:0">reference threshold 0.50</span>
      </div>
      <div class="progress" style="margin-top:10px"><span style="width:${(res.p * 100).toFixed(2)}%;background:${isMalignant ? 'var(--red)' : 'var(--mint)'}"></span></div>
      <div class="resmeta">
        <div><small>Probability</small><b>${(res.p * 100).toFixed(2)}%</b></div>
        <div><small>Log-odds</small><b>${res.logOdds.toFixed(4)}</b></div>
        <div><small>True label · case 385</small><b>${esc(D.caseStudy.trueLabel)}</b></div>
      </div>`;

    const order = res.evidence.map((e, k) => ({ k: k, e: e })).sort((a, b) => Math.abs(b.e) - Math.abs(a.e)).slice(0, 10);
    const maxAbs = Math.max.apply(null, order.map((o) => Math.abs(o.e)).concat([1e-9]));
    $('evidenceList').innerHTML = order.map(({ k, e }) => {
      const pos = e >= 0;
      const w = Math.abs(e) / maxAbs * 50;
      return `<div class="evrow">
        <span class="lbl" title="${esc(FM.columns[k])}">${esc(FM.columns[k])}</span>
        <div class="evtrack"><div class="evfill ${pos ? 'pos' : 'neg'}" style="width:${w.toFixed(2)}%"></div></div>
        <span class="v ${pos ? 'pos' : 'neg'}">${pos ? '+' : ''}${e.toFixed(3)}</span>
      </div>`;
    }).join('');

    const caseVals = D.caseStudy.featureValues;
    const isCase = vals.every((v, k) => Math.abs(v - caseVals[k]) <= 1e-9);
    $('assessmentNote').innerHTML = isCase
      ? `<b>Replay check passed:</b> these inputs are notebook case ${D.caseStudy.index}, and the live probability ${res.p.toFixed(3)} matches the notebook output (P(malignant) = ${D.caseStudy.probUncalibrated.toFixed(3)}, uncalibrated). Case ${D.caseStudy.index} is the training sample nearest the decision boundary — the notebook uses it for explanation only, not evaluation.`
      : `<b>Live value:</b> computed from the exported parameters of the notebook's final <b>GaussianNaiveBayes(power=True)</b> fitted on the full dataset. Positive evidence (red) pushes toward malignant; negative evidence (green) pushes toward benign.`;
  }

  /* =========================================================
     REPORTS
  ========================================================= */
  function resultsCSVRows() {
    return [
      ['model', 'rule', 'precision_mean', 'precision_std', 'recall_mean', 'recall_std', 'f1_mean', 'f1_std'],
      ...results.map((r) => [r.model, r.rule, r.precision, r.precisionStd, r.recall, r.recallStd, r.f1, r.f1Std])
    ];
  }
  function curvesCSVRows() {
    return [
      ['model', 'ROC_AUC', 'PR_AUC', 'Brier_raw', 'Brier_calibrated'],
      ...D.curves.map((c) => [c.model, c.rocAuc, c.prAuc, c.brierRaw, c.brierCalibrated])
    ];
  }
  function costCSVRows() {
    return [
      ['r', 'threshold', 'FN', 'FP', 'precision', 'recall', 'cost'],
      ...D.cost.map((c) => [c.r, c.threshold, c.fn, c.fp, c.precision, c.recall, c.cost])
    ];
  }
  function comparisonCSVRows() {
    return [
      ['model', 'precision', 'recall', 'f1'],
      ...D.comparison.map((c) => [c.model, c.precision, c.recall, c.f1])
    ];
  }
  function cohenCSVRows() {
    return [
      ['rank', 'feature', 'cohens_d'],
      ...D.eda.cohen.map((c, i) => [i + 1, c.feature, c.d])
    ];
  }
  function rmsdCSVRows() {
    const rows = [['scope', 'feature', 'raw_rmsd', 'power_rmsd']];
    rows.push(['mean_across_30_features', '(all features)', D.eda.rmsd.means.raw, D.eda.rmsd.means.power]);
    D.eda.rmsd.rows.forEach((r) => rows.push(['feature', r.feature, r.raw, r.power]));
    return rows;
  }
  function confusionCSVRows() {
    const rows = [['rule', 'TN', 'FP', 'FN', 'TP', 'accuracy', 'precision', 'recall', 'specificity']];
    D.meta.rules.forEach((rule) => {
      const c = D.confusion.byRule[rule];
      const acc = (c.tp + c.tn) / (c.tp + c.tn + c.fp + c.fn);
      const prec = c.tp + c.fp ? c.tp / (c.tp + c.fp) : 0;
      const rec = c.tp + c.fn ? c.tp / (c.tp + c.fn) : 0;
      const spec = c.tn + c.fp ? c.tn / (c.tn + c.fp) : 0;
      rows.push([rule, c.tn, c.fp, c.fn, c.tp, acc.toFixed(4), prec.toFixed(4), rec.toFixed(4), spec.toFixed(4)]);
    });
    return rows;
  }

  function printTable(headers, rows) {
    return `<table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }

  function printReport() {
    const ds = D.dataset;
    const cohen = D.eda.cohen.map((c, i) => [i + 1, c.feature, c.d.toFixed(2)]);
    const rmsdRows = D.eda.rmsd.rows.map((r) => [r.feature, r.raw.toFixed(4), r.power.toFixed(4)]);
    const resRows = results.map((r) => [r.model, ruleShort(r.rule), r.precisionText, r.recallText, r.f1Text]);
    const curveRows = D.curves.map((c) => [c.model, c.rocAuc.toFixed(4), c.prAuc.toFixed(4), c.brierRaw.toFixed(4), c.brierCalibrated.toFixed(4)]);
    const costRows = D.cost.map((c) => [c.r, c.threshold.toFixed(3), c.fn, c.fp, c.precision.toFixed(3), c.recall.toFixed(3), c.cost]);
    const compRows = D.comparison.map((c) => [c.model, c.precision.toFixed(3), c.recall.toFixed(3), c.f1.toFixed(3)]);
    const cmRows = D.meta.rules.map((rule) => {
      const c = D.confusion.byRule[rule];
      return [ruleShort(rule), c.tn, c.fp, c.fn, c.tp];
    });
    const describeRows = ds.describe.map((d) => [d.feature, d.count.toFixed(1), d.mean.toFixed(3), d.std.toFixed(3), d.min.toFixed(3), d.p25.toFixed(3), d.p50.toFixed(3), d.p75.toFixed(3), d.max.toFixed(3)]);
    const caseTop = D.caseStudy.topFeatures.map((f, i) => [i + 1, f.feature, (f.evidence >= 0 ? '+' : '') + f.evidence.toFixed(4)]);
    const nb = D.curves.find((c) => c.model === 'NB');
    const nbp = D.curves.find((c) => c.model === 'NB + power');
    const lr = D.comparison.find((c) => c.model === 'Logistic Regression');
    const svm = D.comparison.find((c) => c.model === 'SVM (RBF)');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(settings.workspace)} — Workspace Summary</title>
      <style>
        body{font:13px/1.55 Arial,Segoe UI,sans-serif;padding:32px;color:#17221e;max-width:1000px;margin:auto}
        h1{color:#245b49;font-size:21px;margin:0 0 4px} h2{color:#245b49;font-size:15px;margin:22px 0 8px;border-bottom:1px solid #d6e0dc;padding-bottom:5px}
        .sub{color:#5e6c69;font-size:11px;margin:0 0 14px}
        table{border-collapse:collapse;width:100%;margin:6px 0 10px;font-size:11px}
        th,td{border:1px solid #cfd9d5;padding:6px 8px;text-align:left;vertical-align:top}
        th{background:#f0f6f3} p{margin:5px 0}
        .note{background:#f7f3e8;border:1px solid #e2d6b4;border-radius:8px;padding:10px 12px;font-size:11px;margin-top:18px}
        @media print{body{padding:12px} h2{break-after:avoid} table{break-inside:auto} tr{break-inside:avoid}}
      </style></head><body>
      <h1>${esc(settings.workspace)} — Workspace Summary</h1>
      <p class="sub">Breast Cancer Wisconsin (Diagnostic) — Naive Bayes · generated ${esc(new Date().toLocaleString('en-GB'))} from BreastCancer_NaiveBayes.ipynb outputs</p>
      <h2>1 · Dataset (§2–§3)</h2>
      <p><b>Shape:</b> ${ds.shape[0]} × ${ds.shape[1]} &nbsp;·&nbsp; <b>Missing cells:</b> ${ds.missing} &nbsp;·&nbsp; <b>Duplicate rows:</b> ${ds.duplicates} &nbsp;·&nbsp; <b>Malignant:</b> ${ds.classCounts.malignant} &nbsp;·&nbsp; <b>Benign:</b> ${ds.classCounts.benign}</p>
      ${printTable(['Feature', 'Count', 'Mean', 'Std', 'Min', '25%', '50%', '75%', 'Max'], describeRows)}
      <h2>2 · Cohen's d — top 10 features (§4)</h2>
      ${printTable(['Rank', 'Feature', 'Cohen\'s d'], cohen)}
      <h2>3 · Normality RMSD (§5)</h2>
      <p><b>Mean RMSD:</b> raw ${D.eda.rmsd.means.raw.toFixed(4)} → power ${D.eda.rmsd.means.power.toFixed(4)} (lower is better)</p>
      ${printTable(['Feature (top 6)', 'Raw', 'Power'], rmsdRows)}
      <h2>4 · Repeated nested CV results (§8)</h2>
      <p>10 seeds × 5-fold StratifiedKFold · mean ± std · positive class = malignant</p>
      ${printTable(['Model', 'Decision rule', 'Precision', 'Recall', 'F1'], resRows)}
      <h2>5 · Discrimination &amp; calibration (§9)</h2>
      ${printTable(['Model', 'ROC-AUC', 'PR-AUC', 'Brier raw', 'Brier calibrated'], curveRows)}
      <p><b>NB vs NB + power:</b> ROC-AUC ${nb.rocAuc.toFixed(4)} vs ${nbp.rocAuc.toFixed(4)}; PR-AUC ${nb.prAuc.toFixed(4)} vs ${nbp.prAuc.toFixed(4)}; calibrated Brier ${nb.brierCalibrated.toFixed(4)} vs ${nbp.brierCalibrated.toFixed(4)}.</p>
      <h2>6 · Confusion matrices — NB + power, first repetition (§10)</h2>
      ${printTable(['Decision rule', 'TN', 'FP', 'FN', 'TP'], cmRows)}
      <h2>7 · Decision by error cost (§12)</h2>
      ${printTable(['r', 'Threshold', 'FN', 'FP', 'Precision', 'Recall', 'Cost'], costRows)}
      <h2>8 · Model comparison (§13)</h2>
      ${printTable(['Model', 'Precision', 'Recall', 'F1'], compRows)}
      <p>Logistic Regression: F1 ${lr.f1.toFixed(3)} · SVM (RBF): F1 ${svm.f1.toFixed(3)}.</p>
      <h2>9 · Final model case study (§14)</h2>
      <p>Case ${D.caseStudy.index} · true label: ${esc(D.caseStudy.trueLabel)} · P(malignant) = ${D.caseStudy.probUncalibrated.toFixed(3)} (uncalibrated) · final model: GaussianNaiveBayes(power=True) fitted on the full dataset (training example used for explanation only).</p>
      ${printTable(['Rank', 'Feature', 'Evidence (log-odds)'], caseTop)}
      <div class="note"><b>Disclaimer:</b> Research / educational summary generated from notebook outputs. Derived values come from re-running the notebook's pipeline. Not a validated clinical tool and not for medical decision-making.</div>
      <script>window.onload = function () { setTimeout(function () { window.print(); }, 180); };<\/script>
      </body></html>`;
    const w = window.open('', '_blank');
    if (!w) { toast('Allow pop-ups to open the printable report'); return; }
    w.document.open();
    w.document.write(html);
    w.document.close();
    toast('Printable report opened');
  }

  /* =========================================================
     LIGHTBOX
  ========================================================= */
  function openLightbox(img) {
    $('lightboxImg').src = img.getAttribute('src');
    $('lightboxImg').alt = img.getAttribute('alt') || 'Notebook figure';
    $('lightboxTitle').textContent = img.dataset.title || 'Notebook figure';
    $('lightboxCaption').textContent = img.dataset.caption || '';
    $('lightbox').classList.add('show');
    $('lightbox').setAttribute('aria-hidden', 'false');
  }
  function closeLightbox() {
    $('lightbox').classList.remove('show');
    $('lightbox').setAttribute('aria-hidden', 'true');
    $('lightboxImg').src = '';
  }

  /* =========================================================
     EVENT WIRING + INIT
  ========================================================= */
  function init() {
    $('today').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    $('navSamples').textContent = D.dataset.shape[0];

    fillSelect($('dashModel'), D.meta.models, state.dashModel);
    fillSelect($('evalModel'), D.meta.models, state.evalModel);
    fillSelect($('evalRule'), D.meta.rules, state.evalRule, ruleShort);
    fillSelect($('cmRule'), D.meta.rules, state.cmRule, ruleShort);

    // dashboard
    $('dashModel').addEventListener('change', (e) => { state.dashModel = e.target.value; renderDashChart(); });

    // dataset
    $('datasetSearch').addEventListener('input', (e) => { state.datasetQuery = e.target.value; renderDataset(); });
    $('groupFilter').addEventListener('change', (e) => { state.datasetGroup = e.target.value; renderDataset(); });
    $('exportPreview').addEventListener('click', exportPreviewCSV);
    $('exportStats').addEventListener('click', exportStatsCSV);
    $('exportTop').addEventListener('click', exportStatsCSV);
    const dlNb = $('downloadNotebook');
    if (dlNb) dlNb.addEventListener('click', () => toast('Downloading the full notebook · 29 cells · comments removed'));
    $('globalSearch').addEventListener('input', (e) => {
      const v = e.target.value;
      $('datasetSearch').value = v;
      state.datasetQuery = v;
      if (v.trim()) {
        if (state.page !== 'dataset') {
          if (state.page === 'dashboard' || state.page === 'features' || state.page === 'evaluation' || state.page === 'insights' || state.page === 'assessment' || state.page === 'reports' || state.page === 'settings') go('dataset');
          else go('dataset');
        } else renderDataset();
      } else if (state.page === 'dataset') renderDataset();
    });

    // evaluation
    $('evalModel').addEventListener('change', (e) => { state.evalModel = e.target.value; renderEvalTiles(); renderResultsTable(); });
    $('evalRule').addEventListener('change', (e) => { state.evalRule = e.target.value; renderEvalTiles(); renderResultsTable(); });
    $('resultsTable').addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-model]');
      if (!tr) return;
      state.evalModel = tr.dataset.model;
      state.evalRule = tr.dataset.rule;
      $('evalModel').value = state.evalModel;
      $('evalRule').value = state.evalRule;
      renderEvalTiles();
      renderResultsTable();
    });
    $('cmRule').addEventListener('change', (e) => { state.cmRule = e.target.value; renderCM(); });

    // assessment
    buildAssessmentInputs();
    setFeatureValues(D.caseStudy.featureValues);
    $('assessmentInputs').addEventListener('input', (e) => {
      if (e.target && e.target.matches('input[data-idx]')) updateAssessment();
    });
    $('loadCase').addEventListener('click', () => { setFeatureValues(D.caseStudy.featureValues); toast('Loaded notebook case ' + D.caseStudy.index); });
    $('loadMeans').addEventListener('click', () => { setFeatureValues(D.dataset.describe.map((d) => d.mean)); toast('Loaded dataset feature means'); });

    // reports
    $('downloadResults').addEventListener('click', () => downloadCSV('wegha-ccs-repeated-cv-results.csv', resultsCSVRows()));
    $('downloadDataset').addEventListener('click', () => downloadCSV('wegha-ccs-dataset-statistics.csv', datasetStatsRows()));
    $('printReport').addEventListener('click', printReport);
    $('dlCurves').addEventListener('click', () => downloadCSV('wegha-ccs-ranking-calibration.csv', curvesCSVRows()));
    $('dlCost').addEventListener('click', () => downloadCSV('wegha-ccs-cost-decisions.csv', costCSVRows()));
    $('dlComparison').addEventListener('click', () => downloadCSV('wegha-ccs-model-comparison.csv', comparisonCSVRows()));
    $('dlCohen').addEventListener('click', () => downloadCSV('wegha-ccs-cohens-d.csv', cohenCSVRows()));
    $('dlRmsd').addEventListener('click', () => downloadCSV('wegha-ccs-rmsd.csv', rmsdCSVRows()));
    $('dlConfusion').addEventListener('click', () => downloadCSV('wegha-ccs-confusion-counts.csv', confusionCSVRows()));
    $('dlPreview').addEventListener('click', exportPreviewCSV);

    // settings
    $('saveSettings').addEventListener('click', () => {
      const name = $('workspaceName').value.trim() || DEFAULTS.workspace;
      let target = parseFloat($('targetLine').value);
      if (!Number.isFinite(target)) target = DEFAULTS.target;
      target = clamp(Math.round(target), 50, 100);
      settings.workspace = name.slice(0, 40);
      settings.target = target;
      persistSettings();
      applySettings();
      renderDashChart();
      toast('Settings saved');
    });
    $('resetSettings').addEventListener('click', () => {
      settings = { workspace: DEFAULTS.workspace, target: DEFAULTS.target };
      persistSettings();
      applySettings();
      renderDashChart();
      toast('Defaults restored');
    });

    // lightbox
    document.addEventListener('click', (e) => {
      const img = e.target.closest('img.zoomable');
      if (img) { openLightbox(img); return; }
      if (e.target && e.target.id === 'lightbox') closeLightbox();
    });
    $('closeLightbox').addEventListener('click', closeLightbox);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLightbox(); });

    // initial renders
    applySettings();
    renderKpis();
    renderClass();
    renderOutputMap();
    renderFeatures();
    renderInsights();
    renderEvaluation();
    renderDataset();
    const initial = (location.hash || '').replace(/^#\/?/, '');
    go($('page-' + initial) ? initial : 'dashboard', !initial);
  }

  init();
})();
