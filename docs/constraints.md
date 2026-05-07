# Constraints And Mitigations

## Existing Systems

GridCast is a forecasting layer. It reads approved data and publishes forecasts through APIs, files or dashboard views. It does not replace scheduling, SCADA, metering or dispatch systems.

## Sensitive Data

The demo does not call hosted LLMs. Operational explanations are deterministic templates backed by forecast features and residual terms. Real plant data can be masked, aggregated or kept inside an on-prem deployment.

## Data Quality

Missing weather values should fall back to recent valid forecasts, climatology and persistence baselines. Asset outages and curtailment should be marked so the model does not learn them as weather behavior.

## Uncertainty

Point forecasts are insufficient. The model reports 50% and 90% intervals, mean interval width and empirical coverage. Drift should trigger recalibration when coverage falls below the operating target.

## Generalisation

The model uses shared features across solar and wind assets instead of one bespoke model per plant. New plants can start with physics-based forecasts and borrow residual priors from similar assets until enough local history is available.
