# AI for Renewable Generation Forecasting

**Theme 10**

## Problem and Real-World Constraints

Karnataka hosts 9,690 MW of installed solar capacity and substantial wind generation across Chitradurga, Gadag and other plateau clusters. The Pavagada Solar Park in Tumkur district alone accounts for 2,050 MW across 13,000 acres, with site irradiance of 5.5-6.0 kWh/m2 per day. KREDL and KSPDCL must submit day-ahead generation forecasts to power exchanges by 9-11 AM and issue intra-day revisions every 3-6 hours. Forecast errors force ESCOMs to either over-commit thermal reserves at high cost or face unexpected shortfalls that threaten grid stability.

Current practice relies on persistence forecasts and raw NWP-to-power conversion. Persistence fails during weather transitions: a clear-sky Monday followed by a monsoon-onset Tuesday produces errors exceeding 30% of capacity. Raw NWP captures weather direction but carries systematic biases from 10-25 km grid resolution, terrain smoothing over the Western Ghats, and hub-height interpolation errors for wind at Chitradurga and Gadag. Neither method produces prediction intervals. An operator seeing a 500 MW forecast has no way to know whether the true value will land in [450, 550] MW or [200, 800] MW. That uncertainty range determines whether to commit a 250 MW gas turbine or not.

The hackathon constrains the solution to a forecasting layer only. No dispatch integration, no SCADA control, no live plant telemetry. Data is synthetic or masked. Outputs must be explainable: every forecast must be traceable to weather drivers. Uncertainty must be explicit and calibrated. The model must handle both solar and wind across multiple geographies without training a separate model per asset.

## Visual Mockup

The current visual mockup shows the primary forecast dashboard as a static prototype. It presents the plant and cluster forecast view with a 24-hour generation chart, prediction interval band, summary metric cards, forecast issue metadata, and navigation into uncertainty, baseline comparison, and regional aggregation screens. The mock is intended to communicate the operator workflow and interface structure for the Theme 10 concept.

![Theme 10 dashboard visual mockup](../assets/screenshots/10-mock-dashboard.png)

## Architecture

**Input Layer.** NWP data from GFS (0.25 degree, 4x daily) and ECMWF IFS (0.1 degree, 2x daily) feeds into an ingestion pipeline via FTP and API endpoints. INSAT-3D/3DR satellite imagery arrives at 15-30 minute intervals for cloud motion vector nowcasting. Historical generation data loads from masked CSV files with plant ID, timestamp and MW output. All data lands in TimescaleDB with automatic hypertable partitioning by timestamp. Airflow DAGs run every 6 hours for NWP ingestion and every 15 minutes for satellite data.

**Processing Layer.** Model Output Statistics (MOS) correct systematic NWP biases per grid cell using rolling 30-day linear regressions against observed generation. Feature engineering computes derived variables: clear-sky index, dewpoint depression, wind shear, turbulence intensity, monsoon phase indicator, years-since-commissioning. Data quality checks flag missing values, out-of-range readings and curtailment events. Curtailed periods are excluded from training. Short gaps use forward-fill; longer gaps use seasonal decomposition imputation.

**Model Layer.** A Temporal Fusion Transformer (TFT) trains on pooled data from all solar plants and wind clusters. Plant-level embeddings differentiate assets without separate models. Variable selection attention identifies which weather features drive each prediction. EnCQR wraps the TFT: an ensemble of five quantile regression heads (0.05, 0.25, 0.5, 0.75, 0.95) produces initial prediction intervals, and a conformal correction on a held-out calibration set ensures nominal coverage. ACI updates calibration parameters online to handle seasonal drift. Training uses walk-forward validation on at least one full year of held-out data. MLflow tracks experiments, hyperparameters and model versions. DVC versions training datasets alongside code.

**Serving Layer.** FastAPI exposes four endpoints: a plant forecast endpoint for day-ahead predictions, a cluster forecast endpoint for aggregated renewable forecasts, an intra-day update endpoint for the latest revision, and an explanation endpoint for SHAP values and templated natural language summaries. BentoML packages the model with dependencies into a containerized service. Inference runs on CPU for day-ahead batch predictions and on GPU for real-time what-if recalculation.

**UI Layer.** React dashboard with Recharts for time-series visualization. Screen 1: plant/cluster forecast chart with shaded prediction intervals, toggle between solar and wind, aggregation bar. Screen 2: SHAP waterfall chart, confidence badge (High/Medium/Low), what-if sliders for cloud cover and wind speed, templated explanation text. Screen 3: overlay of model forecast, persistence and climatology with skill score summary table. Screen 4: Karnataka map with cluster heat-map, intra-day revision timestamp, high-uncertainty cluster table with driver attribution.

## Risks and Trade-offs

**Synthetic data limits evaluation validity.** With masked or synthetic generation data, reported accuracy metrics do not reflect real Karnataka conditions. The system can demonstrate methodological soundness but not operational accuracy. Mitigation: report metrics relative to baselines rather than as absolute numbers; emphasize calibration and explainability over raw accuracy.

**Single model across solar and wind increases complexity.** Pooling solar and wind into one TFT forces the model to learn very different power curves and weather sensitivities. A misspecified architecture could underperform separate models. Mitigation: use separate prediction heads for solar and wind within the same TFT backbone; plant-type embeddings distinguish the two regimes.

**Conformal calibration assumes approximate exchangeability.** Time-series data violates strict exchangeability, especially during seasonal transitions. ACI partially addresses this but theoretical guarantees weaken. Mitigation: evaluate coverage on sliding windows rather than the full test set; flag periods where coverage drops below 85% for the 90% PI.

**NWP latency may miss intra-day deadlines.** ECMWF updates arrive with 3-6 hour latency. If the 12Z run arrives at 13:15 IST, there is limited time to run inference and submit before the next revision window closes. Mitigation: pre-compute feature pipelines; TFT inference is fast (under 10 seconds for a 24-hour forecast across all clusters); schedule inference as soon as NWP data lands.

**SHAP computation at inference time adds latency.** Computing SHAP values for every forecast hour across all clusters could slow the API. Mitigation: use TreeSHAP approximation for tree-based components; pre-compute SHAP for TFT during batch inference; cache explanations for the day-ahead forecast and recompute only on what-if requests.

## Round 2 Path

Moving from mock to sandbox requires four milestones:

1. **Real data integration.** Connect to actual KREDL generation data via secure FTP or API. Replace masked CSVs with SCADA exports. Integrate live NWP feeds from IMD and ECMWF. Target: 6 months of continuous data ingestion.

2. **Model retraining on real data.** Train TFT-EnCQR on actual Pavagada, Chitradurga and Gadag generation records. Validate against real persistence and raw NWP baselines. Target: 12-month walk-forward evaluation with published skill scores and CRPS.

3. **Satellite nowcasting pipeline.** Build INSAT-3D/3DR ingestion and cloud motion vector computation for 0-3 hour nowcasting. This enables the intra-day update screen with real satellite triggers. Target: sub-30-minute latency from satellite capture to forecast update.

4. **Operator feedback loop.** Deploy a staging version at KREDL for parallel running alongside existing methods. Collect operator feedback on explanation usefulness, interval calibration and UI workflow. Iterate on SHAP summaries and what-if parameters. Target: 3-month parallel run with structured feedback sessions.

5. **Compliance and audit trail.** Add forecast submission logging, version tracking for model and data, and audit reports for each day-ahead and intra-day submission. Required for regulatory acceptance by CERC/SERC forecasting compliance mandates.
