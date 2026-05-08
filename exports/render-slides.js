const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const slides = [
  { name: '01-title', dark: false },
  { name: '02-problem', dark: false },
  { name: '03-model', dark: false },
  { name: '04-prototype', dark: false },
  { name: '05-uncertainty', dark: false },
  { name: '06-evaluation', dark: false },
  { name: '07-implementation', dark: false },
  { name: '08-closing', dark: true },
];

const css = `
* { margin: 0; padding: 0; box-sizing: border-box; }
body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #171a14; background: #faf9f6; width: 1920px; height: 1080px; overflow: hidden; display: flex; flex-direction: column; padding: 80px 120px; }
body.dark { background: linear-gradient(135deg, #2a2018, #171a14); color: #faf9f6; }

.eyebrow { font-size: 22px; font-weight: 700; color: #c4742b; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 16px; }
body.dark .eyebrow { color: #c4742b; }

h1 { font-size: 60px; font-weight: 800; line-height: 1.06; color: #171a14; margin-bottom: 20px; max-width: 1300px; }
body.dark h1 { color: #faf9f6; }

.subtitle { font-size: 28px; line-height: 1.5; color: #5c6057; max-width: 1200px; }
body.dark .subtitle { color: rgba(250,249,246,0.55); }

.rule { width: 100%; height: 2px; background: #c4742b; opacity: 0.4; margin: 24px 0 28px; }

.cards { display: flex; gap: 24px; flex: 1; }
.card { flex: 1; background: #fff; border: 2px solid #e6e3db; border-radius: 12px; padding: 28px 32px; display: flex; flex-direction: column; gap: 8px; }
.card-num { font-size: 44px; font-weight: 800; color: #c4742b; line-height: 1; }
.card-title { font-size: 28px; font-weight: 700; color: #171a14; }
.card-body { font-size: 22px; line-height: 1.5; color: #5c6057; }

.stats { display: flex; gap: 32px; justify-content: center; margin-top: 32px; }
.stat { background: #f7ede2; border: 2px solid #c4742b; border-radius: 12px; padding: 24px 48px; text-align: center; min-width: 220px; }
.stat-value { font-size: 52px; font-weight: 800; color: #c4742b; display: block; line-height: 1.1; }
.stat-label { font-size: 20px; color: #8c5219; display: block; margin-top: 6px; }
body.dark .stat { background: rgba(255,255,255,0.06); border-color: rgba(196,116,43,0.35); }
body.dark .stat-label { color: rgba(250,249,246,0.45); }

.feature-row { display: flex; gap: 24px; margin-top: 16px; }
.feature-block { flex: 1; background: #fff; border: 2px solid #e6e3db; border-radius: 12px; padding: 28px 32px; }
.feature-title { font-size: 22px; font-weight: 700; color: #c4742b; margin-bottom: 8px; }
.feature-desc { font-size: 28px; font-weight: 700; color: #171a14; }

.pipeline { display: flex; gap: 0; margin-top: 20px; }
.pipe-step { flex: 1; border-top: 4px solid #c4742b; padding: 20px 16px 0; }
.pipe-num { font-size: 18px; font-weight: 800; color: #c4742b; }
.pipe-title { font-size: 26px; font-weight: 700; color: #171a14; margin: 6px 0; }
.pipe-desc { font-size: 19px; line-height: 1.4; color: #5c6057; }

.callout { background: #f7ede2; border-left: 6px solid #c4742b; padding: 18px 24px; font-size: 22px; line-height: 1.5; color: #5c6057; margin-top: 16px; }

.footer { position: absolute; bottom: 32px; left: 120px; right: 120px; font-size: 16px; color: #b0b5aa; border-top: 1px solid #e6e3db; padding-top: 12px; }
body.dark .footer { border-top-color: rgba(250,249,246,0.08); color: rgba(250,249,246,0.25); }

.console-box { background: #f7f7f5; border: 2px solid #e6e3db; border-radius: 12px; padding: 48px; flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; margin-top: 16px; }
.console-title { font-size: 30px; font-weight: 700; color: #5c6057; margin-bottom: 16px; }
.console-meta { font-size: 20px; color: #9aa394; }
.console-data { font-size: 24px; color: #5c6057; margin-top: 14px; }

.two-col { display: flex; gap: 32px; flex: 1; margin-top: 12px; }
.col { flex: 1; display: flex; flex-direction: column; gap: 16px; }
.col-box { background: #fff; border: 2px solid #e6e3db; border-radius: 12px; padding: 28px; flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; }
.col-box-title { font-size: 24px; font-weight: 700; color: #c4742b; margin-bottom: 20px; }

.driver-table { width: 100%; border-collapse: collapse; }
.driver-table td { padding: 10px 0; font-size: 22px; border-bottom: 1px solid #eee; }
.driver-table td:first-child { color: #171a14; font-weight: 600; }
.driver-table td:last-child { text-align: right; font-weight: 700; color: #c4742b; }

.eval-table { width: 80%; margin: 16px auto; border-collapse: collapse; }
.eval-table td { padding: 14px 20px; font-size: 24px; border-bottom: 1px solid #e6e3db; }
.eval-table td:first-child { color: #171a14; font-weight: 600; }
.eval-table td:last-child { text-align: right; font-weight: 700; color: #c4742b; font-family: 'Courier New', monospace; }
.eval-table tr:first-child td:last-child { font-size: 28px; }

.risk-box { background: #fff3e6; border: 2px solid #c4742b; border-radius: 12px; padding: 24px 32px; margin-top: 16px; }
.risk-title { font-size: 24px; font-weight: 700; color: #c4742b; margin-bottom: 12px; }
.risk-body { font-size: 20px; line-height: 1.5; color: #5c6057; }

.closing { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; gap: 32px; }
.closing-title { font-size: 80px; font-weight: 800; color: #faf9f6; }
.closing-sub { font-size: 36px; color: rgba(250,249,246,0.5); }
.checkmarks { display: flex; gap: 32px; font-size: 22px; color: rgba(250,249,246,0.42); }
`;

const htmlPrefix = `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>${css}</style></head><body`;

const slidesContent = [
  // 01 - Title
  `<div class="eyebrow">Theme 10 — KREDL / KSPDCL</div>
<h1>GridCast Karnataka turns weather uncertainty into dispatch-ready renewable forecasts.</h1>
<div class="subtitle">A forecasting and decision-support layer for plant and cluster level solar and wind generation. Built for masked or synthetic data with calibrated uncertainty and no hosted LLM dependency.</div>
<div class="rule"></div>
<div style="font-size:28px;color:#5c6057;margin-bottom:20px">24-hour state forecast with median and 90% intervals — reserve calls use ranges, not a single point.</div>
<div class="stats">
<div class="stat"><span class="stat-value">93.1%</span><span class="stat-label">Mean 90% coverage</span></div>
<div class="stat"><span class="stat-value">76.4%</span><span class="stat-label">MAE lift vs persistence</span></div>
<div class="stat"><span class="stat-value">0</span><span class="stat-label">Hosted LLM calls</span></div>
</div>
<div class="footer">GridCast Karnataka &nbsp;|&nbsp; Theme 10 — AI for Renewable Generation Forecasting &nbsp;|&nbsp; KREDL / KSPDCL</div>`,

  // 02 - Problem
  `<div class="eyebrow">Problem framing</div>
<h1>The hard part is not just accuracy. It is usable certainty under operational constraints.</h1>
<div class="subtitle">Karnataka's renewable fleet is geographically spread and weather-sensitive. Operators need day-ahead and intra-day forecasts that carry explicit uncertainty, not a single number they must second-guess.</div>
<div class="rule"></div>
<div class="cards">
<div class="card"><div class="card-num">1</div><div class="card-title">Variability is local</div><div class="card-body">Cloud cover, GHI, temperature, wind speed, direction and terrain change generation differently by plant. A single-state model creates blind spots.</div></div>
<div class="card"><div class="card-num">2</div><div class="card-title">Single-model generalisation</div><div class="card-body">Separate models for every plant are brittle. Asset, geography and season features let one model family serve every asset class and aggregation level.</div></div>
<div class="card"><div class="card-num">3</div><div class="card-title">Sensitive-data boundary</div><div class="card-body">Real SCADA may not leave controlled environments. The sandbox runs on masked or synthetic data and requires no hosted LLM calls on operational data.</div></div>
</div>
<div class="callout">Non-negotiable architecture: sit beside the existing stack, ingest available data, publish forecasts and explanations.</div>
<div class="footer">GridCast Karnataka &nbsp;|&nbsp; Theme 10 — AI for Renewable Generation Forecasting &nbsp;|&nbsp; KREDL / KSPDCL</div>`,

  // 03 - Model
  `<div class="eyebrow">Model design</div>
<h1>A global weather-to-power learner with physics guardrails and calibrated quantiles.</h1>
<div class="rule"></div>
<div class="cards">
<div class="card"><div class="card-num">A</div><div class="card-title">Physics conversion</div><div class="card-body">PVWatts-style irradiance and temperature conversion for solar. Wind curves handle cut-in, rated and furling regions.</div></div>
<div class="card"><div class="card-num">B</div><div class="card-title">Residual learner</div><div class="card-body">Asset, geography, season, hour and weather features help the layer generalise across plants and clusters.</div></div>
<div class="card"><div class="card-num">C</div><div class="card-title">Quantile calibration</div><div class="card-body">Rolling residuals produce 50% and 90% intervals with coverage monitoring by asset and horizon.</div></div>
<div class="card"><div class="card-num">D</div><div class="card-title">Operator output</div><div class="card-body">Template explanations map drivers to clear actions. No hosted LLM is required.</div></div>
</div>
<div class="pipeline">
<div class="pipe-step"><div class="pipe-num">1</div><div class="pipe-title">Weather</div><div class="pipe-desc">NWP, satellite, plant meter history</div></div>
<div class="pipe-step"><div class="pipe-num">2</div><div class="pipe-title">Asset</div><div class="pipe-desc">Geography, season, hierarchy</div></div>
<div class="pipe-step"><div class="pipe-num">3</div><div class="pipe-title">Forecast</div><div class="pipe-desc">Median + uncertainty bands</div></div>
<div class="pipe-step"><div class="pipe-num">4</div><div class="pipe-title">Intervals</div><div class="pipe-desc">Calibrated 50% and 90% PI</div></div>
<div class="pipe-step"><div class="pipe-num">5</div><div class="pipe-title">Decision</div><div class="pipe-desc">Reserve-aware operator call</div></div>
</div>
<div class="callout">In production, the residual learner can be gradient boosted quantile trees, temporal convolutions, or a simple ensemble. The architecture does not prescribe a specific algorithm.</div>
<div class="footer">GridCast Karnataka &nbsp;|&nbsp; Theme 10 — AI for Renewable Generation Forecasting &nbsp;|&nbsp; KREDL / KSPDCL</div>`,

  // 04 - Prototype
  `<div class="eyebrow">Working prototype</div>
<h1>The first screen is an operations console, not a static forecast report.</h1>
<div class="subtitle">Reviewers can switch solar or wind assets, aggregate by cluster, compare the uncertainty band, and read driver explanations in plain language.</div>
<div class="rule"></div>
<div class="feature-row">
<div class="feature-block"><div class="feature-title">Forecast</div><div class="feature-desc">Median + 90% interval</div></div>
<div class="feature-block"><div class="feature-title">Explainability</div><div class="feature-desc">Drivers by hour</div></div>
<div class="feature-block"><div class="feature-title">Decision support</div><div class="feature-desc">Reserve-aware call</div></div>
</div>
<div class="console-box">
<div class="console-title">GridCast Karnataka — Operations Console</div>
<div class="console-meta">Pavagada Solar Park &nbsp;|&nbsp; 24h forecast &nbsp;|&nbsp; Confidence: Medium</div>
<div class="console-data">Expected: 18,420 MWh &nbsp;|&nbsp; Peak: 1,847 MW at 13:00 &nbsp;|&nbsp; Interval width: 23.4% &nbsp;|&nbsp; CF: 37.4%</div>
</div>
<div class="footer">GridCast Karnataka &nbsp;|&nbsp; Theme 10 — AI for Renewable Generation Forecasting &nbsp;|&nbsp; KREDL / KSPDCL</div>`,

  // 05 - Uncertainty
  `<div class="eyebrow">Uncertainty &amp; explanations</div>
<h1>Every forecast carries its range, its drivers, and the reason confidence changed.</h1>
<div class="subtitle">Operators see the median, 50% interval, 90% interval, confidence label, and plain-language driver narrative for any selected hour.</div>
<div class="rule"></div>
<div class="two-col">
<div class="col"><div class="col-box"><div class="col-box-title">Solar forecast interval</div><div style="font-size:18px;color:#9aa394">90% interval &nbsp;&nbsp;&nbsp; Median &nbsp;&nbsp;&nbsp; 50% interval</div></div></div>
<div class="col"><div class="col-box">
<div class="col-box-title">Driver attribution at 13:00</div>
<table class="driver-table">
<tr><td>GHI / clear-sky curve</td><td>+867 MW</td></tr>
<tr><td>Cloud cover reduction</td><td>−342 MW</td></tr>
<tr><td>Module temperature</td><td>−78 MW</td></tr>
<tr><td>Historical pattern</td><td>+24 MW</td></tr>
</table>
</div></div>
</div>
<div class="callout">Cloud growth reduces expected output and widens the interval. Wind spells use power-curve sensitivity near cut-in and rated-speed wind.</div>
<div class="footer">GridCast Karnataka &nbsp;|&nbsp; Theme 10 — AI for Renewable Generation Forecasting &nbsp;|&nbsp; KREDL / KSPDCL</div>`,

  // 06 - Evaluation
  `<div class="eyebrow">Evaluation</div>
<h1>Masked replay shows the layer beats simple baselines while keeping interval coverage visible.</h1>
<div class="subtitle">The demo uses a deterministic masked replay. In production, a walk-forward backtest with real SCADA data validates performance.</div>
<div class="rule"></div>
<table class="eval-table">
<tr><td>GridCast model</td><td>7.3 MW</td></tr>
<tr><td>Persistence baseline</td><td>37.3 MW</td></tr>
<tr><td>Climatology baseline</td><td>39.8 MW</td></tr>
</table>
<div class="stats" style="margin-top:24px">
<div class="stat"><span class="stat-value">93.1%</span><span class="stat-label">90% interval coverage</span></div>
<div class="stat"><span class="stat-value">76.4%</span><span class="stat-label">Improvement vs persistence</span></div>
</div>
<div class="callout">Risk control: keep reporting coverage, not just point accuracy. A sharp forecast that misses the interval is worse than a cautious one that covers the range.</div>
<div class="footer">GridCast Karnataka &nbsp;|&nbsp; Theme 10 — AI for Renewable Generation Forecasting &nbsp;|&nbsp; KREDL / KSPDCL</div>`,

  // 07 - Implementation
  `<div class="eyebrow">Sandbox implementation plan</div>
<h1>The first deployable version can be proven without touching existing grid systems.</h1>
<div class="rule"></div>
<div class="cards">
<div class="card"><div class="card-num">1</div><div class="card-title">Data contract</div><div class="card-body">Load masked generation, weather forecasts, asset metadata and hierarchy mappings from files or read-only database views.</div></div>
<div class="card"><div class="card-num">2</div><div class="card-title">Model replay</div><div class="card-body">Train global solar and wind model family. Calibrate intervals with rolling residuals and report baseline comparisons.</div></div>
<div class="card"><div class="card-num">3</div><div class="card-title">Decision layer</div><div class="card-body">Publish forecasts, explanations, scenario deltas, confidence bands and downloadable schedules.</div></div>
</div>
<div class="risk-box">
<div class="risk-title">Key risks and mitigations</div>
<div class="risk-body">Data gaps → quality gates and fallback baselines &nbsp;|&nbsp; Drift → coverage monitoring and scheduled recalibration &nbsp;|&nbsp; Adoption → plain-language narratives bridge model-to-operations.</div>
</div>
<div class="callout">Submission-ready artifacts: working demo at t10.theprism.fyi, FastAPI layer, Remotion demo video (2m46s with Manipal voice), screenshots, source bundle.</div>
<div class="footer">GridCast Karnataka &nbsp;|&nbsp; Theme 10 — AI for Renewable Generation Forecasting &nbsp;|&nbsp; KREDL / KSPDCL</div>`,

  // 08 - Closing
  `<div class="closing">
<div class="closing-title">GridCast Karnataka</div>
<div class="closing-sub">Probabilistic Solar and Wind Forecasting Layer</div>
<div class="rule" style="width:320px;margin:0 auto"></div>
<div class="stats">
<div class="stat"><span class="stat-value">93.1%</span><span class="stat-label">Coverage</span></div>
<div class="stat"><span class="stat-value">76.4%</span><span class="stat-label">vs persistence</span></div>
<div class="stat"><span class="stat-value">4</span><span class="stat-label">Assets</span></div>
</div>
<div class="checkmarks">✓ Works with masked or synthetic data &nbsp;&nbsp; ✓ No hosted LLM calls &nbsp;&nbsp; ✓ Sidecar to existing SCADA and EMS</div>
</div>
<div class="footer">GridCast Karnataka &nbsp;|&nbsp; Theme 10 — KREDL / KSPDCL &nbsp;|&nbsp; t10.theprism.fyi</div>`,
];

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  const outDir = path.join(__dirname, 'slide-pngs');
  fs.mkdirSync(outDir, { recursive: true });

  for (let i = 0; i < slides.length; i++) {
    const s = slides[i];
    const bodyClass = s.dark ? ' class="dark"' : '';
    const fullHtml = `${htmlPrefix}${bodyClass}>${slidesContent[i]}</body></html>`;
    
    const filePath = path.join(outDir, `${s.name}.html`);
    fs.writeFileSync(filePath, fullHtml);
    
    const page = await context.newPage();
    await page.goto(`file://${filePath}`, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(outDir, `${s.name}.png`), fullPage: false });
    await page.close();
    
    console.log(`✓ ${s.name}.png`);
  }
  
  await browser.close();
  console.log('\nDone! All 8 slides captured at 1920x1080');
}
main().catch(console.error);
