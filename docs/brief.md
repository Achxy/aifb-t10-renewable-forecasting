# T10 Brief

## Problem

Karnataka has 9,690 MW of installed solar capacity and significant wind installations across Chitradurga and Gadag clu sters. The Pavagada Solar Park alone contributes 2,050 MW. KREDL and KSPDCL must submit day-ahead generation forecasts to power exchanges by fixed deadlines (typically 9-11 AM) and issue intra-day revisions every 3-6 hours. When forecasts miss, ESCOMs either over-commit thermal reserves or face unexpected shortfalls. Both outcomes cost money and grid stability.

Current forecasting at KREDL relies on persistence (tomorrow equals today) and raw NWP-to-power conversion. Persistence fails during weather transitions: a clear Monday followed by a cloudy Tuesday produces large errors. Raw NWP captures weather direction but carries systematic biases from coarse 10-25 km grid resolution, terrain smoothing over the Western Ghats, and hub-height interpolation errors for wind. Neither method produces prediction intervals, so operators cannot distinguish a confident 500 MW forecast from an uncertain one.

What operators need is a forecasting layer that outputs day-ahead and intra-day generation estimates with explicit prediction intervals, explains which weather drivers caused a forecast change, and supports both solar and wind assets across multiple geographies from a single modeling framework. The system must remain a forecasting tool: it does not dispatch generation or control SCADA systems.

## Constraints

- Use available weather plus historical generation data as a forecasting layer only. No dispatch, no SCADA control, no scheduling integration.
- Represent uncertainty explicitly with calibrated prediction intervals. Keep outputs operationally explainable.
- Support solar and wind across multiple geographies without training a separate model per asset.
- Do not invent forecast error improvements over baselines. Report relative improvements or literature ranges.
- Do not imply production dispatch integration or live SCADA control.
- Data for the hackathon is synthetic or masked. No real SCADA telemetry. No hosted LLM on sensitive generation data.
- Natural language summaries must use template-based generation, not LLM inference.
- Forecasting outputs must be traceable to weather inputs and model decisions.

## Technical Approach

The system ingests NWP data from GFS and ECMWF at 10-25 km grid resolution, downscales it to plant and cluster locations using Model Output Statistics, and feeds the corrected weather features into a probabilistic machine learning model. For solar, the input feature set includes GHI, DNI, cloud cover, temperature, humidity, dewpoint depression and derived clear-sky index. For wind, inputs include wind speed at hub height, wind direction, air density, turbulence intensity and terrain features (elevation, roughness length, slope, aspect). Temporal features (hour-of-day, day-of-year, monsoon indicator) anchor the model to diurnal and seasonal patterns.

The core model uses a Temporal Fusion Transformer (TFT) trained on pooled data from all solar plants and wind clusters, with plant-level embeddings to differentiate assets without requiring separate models. TFT provides built-in variable selection attention, which identifies which weather features drive each prediction. For uncertainty quantification, Ensemble Conformalized Quantile Regression (EnCQR) wraps the TFT: an ensemble of quantile regression heads produces initial prediction intervals, and a conformal correction step on a held-out calibration set ensures those intervals achieve their nominal coverage (e.g., 90% PI contains the true value 90% of the time). Adaptive Conformal Inference (ACI) updates the calibration online to handle seasonal distribution drift.

Explainability uses SHAP values computed at inference time. For each forecast hour, SHAP decomposes the prediction into feature contributions: cloud cover reduced output by 120 MW, clear-sky irradiance added 200 MW, temperature penalty removed 15 MW. A what-if interface lets operators adjust weather assumptions (increase cloud cover by 20% between 1-3 PM) and see the forecast update through the trained model. Global feature importance rankings confirm that cloud cover and GHI dominate solar forecasts while wind speed and direction dominate wind forecasts, consistent with physical expectations.

The architecture has five layers. Input: NWP APIs (GFS, ECMWF), satellite imagery (INSAT-3D/3DR cloud motion vectors), and historical generation CSVs feed into an ingestion pipeline. Processing: TimescaleDB stores time-series data with automatic partitioning; Apache Airflow orchestrates periodic NWP downloads and data quality checks. Model: TFT with EnCQR trains on pooled multi-plant data; MLflow tracks experiments and model versions. Serving: FastAPI exposes REST endpoints for plant forecasts, cluster aggregation, intra-day updates and SHAP explanations. UI: React dashboard with time-series charts, SHAP waterfall plots, what-if sliders and Karnataka map view.

## Baselines and Evaluation

Three baselines anchor all claims:

1. **Persistence**: Tomorrow's generation equals today's observed generation at each hour. Strong for 1-3 hour horizons, weak for day-ahead.
2. **Climatology**: Forecast equals the historical average for this hour-of-day and day-of-year. Captures seasonality but misses weather events.
3. **Raw NWP-to-Power**: Convert NWP irradiance or wind speed to power using a standard physical model or manufacturer power curve. Shows the value added by statistical correction.

Evaluation uses time-ordered train/test splits with at least one full year held out. Walk-forward validation trains on an expanding window and tests on the next month, which mirrors operational deployment. Deterministic metrics: RMSE, MAE, nRMSE (normalized by installed capacity), skill score relative to persistence. Probabilistic metrics: CRPS, coverage (percentage of observations inside the 90% PI), interval width, pinball loss at multiple quantile levels.

No fabricated numbers. Reported improvements use ranges from literature and similar deployments: typical ML approaches reduce day-ahead nRMSE by 10-20% relative to persistence. Calibrated prediction intervals should achieve near-nominal coverage (88-92% for a 90% PI). On synthetic data, the goal is demonstrating the methodology works across the full pipeline, not hitting a specific accuracy target.

## Key Risks

**Monsoon variability (June-September)**. Cloud cover fluctuates rapidly during the southwest monsoon. Models trained primarily on dry-season data produce intervals that are too narrow. Mitigation: include monsoon indicator features, ensure training data spans a full annual cycle, widen prediction intervals during monsoon months via conformal recalibration.

**Cold start for new plants**. A newly commissioned plant has no generation history for the model to learn from. Mitigation: use physics-based estimation (satellite irradiance plus standard power curve) as the initial predictor, apply transfer learning from plants with similar characteristics, and switch to data-driven forecasting once 30-60 days of generation data accumulate.

**Model drift over time**. Seasonal distribution shift, inverter firmware updates, vegetation growth near sensors and panel degradation (0.5-0.8% per year) degrade model accuracy. Mitigation: automated concept drift detection using PSI and KS-test on prediction residuals, quarterly scheduled retraining, and years-since-commissioning as an input feature.

**Data gaps from sensor failure**. Pyranometer outages remove ground-truth irradiance. SCADA communication failures create missing generation values. Mitigation: satellite-based clear-sky reconstruction as backup input, flagging unreliable features at inference time, forward-fill for short gaps and seasonal decomposition for longer gaps.

**Curtailment contamination**. Grid congestion forces generation below meteorological potential. If curtailed periods are included in training, the model learns constrained output rather than weather-driven output. Mitigation: filter known curtailment events from training data, flag periods when forecast exceeds transmission capacity in the UI.

**Dust storms and aerosol events**. Standard NWP aerosol fields do not capture local dust storms that reduce irradiance and coat panels. Mitigation: include satellite aerosol optical depth (AOD) as an input feature, post-event data quality checks.

## Edge Cases

1. **Monsoon onset timing uncertainty**: The monsoon arrival date varies by 2-3 weeks year to year. Forecasts during the onset window should show wide prediction intervals and low confidence ratings. SHAP should attribute the low confidence to cloud cover uncertainty. Mitigation: ACI recalibration during monsoon transition; explicit monsoon-phase feature.

2. **Fog and low clouds in winter mornings**: Common in interior Karnataka during December-January. Reduces clear-sky index sharply for the first 2-3 hours after sunrise. Persistence from a clear day will over-predict. Mitigation: dewpoint depression and visibility features in the model; separate fog-aware quantile heads.

3. **Ramp events during cloud transitions**: Solar output can drop 60-80% in minutes during passing cumulus fields. Day-ahead forecasts smooth over these events. Intra-day updates using satellite cloud motion vectors (nowcasting up to 3 hours) should capture ramps. Mitigation: satellite-based nowcasting layer for intra-day; flag hours with high cloud variability index.

4. **Wind cut-out during storms**: Wind turbines shut down above 25 m/s for safety. A storm forecast that does not model cut-out will over-predict wind generation. Mitigation: empirical power curve with explicit cut-in and cut-out thresholds; include NWP wind gust as feature.

5. **Plant maintenance outages**: Scheduled maintenance produces near-zero generation that is weather-independent. If the model predicts high output during a maintenance window, operators see a false error. Mitigation: maintenance calendar ingestion; override forecast to zero with 100% confidence during scheduled outages.

6. **Geographic generalization across terrain**: Chitradurga wind clusters sit on the Deccan Plateau with different wind profiles than Gadag. A single model must handle both without per-site retraining. Mitigation: terrain features (elevation, roughness length, slope, aspect) as inputs; cluster-level embeddings that capture geographic similarity.

7. **Partial curtailment signals**: Sometimes only a portion of a plant is curtailed, producing generation patterns that look like partial cloud cover. Mitigation: if curtailment metadata is available, weight training samples accordingly; flag hours where actual generation is statistically inconsistent with weather inputs.

8. **NWP model updates**: When ECMWF or GFS upgrades their model version, systematic biases can shift, breaking statistical downscaling relationships. Mitigation: monitor NWP bias weekly using recent observations; trigger retraining when bias exceeds a threshold; maintain version-tagged NWP inputs in TimescaleDB.