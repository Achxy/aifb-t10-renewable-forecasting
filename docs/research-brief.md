# T10 Research Brief

## Executive Summary

This research brief supports the AI for Renewable Generation Forecasting theme sponsored by KREDL / KSPDCL. Karnataka is one of India's highest solar-producing states with 9,690 MW of installed solar capacity as of March 2025, led by the 2,050 MW Pavagada Solar Park in Tumkur district. Wind capacity is also significant across clusters in Chitradurga and Gadag. The forecasting problem demands accurate, uncertainty-aware day-ahead and intra-day predictions at both plant and cluster level without requiring separate models for each asset. Key constraints include integration as a forecasting layer only, operationally explainable outputs, explicit uncertainty representation, and no hosted LLM usage on sensitive data.

A technically sound approach combines numerical weather prediction (NWP) inputs with probabilistic machine learning models, uses conformal prediction or ensemble quantile regression for uncertainty quantification, and exposes results through a time-series-native architecture. The broader goal is not to outrun baseline models by fabricated margins but to demonstrate measurable improvement over persistence and raw NWP output while communicating forecast drivers clearly to operators.

---

## Solar Forecasting: Techniques and Trade-offs

### Physical and NWP-Based Methods

- **NWP Downscaling**: Global and regional NWP models (GFS, ECMWF IFS, WRF, UKMO Unified Model, IMD regional model) provide forecasts of irradiance, cloud cover, temperature, and humidity at grid resolutions of 10-25 km. These must be downscaled to plant level using statistical or dynamical methods. Dynamical downscaling via WRF or HARMONIE can reach 1-3 km resolution but is computationally expensive and typically run only a few times per day.

- **Satellite-Based Cloud Motion Vectors**: Geostationary satellites (INSAT-3D, INSAT-3DR, Himawari-8) provide visible and infrared imagery at 15-30 minute intervals. Cloud motion vector algorithms track cloud advection to forecast short-term irradiance changes (nowcasting up to 3-6 hours). This is critical for intra-day updates but requires low-latency image ingestion pipelines.

- **Sky Imagers**: Ground-based all-sky cameras at plant sites provide very-short-term forecasts (5-30 minutes) by tracking local cloud formation. Useful for intra-day updates but capital-intensive to deploy at scale across many plants.

- **Physical Models**: The WRF-Solar module explicitly models aerosols, cloud microphysics, and surface irradiance. HARMONIE and ALADIN are used in Europe for similar purposes. These models capture physical causality but suffer from systematic biases and coarse spatial resolution relative to plant footprints.

### Statistical and Machine Learning Approaches

- **Persistence and Climatology**: Persistence (tomorrow = today) is a deceptively strong baseline for very-short-term horizons. Climatology (seasonal average for this hour) provides a lower bound of expected skill. Any proposed model must beat these transparently.

- **ARIMA / SARIMA**: Classical time-series models capture diurnal and seasonal autocorrelation. They are interpretable and fast but struggle with nonlinear cloud-radiation relationships and exogenous weather covariates.

- **XGBoost / LightGBM**: Gradient-boosted trees with lagged irradiance, NWP features, and derived temporal indicators (hour-of-day, month, clear-sky index) often achieve strong deterministic accuracy. They handle nonlinear power curves naturally and train quickly. Key limitations: do not natively produce probabilistic outputs and require explicit quantile regression wrappers for uncertainty.

- **LSTM / GRU**: Recurrent neural networks encode temporal dependencies in long sequences and can accept multivariate inputs (historical generation, NWP time series, satellite features). They excel at capturing ramp events when trained on sufficient data but require careful regularization to avoid overfitting.

- **Transformer-Based Models**: Temporal Fusion Transformers (TFT), N-BEATS, and N-HiTS have shown strong results on energy time-series forecasting by learning variable-specific attention weights. TFT in particular offers built-in interpretability through variable selection networks. These models are compute-intensive but can generalize across multiple plants if trained on pooled data with plant-level embeddings.

### Probabilistic Solar Forecasting

- **Quantile Regression**: Fits quantiles of the conditional distribution directly rather than the mean. Can be applied on top of gradient-boosted trees (LightGBM with quantile loss) or neural networks.
- **NGBoost**: Natural Gradient Boosting produces probabilistic predictions by modeling the full conditional distribution with parameterized distributions (e.g., Normal, Log-Normal). Captures heteroscedasticity better than point estimators.
- **Conformal Prediction**: Distribution-free method that wraps any point predictor to produce prediction intervals with explicit coverage guarantees. Highly suitable for operational settings where guaranteed 90% interval coverage is required.

---

## Wind Forecasting: Techniques and Trade-offs

### Physical Approaches

- **NWP Ensembles**: Single NWP runs contain irreducible uncertainty. Ensemble forecasts (ECMWF EPS, GEFS, IMD ensemble) provide a spread of possible atmospheric futures. Downscaling ensembles to hub height via WRF or linear wind profile models provides the input for probabilistic power forecasting. The spread of the ensemble is itself an uncertainty indicator.

- **Statistical Downscaling**: Relationships between coarse-grid NWP wind speeds and local observations are learned via MOS (Model Output Statistics), analog methods, or machine learning. This corrects systematic NWP biases such as terrain smoothing and hub-height interpolation errors.

- **Power Curve Modeling**: Manufacturer power curves convert wind speed to power. Empirical power curves derived from SCADA data are more accurate because they capture real turbine behavior including cut-in/cut-out dynamics, yaw misalignment, and air density effects.

- **Wake Effects**: Upstream turbines reduce wind speed for downstream turbines. Wake models (Jensen, Larsen, CFD-based) are essential for wind farm-level forecasts. Graph Neural Networks have been applied to model wake propagation as spatial relationships between turbines.

### Statistical and Machine Learning Approaches

- **Physical-Statistical Hybrids**: Physical models provide NWP-downscaled wind speed; statistical models (Random Forest, SVM, ANN) map these to power. This separation allows the physical component to be updated when turbine layouts change without retraining the full model.

- **Graph Neural Networks (GNNs)**: Wind turbines naturally form a graph with edges representing spatial proximity and wake interactions. GNNs (Graph Convolutional Networks, Graph Attention Networks) learn spatial correlations across clusters without hand-crafted wake modeling. Early results from Google DeepMind and others show improved intra-day forecasts by incorporating spatial structure.

- **Temporal Models**: LSTM and Transformer architectures applied to wind time series with NWP covariates perform similarly to solar counterparts. Wind has stronger autocorrelation at multi-hour lags than solar, so autoregressive components add more value.

### Terrain and Cluster-Level Considerations

- Wind in Karnataka's Chitradurga and Gadag clusters is modulated by the Western Ghats, Deccan Plateau topography, and monsoonal flow. Models must accept terrain-differentiating features (elevation, roughness length, slope, aspect) to generalize across clusters.

---

## Uncertainty Quantification Methods

### Why Uncertainty Matters

Point forecasts alone are insufficient for grid operators making unit-commitment and reserve-scheduling decisions. A forecast of 500 MW with a prediction interval of [400, 600] MW triggers very different operational actions than 500 MW with [100, 900] MW. The brief explicitly requires explicit uncertainty representation.

### Prediction Intervals and Confidence Intervals

- **Confidence intervals** quantify uncertainty in the model's estimated mean.
- **Prediction intervals** quantify uncertainty in the actual observation. These are operationally relevant. A 90% prediction interval should contain the true value in 90% of cases.

### Ensemble Methods

- **NWP Ensemble Spread**: The standard deviation across ensemble members approximates meteorological uncertainty. Converted to power space via power curves, this yields a probabilistic forecast.
- **Bootstrap Aggregating**: Training multiple models on resampled data and combining their outputs provides variance estimates.

### Monte Carlo Dropout

Applied to deep neural networks, dropout at inference time samples multiple stochastic forward passes. The spread of these passes approximates epistemic uncertainty. Practical limitation: requires careful calibration and can underestimate uncertainty out-of-distribution.

### Conformal Prediction

Conformal prediction is the most operationally credible method for this setting because it provides finite-sample, distribution-free coverage guarantees. Key variants:

- **Split Conformal Prediction**: Split calibration data to learn conformity scores; fast and theoretically sound but requires exchangeability.
- **Adaptive Conformal Inference (ACI)**: Updates conformal quantiles online to handle distribution drift. Relevant because solar and wind distributions shift seasonally.
- **Ensemble Conformalized Quantile Regression (EnCQR)**: Combines ensemble quantile regression with conformal correction, yielding sharp and valid prediction intervals for nonstationary time series. Strong candidate for this problem.

### Skill Scores

- **CRPS (Continuous Ranked Probability Score)**: Evaluates full predictive distributions. Proper scoring rule that rewards sharpness and calibration simultaneously. Lower is better.
- **Brier Score**: For probabilistic exceedance events (e.g., probability generation > 80% capacity).
- **Reliability Diagrams**: Plot forecast probability versus observed frequency to diagnose calibration. A reliable 80% interval should contain the truth 80% of the time.
- **Pinball Loss**: Directly evaluates quantile forecasts at multiple probability levels.

---

## Karnataka Energy Context

### Institutional Actors

- **KREDL (Karnataka Renewable Energy Development Ltd)**: Promotes and facilitates renewable energy development in the state. Established joint ventures like KSPDCL.
- **KSPDCL (Karnataka Solar Power Development Corp Ltd)**: Joint venture between KREDL and SECI. Responsible for developing solar parks including Pavagada.
- **ESCOMs (Electricity Supply Companies)**: Purchase power from renewable generators and are the downstream consumers of forecasts for scheduling.

### Major Solar Assets

- **Pavagada Solar Park**: 2,050 MW in Tumkur district across 13,000 acres. Commissioned in phases between 2017-2019. Site solar resource: 5.5-6.0 kWh/m2 per day. Semi-arid region with minimal rainfall. Owned by KSPDCL.
- **Koppal Solar Park**: Another significant solar park in central Karnataka.
- **Overall State Capacity**: Karnataka's installed solar capacity reached approximately 9,690 MW by March 2025, up from 7,355 MW in March 2021.

### Wind Assets

- Karnataka has significant wind installations concentrated in Chitradurga, Gadag, and other plateau regions.
- Combined solar and wind make Karnataka one of India's leading renewable states.

### Grid Operator Challenges

- **Intermittency**: High renewable penetration increases net load variability.
- **Curtailment**: Occurs when generation exceeds transmission capacity or demand, especially during high-solar midday hours in monsoon months when hydro is also peaking.
- **Day-Ahead Markets**: Forecasts must be submitted to power exchanges by fixed deadlines (typically 9-11 AM for next-day delivery).
- **Intra-Day Revisions**: Weather updates allow forecast refinement; operators need updated views every 3-6 hours.

### Solar Resource Characteristics

- High direct normal irradiance (DNI) and global horizontal irradiance (GHI) in central and northern Karnataka.
- Monsoon months (June-September) bring increased cloud cover, humidity, and dust, reducing capacity factors temporarily.
- Typical solar capacity factors in Karnataka range from 18-24% on an annual basis, with peak summer months reaching 25-30%.

---

## Explainability and Operational Communication

### SHAP for Weather Driver Attribution

SHAP (SHapley Additive exPlanations) values attribute each prediction to input features. For a solar forecast, SHAP values can show that:

- Cloud cover (negative contribution) is reducing expected output by 120 MW
- Clear-sky irradiance (positive contribution) is raising output by 200 MW
- Temperature (negative) is reducing efficiency by 15 MW

This allows operators to answer "why is the forecast changing?" without understanding model internals.

### Feature Importance Summaries

Global feature importance (permutation importance or model-specific importance from tree-based models) shows which weather variables dominate predictions across the fleet. For Karnataka solar, the ranking is typically: cloud cover > GHI > temperature > humidity > wind speed.

### What-If Scenarios

Operators should be able to adjust weather assumptions and see forecast impacts:
- "What if cloud cover increases by 20% between 1-3 PM?"
- "What if wind speed is 2 m/s lower than predicted?"

This supports operational planning under uncertainty without requiring detailed meteorological expertise.

### Natural Language Summaries (Non-LLM)

Templated natural language generation can produce explanations such as: "Solar output is expected to fall 15% below average tomorrow due to increased afternoon cloud cover. Confidence is low because of uncertain monsoon onset timing." This avoids hosted LLMs while remaining readable.

---

## Architecture and Data Patterns

### Time-Series Databases

- **InfluxDB**: Column-oriented, high-ingest-rate TSDB. Good for SCADA-like metric ingestion and NWP time-series storage. SQL-like query language (InfluxQL / Flux).
- **TimescaleDB**: PostgreSQL extension providing automatic partitioning and hypertables. Stronger SQL compliance, easier GIS integration for spatial queries. Good choice if relational integrity is important.

### Data Ingestion Layer

- **Weather APIs**: IMD, ECMWF, GFS, satellite providers (INSAT data from MOSDAC).
- **Historical Generation**: Provided by plant operators via CSV / FTP / API. Masked or synthetic for this hackathon.
- **Streaming vs Batch**: NWP updates arrive a few times per day (batch); SCADA data arrives every 15 minutes (streaming). Apache Kafka or MQTT brokers can handle streaming ingestion.

### Model Training and Versioning

- **MLflow**: Experiment tracking, model versioning, artifact storage. Supports deployment to multiple serving targets.
- **DVC (Data Version Control)**: Versions training datasets alongside code.

### Model Serving

- **FastAPI**: Lightweight async Python web framework. Ideal for REST API serving of forecast models with endpoints:
  - `POST /forecast/plant/{plant_id}` - Day-ahead forecast
  - `POST /forecast/cluster/{cluster_id}` - Cluster aggregation
  - `GET /forecast/intraday-update` - Latest intra-day revision
  - `GET /explain/{forecast_id}` - SHAP explanation

- **BentoML**: Framework for packaging models with dependencies into containerized services. Supports adaptive batching for throughput.

### Workflow Orchestration

- **Apache Airflow** or **Prefect**: Schedule periodic tasks including NWP download, model retraining, inference batch jobs, and QA checks.

### Output and Visualization Layer

- Forecast REST API consumed by a dashboard frontend.
- Time-series charts showing point forecast + prediction interval shading.
- Comparison overlays: forecast vs actual vs baseline.

---

## Baselines and Evaluation Framework

### Required Baselines

1. **Persistence**: Tomorrow's forecast equals today's actual. Strong for 1-3 hour horizons; weak for day-ahead.
2. **Climatology**: Forecast equals the historical average for this hour-of-day and day-of-year. Captures seasonality but misses weather-driven variations.
3. **Raw NWP-to-Power**: Directly convert NWP irradiance/wind to power using a simple physical model or empirical power curve. Shows the value of statistical correction.

### Evaluation Protocol

- **Train/Test Split**: Time-ordered split with at least one full year held out. Do not shuffle. Seasonal patterns must be preserved.
- **Walk-Forward Validation**: More robust for operational settings. Train on expanding window, test on next month.
- **Metrics**:
  - Deterministic: RMSE, MAE, nRMSE (normalized by installed capacity), skill score relative to persistence.
  - Probabilistic: CRPS, Coverage (percentage of observations inside 90% PI), Interval Width, Pinball Loss.
- **No Fabricated Numbers**: Report metrics as ranges or relative improvement (e.g., "model reduces day-ahead nRMSE by 10-20% relative to persistence in similar deployments") rather than invented point estimates for Karnataka specifically.

### What Success Looks Like Without Real Data

With synthetic or masked data, success means demonstrating the methodological capability to beat persistence and raw NWP on held-out test sets, with calibrated prediction intervals and clear driver explanations. The sandbox implementation should show the plumbing works end-to-end.

---

## Edge Cases and Failure Modes

### Monsoon Season

- Cloud cover variability peaks. Solar output switches between clear-sky and heavily overcast conditions rapidly. Models trained primarily on dry-season data will underperform if not balanced.
- Mitigation: Explicit monsoon indicator features; ensure training data spans full seasonal cycle; wider prediction intervals during monsoon months.

### Dust Storms

- Reduce irradiance and coat panels. Not well captured by standard NWP aerosol fields.
- Mitigation: Satellite aerosol optical depth (AOD) data as feature; post-event data cleaning.

### Fog and Low Clouds

- Common in early mornings during winter months. Reduces clear-sky index sharply for first few hours after sunrise.
- Mitigation: Include dewpoint depression and visibility features.

### Data Gaps from Sensor Failure

- Pyranometer failure removes ground-truth irradiance. SCADA communication outages create missing generation values.
- Mitigation: Satellite-based clear-sky reconstruction as backup; flag unreliable features at inference time; robust imputation methods (forward-fill within short gaps, seasonal decomposition for longer gaps).

### Plant Maintenance Schedules

- Scheduled outages produce near-zero generation that is weather-independent.
- Mitigation: Maintenance calendar ingestion; during scheduled outage windows, override forecast to zero with 100% confidence.

### Asset Degradation Curves

- Panel efficiency degrades approximately 0.5-0.8% per year.
- Mitigation: Include years-since-commissioning as feature; online correction factors updated quarterly.

### Curtailment Events

- Grid congestion or negative pricing forces generation reduction.
- Mitigation: If curtailment data is available, filter those periods from training so the model learns meteorological potential, not constrained output. Communicate to operators if forecast exceeds transmission capacity.

### Cold Start for New Plants

- No historical generation data available.
- Mitigation: Physics-based model (satellite + NWP + standard power curve) as initial predictor; transfer learning from similar plants; update with incoming data via online learning.

### Model Drift

- Seasonal distribution shift, new inverter firmware, or vegetation growth near sensors can degrade model performance over time.
- Mitigation: Automated concept drift detection (PSI, KS-test on prediction residuals); scheduled retraining triggers.

---

## Key Citations and Sources

- Angelopoulos, A.N. and Bates, S. (2021). "A Gentle Introduction to Conformal Prediction and Distribution-Free Uncertainty Quantification." arXiv:2107.07511. Foundation for operationally valid uncertainty intervals.
- Barber, R.F. et al. (2022). "Conformal prediction beyond exchangeability." arXiv:2202.13415. Handles time-series drift violating exchangeability.
- Jensen, V.; Bianchi, F.M.; Anfinsen, S.N. (2022). "Ensemble Conformalized Quantile Regression for Probabilistic Time Series Forecasting." IEEE TNNLS. Proposes EnCQR, combining ensemble quantile regression with conformal correction.
- World Bank Open Knowledge Repository reports on solar and wind resource assessment in South Asia.
- Wikipedia / NREL data on Pavagada Solar Park, Karnataka solar capacity, solar and wind power in India.
- NWP model documentation: ECMWF IFS, WRF-Solar, GFS, HARMONIE, UKMO Unified Model.

---

## Implications for Mock UI Design

1. **Plant and Cluster Forecast Dashboard**
   - Primary view: time-series line chart with 24-hour point forecast and shaded 90% prediction interval.
   - Toggle between solar plants and wind clusters.
   - Aggregation bar: sum to regional level with uncertainty propagation.

2. **Weather Driver and Uncertainty Explanation Panel**
   - SHAP waterfall chart for a selected forecast hour showing positive and negative driver contributions.
   - Confidence indicator: categorical (High / Medium / Low) derived from prediction interval width relative to installed capacity.
   - What-if slider: adjust cloud cover or wind speed and see forecast update in real time.

3. **Forecast versus Baseline Comparison View**
   - Overlay three series: model forecast, persistence forecast, climatology forecast.
   - Summary statistics: nRMSE and skill score on recent test period. No invented absolute numbers.

4. **Regional Aggregation and Intra-Day Update Screen**
   - Map-based view of Karnataka with solar and wind clusters color-coded by forecasted generation.
   - "Last updated" timestamp showing when NWP or satellite data triggered an intra-day revision.
   - Table showing which clusters have high uncertainty (wide prediction intervals) and why.
