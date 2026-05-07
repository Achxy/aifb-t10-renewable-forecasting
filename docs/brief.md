# GridCast Karnataka Brief

GridCast Karnataka is a sidecar forecasting layer for Theme 10. It predicts hourly solar and wind generation at plant and cluster level, supports day-ahead and intra-day issue modes, and reports uncertainty as 50% and 90% intervals.

## Core Idea

The system combines weather-to-power physics with a global residual-learning pattern. Solar forecasts use irradiance and temperature conversion. Wind forecasts use wind speed, direction and power-curve behavior. Asset metadata, geography, season, hour and recent residual bias let one model family generalise across plants and clusters.

## Operator Outputs

- Median generation forecast in MW.
- 50% and 90% prediction intervals.
- Energy, peak output, capacity factor and interval-width summaries.
- Driver attribution for cloud cover, GHI, temperature, wind speed, wind direction and recent residual bias.
- What-if weather scenarios for intra-day schedule updates.
- Aggregation across solar, wind and all-state clusters.

## Constraint Fit

- Existing systems are not changed.
- The sandbox runs with masked or synthetic data.
- No hosted LLM is used on sensitive data.
- Explanations are generated from model drivers, not free-form model text.
- The FastAPI layer can be deployed on-prem or run as a read-only companion service.
