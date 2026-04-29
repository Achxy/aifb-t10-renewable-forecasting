# T10 Demo Script

## Five-Minute Walkthrough

### 0:00-0:30 Problem Framing

**On screen:** Title card with theme name, sponsor logos (KREDL, KSPDCL), and a single statistic: "9,690 MW solar + wind capacity in Karnataka. Current forecasting: persistence and raw NWP. No uncertainty intervals."

**Narration:** "Karnataka has nearly 10 GW of renewable capacity. KREDL and KSPDCL submit day-ahead forecasts to power exchanges every morning and intra-day revisions every few hours. Today, those forecasts use persistence and raw NWP. Neither method tells operators how confident the forecast is. A 500 MW forecast could mean 450 to 550, or it could mean 200 to 800. That uncertainty range determines whether to commit a 250 MW gas turbine. Our system produces generation forecasts with calibrated prediction intervals and explains which weather drivers moved the forecast. Let me show you how it works."

### 0:30-1:30 Screen 1: Plant and Cluster Forecast Dashboard

**On screen:** Plant and Cluster Forecast Dashboard loads. Time-series chart shows 24-hour forecast for Pavagada Solar Park. Solid blue line for point forecast, shaded blue band for 90% prediction interval. Y-axis in MW, x-axis in hours IST.

**Action:** Point to the noon forecast: 1,720 MW, interval [1,580, 1,860] MW. Note the narrow morning band and widening afternoon band.

**Narration:** "This is the day-ahead forecast for Pavagada, 2,050 MW installed. At noon, we forecast 1,720 MW with a 90% interval of 1,580 to 1,860 MW. The interval is tight in the morning when cloud cover is predictabl e and widens after 2 PM when monsoon cloud dynamics increase uncertainty."

**Action:** Toggle selector from "Pavagada Solar" to "Chitradurga Wind." Chart redraws with wind forecast.

**Narration:** "Switching to Chitradurga Wind, the forecast at 2 PM is 340 MW but the interval spans 210 to 470 MW. That is 47% of installed capacity. The amber 'Medium' confidence badge tells the operator immediately that this forecast needs reserve backing."

**Action:** Point to the aggregation bar at the bottom.

**Narration:** "The aggregation bar sums all clusters: Karnataka total 2,480 MW at 2 PM, interval 2,100 to 2,860 MW. This is the number that goes into the exchange submission."

### 1:30-2:30 Screen 2: Weather Driver and Uncertainty Explanation Panel

**On screen:** Click on the 2 PM Chitradurga Wind bar. Screen transitions to the Weather Driver and Uncertainty Explanation Panel. SHAP waterfall chart appears.

**Action:** Walk through the SHAP waterfall. Base value at 310 MW. Green bar: wind speed +80 MW. Red bar: wind direction -30 MW. Small red bar: turbulence -15 MW. Gray bar: ensemble spread driving interval width.

**Narration:** "Why is the Chitradurga interval so wide? The SHAP waterfall shows wind speed adding 80 MW above average, but southwest wind direction subtracts 30 MW because the Western Ghats partially block that flow. Turbulence takes off another 15. The gray bar is the key: 5 of 21 NWP ensemble members predict a monsoon trough that would drop wind speeds below cut-in by late afternoon. That ensemble spread is what drives the wide interval."

**Action:** Point to the templated summary text below the chart.

**Narration:** "The text summary reads: Wind output at Chitradurga is expected to be near average tomorrow afternoon. Confidence is Medium because NWP ensemble members disagree on monsoon trough position. No LLM, just templates."

**Action:** Drag the what-if slider: cloud cover +20% between 1-3 PM. Watch the Pavagada solar forecast drop from 1,720 to 1,540 MW.

**Narration:** "The what-if slider lets operators stress-test. Increasing cloud cover by 20% in the afternoon drops Pavagada by 180 MW. This is the model running inference with adjusted inputs, not a rule of thumb."

### 2:30-3:30 Screen 3: Baseline Comparison View

**On screen:** Navigate to the Forecast versus Baseline Comparison View. Three overlaid time-series: model forecast (blue), persistence (gray), climatology (dashed orange).

**Action:** Point to the divergence at 2-4 PM where persistence over-predicts because it carries yesterday's clear-sky pattern into a cloudy afternoon.

**Narration:** "How do we know this model adds value? Here it is compared against three baselines. The gray line is persistence: tomorrow equals today. At 2 PM, persistence says 1,900 MW because yesterday was clear. Our model says 1,720 MW because it sees the cloud forecast. Climatology, in orange, says 1,600 MW because that is the seasonal average, missing the weather signal entirely."

**Action:** Point to the summary table below the chart showing skill scores.

**Narration:** "Over a 90-day walk-forward test on synthetic data, the model achieves a 15-20% nRMSE skill score improvement over persistence for solar day-ahead and 10-15% for wind. The 90% prediction interval covers 89.4% of observations, close to the nominal target. We do not claim specific absolute accuracy numbers because our data is synthetic. We claim the methodology is sound and the intervals are calibrated."

### 3:30-4:30 Screen 4: Regional Aggregation and Intra-Day Update

**On screen:** Navigate to the Regional Aggregation and Intra-Day Update Screen. Karnataka map on the left with clusters color-coded by forecasted generation. Table on the right listing high-uncertainty clusters.

**Action:** Point to the "Last updated" badge: "13:15 IST, ECMWF run 12Z." Point to Pavagada reading 1,680 MW, down from the morning's 1,720 MW. Badge: "Minor revision, within previous interval."

**Narration:** "At 1:30 PM, the ECMWF 12Z run arrives. The intra-day update revises Pavagada from 1,720 to 1,680 MW. The revision is minor, within the morning's prediction interval, so the badge reads green. No action needed."

**Action:** Point to the high-uncertainty table. Chitradurga Wind at the top: interval width 260 MW, driver "monsoon trough position disagreement." Gadag Wind: interval width 180 MW, driver "wind speed gradient at plateau edge."

**Narration:** "The table on the right flags clusters with high uncertainty. Chitradurga has a 260 MW interval width driven by monsoon trough disagreement. Gadag has a 180 MW interval from plateau-edge wind gradients. An operator scanning this table knows where to focus attention."

**Action:** Simulate a satellite-triggered update. A flash appears: "High confidence downgrade: Pavagada 4-6 PM." The SHAP panel shows cloud cover shifting from -80 MW to -220 MW.

**Narration:** "At 4 PM, INSAT cloud motion vectors detect a faster-than-predicted cloud front. The dashboard flags a high-uncertainty window for Pavagada between 4 and 6 PM. Cloud cover now removes 220 MW instead of 80. The operator increases thermal reserve recommendations for the evening peak."

### 4:30-5:00 Close: Architecture, Differentiators, Round 2 Path

**On screen:** Architecture diagram showing five layers: Input (GFS, ECMWF, INSAT, historical CSV), Processing (TimescaleDB, Airflow, MOS correction), Model (TFT + EnCQR + ACI), Serving (FastAPI, BentoML), UI (React dashboard).

**Narration:** "The architecture is straightforward: NWP and satellite data flow through a processing pipeline into a Temporal Fusion Transformer with EnCQR for calibrated prediction intervals. FastAPI serves forecasts and SHAP explanations. The React dashboard gives operators the four views you just saw."

**On screen:** Three differentiators appear: (1) Calibrated uncertainty, not point forecasts. (2) Weather driver explanations via SHAP, not black boxes. (3) Single model for solar and wind across all geographies, not one per asset.

**Narration:** "Three things set this apart. First, calibrated prediction intervals, not just point forecasts with unquantified error. Second, SHAP explanations that let operators answer 'why did the forecast change?' without reading model code. Third, one model for all plants and clusters, not a separate model per asset."

**On screen:** Round 2 milestones: (1) Real KREDL data integration, (2) TFT retraining on actual generation records, (3) INSAT nowcasting pipeline, (4) 3-month parallel run at KREDL, (5) CERC compliance audit trail.

**Narration:** "For Round 2, we replace synthetic data with real KREDL generation records, retrain on 12 months of actuals, build the INSAT nowcasting pipeline for sub-30-minute intra-day updates, run a 3-month parallel deployment at KREDL, and add the compliance audit trail that CERC forecasting mandates require. Thank you."