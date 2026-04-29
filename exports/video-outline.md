# T10 Video Outline

## Scene 1: Problem Statement (0:00-0:30)

**Visual:** Dark background. Statistic appears: "9,690 MW renewable capacity in Karnataka." Text fades. New text: "Day-ahead forecasts submitted by 10 AM. No uncertainty intervals. No driver explanations." Cut to a simplified map of Karnataka with solar and wind cluster locations pulsing.

**Narration key points:** Karnataka has nearly 10 GW of solar and wind. KREDL submits forecasts to power exchanges daily. Current methods provide point forecasts with no uncertainty ranges. Operators cannot distinguish a confident forecast from a wild guess.

**Transition:** Map zooms into Pavagada Solar Park. Animation of a forecast line appearing with a widening uncertainty band.

## Scene 2: The Forecasting Challenge (0:30-1:00)

**Visual:** Split screen. Left: a clear-sky day with steady solar output. Right: a monsoon day with output swinging between 30% and 90% of capacity. A persistence forecast line overlays both: it matches the clear day but misses the monsoon day entirely. Error metric appears: "Persistence nRMSE: 18-25% on variable days."

**Narration key points:** Persistence works on clear days. It fails during monsoon transitions, dust events and cloud ramps. Raw NWP adds weather information but carries systematic biases from coarse resolution and terrain smoothing. Neither method tells operators how much to trust the number.

**Transition:** Error bars dissolve into a calibrated prediction interval band. Text: "What if forecasts came with confidence ranges?"

## Scene 3: Screen 1 Walkthrough - Plant and Cluster Dashboard (1:00-1:50)

**Visual:** Full dashboard view. Time-series chart with Pavagada Solar 24-hour forecast. Point forecast in solid blue. 90% prediction interval as shaded band. Y-axis labeled in MW. Toggle control switches to Chitradurga Wind. Chart redraws with wider interval. Confidence badge changes from green "High" to amber "Medium." Aggregation bar at bottom sums to Karnataka total.

**Narration key points:** The primary screen shows day-ahead forecasts with explicit uncertainty. Solar intervals are tighter than wind intervals. The confidence badge translates statistical interval width into an operator-readable category. The aggregation bar provides the single number for exchange submission.

**Transition:** Cursor clicks the Chitradurga 2 PM bar. Dashboard transitions to the explanation panel.

## Scene 4: Screen 2 Walkthrough - Weather Drivers and Uncertainty (1:50-2:50)

**Visual:** SHAP waterfall chart fills the main area. Green bars (positive drivers) and red bars (negative drivers) stack from the base value to the prediction. A gray uncertainty bar spans the prediction interval. Below: templated text explanation. Side panel: what-if sliders for cloud cover and wind speed.

**Narration key points:** SHAP decomposes each forecast into weather driver contributions. Wind speed adds, wind direction subtracts, turbulence subtracts. The gray bar shows irreducible ensemble spread. The text summary is template-generated, not LLM-generated. The what-if slider lets operators stress-test the forecast by adjusting weather assumptions and rerunning inference.

**Transition:** Slider adjusts cloud cover +20%. Solar forecast drops. Transition to comparison view.

## Scene 5: Screen 3 Walkthrough - Baseline Comparison (2:50-3:40)

**Visual:** Three overlaid time-series lines: model (blue), persistence (gray), climatology (dashed orange). At 2-4 PM, persistence over-predicts while the model captures the cloud-driven dip. Summary table below shows skill scores: "nRMSE skill vs. persistence: solar 15-20%, wind 10-15%. 90% PI coverage: 89.4%."

**Narration key points:** The model beats persistence and climatology on walk-forward validation. Skill scores are reported as ranges, not fabricated point estimates. The 90% prediction interval achieves near-nominal coverage, confirming calibration. Raw NWP-to-power sits between persistence and the model, proving that statistical correction adds value beyond physical conversion.

**Transition:** Map view fades in.

## Scene 6: Screen 4 Walkthrough - Regional Aggregation and Intra-Day Update (3:40-4:30)

**Visual:** Karnataka map with clusters color-coded by forecasted generation. Solar clusters in yellow-orange, wind clusters in blue-green. "Last updated" timestamp. High-uncertainty table on the right. A simulated ECMWF update arrives: timestamp changes, Pavagada revises from 1,720 to 1,680 MW. Badge: "Minor revision." Then a satellite trigger: cloud front detected. Confidence downgrade flashes for Pavagada 4-6 PM. Cloud cover SHAP value shifts from -80 to -220 MW.

**Narration key points:** Intra-day updates arrive with each new NWP run. Minor revisions within previous intervals get a green badge. Satellite nowcasting catches events that NWP misses. The high-uncertainty table directs operator attention to the clusters where ensemble disagreement is largest.

**Transition:** Pull back to architecture view.

## Scene 7: Architecture and Differentiators (4:30-5:00)

**Visual:** Five-layer architecture diagram. Input layer (GFS, ECMWF, INSAT, CSV) arrows to Processing layer (TimescaleDB, Airflow, MOS) arrows to Model layer (TFT, EnCQR, ACI, SHAP) arrows to Serving layer (FastAPI, BentoML) arrows to UI layer (React). Three differentiators appear: calibrated uncertainty, SHAP explanations, single multi-plant model.

**Narration key points:** The pipeline runs from NWP ingestion through statistical correction, probabilistic forecasting, API serving and dashboard visualization. Three differentiators: calibrated intervals not point forecasts, SHAP explanations not black boxes, one model for all plants not one per asset.

**Transition:** Round 2 path fades in.

## Scene 8: Round 2 Path and Close (5:00-5:20)

**Visual:** Five milestones listed: (1) Real KREDL data integration, (2) TFT retraining on actual generation records, (3) INSAT nowcasting pipeline with sub-30-minute latency, (4) 3-month parallel deployment at KREDL with operator feedback, (5) CERC compliance audit trail. Each milestone gets a brief timeline indicator. Final card: "T10 - AI for Renewable Generation Forecasting. KREDL / KSPDCL."

**Narration key points:** Round 2 replaces synthetic data with real records, retrains on 12 months of actuals, builds the satellite nowcasting pipeline, runs a parallel deployment at KREDL and adds regulatory compliance logging. The goal is an operational forecasting tool that KREDL operators trust because it tells them not just what will happen, but how confident it is and why.