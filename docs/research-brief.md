# Research Brief

GridCast uses a conservative forecasting design that is practical for a government sandbox and defensible for renewable operations.

## Weather-to-power conversion

Solar output is first constrained by a PVWatts-style conversion from irradiance and temperature to PV power. The PVWatts formulation uses reference irradiance and reference temperature with a temperature coefficient for maximum power. This keeps the model physically plausible before the residual learner corrects local plant bias.

Reference: https://pvpmc.sandia.gov/modeling-guide/2-dc-module-iv/point-value-models/pvwatts/

Wind output is constrained by turbine power-curve behavior: below cut-in speed, output is zero; between cut-in and rated speed, power rises non-linearly; above rated speed, output is capped until cut-out. NREL Wind Toolkit India data provides wind speed, direction, temperature and pressure fields that support this type of modelling.

Reference: https://developer.nrel.gov/docs/wind/wind-toolkit/

## Probabilistic forecasting

The system reports prediction intervals instead of only point forecasts. Quantile regression and pinball loss are common non-parametric approaches for probabilistic energy forecasting and are suitable for producing lower and upper quantiles by forecast horizon.

Reference: https://www.sciencedirect.com/science/article/pii/S0169207019301621

## Residual calibration

The sandbox uses rolling residual calibration to keep interval coverage visible. This follows the operational idea behind conformal-style time-series forecasting: monitor past forecast errors and use them to construct prediction intervals with empirical coverage checks.

Reference: https://papers.neurips.cc/paper/2021/file/312f1ba2a72318edaaa995a67835fad5-Paper.pdf

## Why this approach fits the objective

- Works as a sidecar layer using available weather and generation history.
- Generalises across assets through metadata, time features, geography and weather variables.
- Allows masked or synthetic training data in the sandbox.
- Produces plant-level and cluster-level outputs from the same forecast objects.
- Communicates uncertainty and drivers in operational terms.
