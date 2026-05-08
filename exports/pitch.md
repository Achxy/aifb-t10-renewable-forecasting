---
marp: true
theme: default
paginate: true
size: 16:9
backgroundColor: "#faf9f6"
color: "#171a14"
style: |
  section {
    font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
    padding: 50px 80px;
  }
  h1 { font-size: 2.2em; font-weight: 800; color: #171a14; line-height: 1.08; }
  h2 { font-size: 1em; font-weight: 700; color: #c4742b; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 0.3em; }
  p, li { font-size: 0.85em; line-height: 1.55; color: #5c6057; }
  .sub { font-size: 0.9em; color: #5c6057; margin-top: 0.3em; }
  .stat-box { display: inline-block; background: #f7ede2; border: 1.5px solid #c4742b; border-radius: 8px; padding: 12px 28px; text-align: center; min-width: 120px; margin: 0 10px; }
  .stat-val { font-size: 1.6em; font-weight: 800; color: #c4742b; display: block; }
  .stat-lbl { font-size: 0.6em; color: #8c5219; }
  .cards { display: flex; gap: 16px; }
  .card { flex: 1; background: #fff; border: 1px solid #e6e3db; border-radius: 8px; padding: 16px 20px; }
  .card-num { font-size: 1.4em; font-weight: 800; color: #c4742b; }
  .card-title { font-size: 0.9em; font-weight: 700; color: #171a14; margin: 4px 0; }
  .card-body { font-size: 0.75em; color: #5c6057; line-height: 1.45; }
  .rule { border: none; border-top: 2px solid #c4742b; opacity: 0.4; margin: 16px 0; }
  .callout { background: #f7ede2; border-left: 3px solid #c4742b; padding: 10px 14px; font-size: 0.78em; color: #5c6057; }
  footer { font-size: 0.5em; color: #b0b5aa; }
---

<!-- _class: lead -->
<!-- _paginate: false -->

## Theme 10 — KREDL / KSPDCL

# GridCast Karnataka turns weather uncertainty into dispatch-ready renewable forecasts.

<div class="sub">A forecasting and decision-support layer for plant and cluster level solar and wind generation.</div>

<hr class="rule">

<div style="text-align:center;margin-top:30px">
<div class="stat-box"><span class="stat-val">93.1%</span><span class="stat-lbl">90% interval coverage</span></div>
<div class="stat-box"><span class="stat-val">76.4%</span><span class="stat-lbl">vs persistence MAE</span></div>
<div class="stat-box"><span class="stat-val">0</span><span class="stat-lbl">Hosted LLM calls</span></div>
</div>

---

## Problem framing

# The hard part is not just accuracy. It is usable certainty under operational constraints.

Karnataka's renewable fleet is geographically spread and weather-sensitive. Operators need day-ahead and intra-day forecasts that carry explicit uncertainty, not a single number they must second-guess.

<hr class="rule">

<div class="cards">
<div class="card">
<div class="card-num">1</div>
<div class="card-title">Variability is local</div>
<div class="card-body">Cloud cover, GHI, temperature, wind speed, direction and terrain change generation differently by plant. A single-state model creates blind spots.</div>
</div>
<div class="card">
<div class="card-num">2</div>
<div class="card-title">Single-model generalisation</div>
<div class="card-body">Separate models for every plant are brittle. Asset, geography and season features let one model family serve every asset class and aggregation level.</div>
</div>
<div class="card">
<div class="card-num">3</div>
<div class="card-title">Sensitive-data boundary</div>
<div class="card-body">Real SCADA may not leave controlled environments. The sandbox runs on masked or synthetic data and requires no hosted LLM calls.</div>
</div>
</div>

<div class="callout" style="margin-top:16px">Non-negotiable: sit beside the existing stack, ingest available data, publish forecasts and explanations.</div>

---

## Model design

# A global weather-to-power learner with physics guardrails and calibrated quantiles.

<hr class="rule">

<div class="cards">
<div class="card">
<div class="card-num">A</div>
<div class="card-title">Physics conversion</div>
<div class="card-body">PVWatts-style irradiance and temperature conversion for solar. Wind curves handle cut-in, rated and furling regions.</div>
</div>
<div class="card">
<div class="card-num">B</div>
<div class="card-title">Residual learner</div>
<div class="card-body">Asset, geography, season, hour and weather features help the layer generalise across plants and clusters.</div>
</div>
<div class="card">
<div class="card-num">C</div>
<div class="card-title">Quantile calibration</div>
<div class="card-body">Rolling residuals produce 50% and 90% intervals with coverage monitoring by asset and horizon.</div>
</div>
<div class="card">
<div class="card-num">D</div>
<div class="card-title">Operator output</div>
<div class="card-body">Template explanations map drivers to clear actions. No hosted LLM is required.</div>
</div>
</div>

<div class="callout" style="margin-top:14px">In production: gradient boosted quantile trees, temporal convolutions, or simple ensemble. Architecture does not prescribe a specific algorithm.</div>

---

## Working prototype

# The first screen is an operations console, not a static forecast report.

Reviewers can switch solar or wind assets, aggregate by cluster, compare the uncertainty band, and read driver explanations in plain language.

<hr class="rule">

<div class="cards" style="margin-top:12px">
<div class="card"><div class="card-title" style="color:#c4742b">Forecast</div><div style="font-size:1em;font-weight:700">Median + 90% interval</div></div>
<div class="card"><div class="card-title" style="color:#c4742b">Explainability</div><div style="font-size:1em;font-weight:700">Drivers by hour</div></div>
<div class="card"><div class="card-title" style="color:#c4742b">Decision support</div><div style="font-size:1em;font-weight:700">Reserve-aware call</div></div>
</div>

<div style="background:#f8f8f6;border:1px solid #e6e3db;border-radius:8px;padding:20px;margin-top:20px;text-align:center">
<div style="font-weight:700;color:#5c6057;margin-bottom:6px">Operations Console</div>
<div style="font-size:0.75em;color:#9aa394">Pavagada Solar Park &nbsp;|&nbsp; 24h forecast &nbsp;|&nbsp; Confidence: Medium</div>
<div style="font-size:0.8em;color:#5c6057;margin-top:6px">Expected: 18,420 MWh &nbsp;|&nbsp; Peak: 1,847 MW at 13:00 &nbsp;|&nbsp; Interval: 23.4% &nbsp;|&nbsp; CF: 37.4%</div>
</div>

---

## Uncertainty & explanations

# Every forecast carries its range, its drivers, and the reason confidence changed.

Operators see the median, 50% interval, 90% interval, confidence label, and plain-language driver narrative for any selected hour.

<hr class="rule">

<div class="cards" style="margin-top:10px">
<div class="card" style="text-align:center;padding:24px">
<div class="card-title" style="color:#c4742b;margin-bottom:8px">Solar forecast interval</div>
<div style="font-size:0.7em;color:#9aa394">90% interval &nbsp;&nbsp;&nbsp; Median &nbsp;&nbsp;&nbsp; 50% interval</div>
</div>
<div class="card">
<div class="card-title" style="color:#c4742b;margin-bottom:8px">Driver attribution at 13:00</div>

| Driver | Impact |
|--------|--------|
| GHI / clear-sky curve | +867 MW |
| Cloud cover | −342 MW |
| Module temperature | −78 MW |
| Historical pattern | +24 MW |

</div>
</div>

<div class="callout" style="margin-top:12px">Cloud growth reduces expected output and widens the interval. Wind forecasts use power-curve sensitivity near cut-in and rated-speed regions.</div>

---

## Evaluation

# Masked replay shows the layer beats simple baselines while keeping interval coverage visible.

The demo uses a deterministic masked replay. In production, a walk-forward backtest with real SCADA data validates performance.

<hr class="rule">

| Baseline | Mean Absolute Error |
|----------|---------------------|
| **GridCast model** | 7.3 MW |
| Persistence baseline | 37.3 MW |
| Climatology baseline | 39.8 MW |

<div style="text-align:center;margin-top:20px">
<div class="stat-box"><span class="stat-val">93.1%</span><span class="stat-lbl">90% interval coverage</span></div>
<div class="stat-box"><span class="stat-val">76.4%</span><span class="stat-lbl">Improvement vs persistence</span></div>
</div>

<div class="callout" style="margin-top:14px">Risk control: report coverage, not just point accuracy. A sharp forecast that misses the interval is worse than a cautious one that covers the range.</div>

---

## Sandbox implementation plan

# The first deployable version can be proven without touching existing grid systems.

<hr class="rule">

<div class="cards">
<div class="card">
<div class="card-num">1</div>
<div class="card-title">Data contract</div>
<div class="card-body">Load masked generation, weather forecasts, asset metadata and hierarchy mappings from files or read-only database views.</div>
</div>
<div class="card">
<div class="card-num">2</div>
<div class="card-title">Model replay</div>
<div class="card-body">Train global solar and wind model family. Calibrate intervals with rolling residuals and report baseline comparisons.</div>
</div>
<div class="card">
<div class="card-num">3</div>
<div class="card-title">Decision layer</div>
<div class="card-body">Publish forecasts, explanations, scenario deltas, confidence bands and downloadable schedules.</div>
</div>
</div>

<div class="callout" style="margin-top:14px">Submission-ready: working demo at t10.theprism.fyi, FastAPI layer, Remotion demo video (2m46s, Manipal voice), screenshots, source bundle.</div>

---

<!-- _class: lead -->
<!-- _paginate: false -->
<!-- _backgroundColor: "#171a14" -->
<!-- _color: "#faf9f6" -->

# GridCast Karnataka

<div style="color:rgba(250,249,246,0.6);font-size:1em">Probabilistic Solar and Wind Forecasting Layer</div>

<hr class="rule" style="opacity:0.2;width:40%;margin:20px auto">

<div style="text-align:center;margin-top:24px">
<div class="stat-box" style="background:rgba(255,255,255,0.06);border-color:rgba(196,116,43,0.4)"><span class="stat-val">93.1%</span><span class="stat-lbl" style="color:rgba(250,249,246,0.5)">Coverage</span></div>
<div class="stat-box" style="background:rgba(255,255,255,0.06);border-color:rgba(196,116,43,0.4)"><span class="stat-val">76.4%</span><span class="stat-lbl" style="color:rgba(250,249,246,0.5)">vs persistence</span></div>
<div class="stat-box" style="background:rgba(255,255,255,0.06);border-color:rgba(196,116,43,0.4)"><span class="stat-val">4</span><span class="stat-lbl" style="color:rgba(250,249,246,0.5)">Assets</span></div>
</div>

<div style="margin-top:24px;font-size:0.75em;color:rgba(250,249,246,0.4)">
✓ Works with masked or synthetic data &nbsp;&nbsp; ✓ No hosted LLM calls &nbsp;&nbsp; ✓ Sidecar to existing SCADA and EMS
</div>
