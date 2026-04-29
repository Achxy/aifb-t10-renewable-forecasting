# T10 Constraints

## Hard Constraints

- Use available weather plus historical generation data as a forecasting layer only. The system predicts generation. It does not schedule, dispatch or control any plant.
- Represent uncertainty explicitly at every forecast output. Point forecasts must always appear alongside prediction intervals. Intervals must be calibrated to achieve near-nominal coverage.
- Keep outputs operationally explainable. Every forecast must be decomposable into weather driver contributions. Operators must be able to answer "why did the forecast change?" without reading model code.
- Support solar and wind across multiple geographies from a single modeling framework. No one-model-per-asset architecture. The model must generalize across Pavagada, Koppal, Chitradurga, Gadag and future sites.

## Banned Claims

- Do not invent forecast error improvements over baselines. Do not claim "our model achieves 95% accuracy" or "nRMSE of 3.2%" on synthetic data. Use ranges from literature: "ML approaches typically reduce day-ahead nRMSE by 10-20% relative to persistence."
- Do not imply production dispatch integration or live SCADA control. The system is a forecasting layer. It does not send signals to plants, control inverters or interface with energy management systems.
- Do not claim real-time SCADA connectivity. Data for this hackathon is synthetic or masked. Any demo uses simulated or historical data, not live telemetry.
- Do not claim the model replaces human operators. The tool supports operator decisions. It does not automate scheduling or reserve commitment.

## Data Constraints

- Generation data is synthetic or masked. No real SCADA telemetry is available. Reported accuracy metrics reflect synthetic conditions, not operational Karnataka data.
- NWP data sources are publicly available (GFS at 0.25 degrees, ECMWF open data at 0.4 degrees). Higher-resolution ECMWF IFS (0.1 degrees) and IMD regional model outputs may not be accessible during the hackathon.
- Satellite imagery from INSAT-3D/3DR is available via MOSDAC with 15-30 minute cadence for cloud motion vector computation. Ingestion pipeline must handle occasional gaps in satellite coverage.
- No hosted LLM on sensitive generation data. Natural language explanations use template-based generation, not LLM inference. This avoids data privacy concerns and reduces latency.
- Historical generation records may have gaps from sensor failure, SCADA outages or curtailment events. The system must handle missing data gracefully with documented imputation methods.

## Operational Constraints

- Forecasting layer only. The system outputs predictions, intervals and explanations. It does not integrate with dispatch systems, energy management systems or plant control networks.
- No SCADA control. The system reads weather and historical generation data. It never sends commands to any plant equipment.
- Explainable outputs required. SHAP values, feature importance rankings and templated natural language summaries must be available for every forecast. Black-box predictions are unacceptable for operational use at KREDL.
- Day-ahead forecasts must be ready before the exchange submission deadline (9-11 AM IST). Intra-day updates must process within 30 minutes of new NWP or satellite data arrival.
- Forecast intervals must be calibrated. A 90% prediction interval should contain the true value in approximately 90% of cases. Calibration must be verified on held-out data, not assumed.
- Uncertainty communication must be interpretable. Confidence badges (High/Medium/Low) map to interval width as a fraction of installed capacity. Operators should not need statistical training to understand risk.

## Evaluation Constraints

- No fabricated metrics. Do not report specific accuracy numbers invented for the demo. Use relative improvements ("10-20% nRMSE reduction vs. persistence") or literature ranges.
- Calibrated uncertainty is required, not optional. Report coverage (observed frequency inside the 90% PI), interval width and CRPS. Coverage near 90% is more important than narrow intervals.
- Walk-forward validation, not random splits. Time-series data must be split chronologically. Training on future data to predict the past is methodologically invalid.
- Skill scores relative to baselines. Report nRMSE skill score relative to persistence and climatology. Also report CRPS skill score for probabilistic forecasts.
- Baselines must include persistence, climatology and raw NWP-to-power. Any claim of improvement must be against these three transparent baselines.

## Architecture Constraints

- No one-model-per-asset. A single TFT backbone with plant-level embeddings must handle all solar and wind sites. Adding a new plant should require only embedding initialization and fine-tuning, not training a new model from scratch.
- Must generalize across solar and wind. Solar and wind have different power curves, weather sensitivities and diurnal patterns. The architecture must accommodate both without requiring separate codebases.
- Must support multiple geographies. Pavagada (semi-arid, flat terrain), Chitradurga (plateau, Western Ghats influence), Gadag (northern Karnataka, different wind regime) all feed into the same model. Terrain features must be explicit inputs.
- Inference latency under 10 seconds for a 24-hour forecast across all clusters. Day-ahead batch inference has no strict latency requirement, but intra-day updates and what-if recalculation must feel interactive.
- Model retraining must be automatable. Drift detection triggers retraining via Airflow DAG. No manual model rebuilding.