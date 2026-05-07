# Paste-Ready Hackathon Submission

## Title

GridCast Karnataka: Probabilistic Solar and Wind Forecasting Layer

## Description

GridCast Karnataka is an AI forecasting and decision-support layer for KREDL / KSPDCL renewable operations. It predicts hourly solar and wind generation at plant and cluster level, supports day-ahead and intra-day updates, and exposes uncertainty ranges so operators can plan reserves and schedules under renewable variability.

The solution is designed around the hackathon constraints:

- Existing systems are not modified. GridCast runs beside them through APIs or file exchange.
- Real SCADA data is not required for the sandbox. The demo works with masked or synthetic historical generation and weather data.
- Hosted LLM calls are not used on operational data. Explanations are generated from model features, physics terms and residual drivers.
- A single model family generalises across solar, wind and geography through asset metadata, time features, weather variables and physics-informed transformations.

Core capabilities:

- Plant forecasts for Pavagada Solar Park, Koppal Solar Park, Chitradurga Wind Cluster and Gadag Wind Cluster.
- Solar, wind and state-level aggregation for regional planning.
- 50% and 90% prediction intervals with confidence labels.
- Driver attribution for cloud cover, GHI, temperature, wind speed, wind direction, seasonality and recent residual bias.
- Weather what-if controls for intra-day schedule revision.
- Baseline validation against persistence and climatology, with interval coverage monitoring.

Model approach:

1. Convert weather to power using PVWatts-style solar physics and wind turbine power-curve logic.
2. Use a global residual-learning pattern with asset type, location, season, hour and weather features.
3. Calibrate uncertainty with rolling residual quantiles to produce operational prediction intervals.
4. Generate rule-based operational explanations from the same drivers used by the forecast.

The local API exposes `/forecast/plant/{asset_id}`, `/forecast/cluster/{cluster_key}`, `/forecast/portfolio`, `/explain/{asset_id}`, `/forecast/whatif/{asset_id}` and `/validation/walkforward`.

## Parent Submission

Select the required parent submission in the portal.

## Theme

Theme 10 - AI for Renewable Generation Forecasting by KREDL / KSPDCL

## Snapshots

- `assets/screenshots/gridcast-dashboard.png`
- `assets/screenshots/gridcast-model.png`

## Video URL

https://deploy-static-rho.vercel.app/gridcast-demo.mp4

## Presentation

`exports/gridcast-karnataka-pitch.pptx`

## Demo Link

https://deploy-static-rho.vercel.app

For full API-backed testing, run locally and open http://127.0.0.1:8000/demo/index.html.

## Repository URL

https://github.com/Achxy/aifb-t10-renewable-forecasting

## Source Code

`exports/gridcast-karnataka-source.zip`

## Instructions to Run

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 test_system.py
python3 -m uvicorn src.api.main:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000/demo/index.html.

Useful API checks:

```bash
curl "http://127.0.0.1:8000/health"
curl "http://127.0.0.1:8000/forecast/cluster/state?horizon=24"
curl "http://127.0.0.1:8000/validation/walkforward"
```

## Custom Attachment

Optional: upload `docs/research-brief.md` or `docs/hackathon-submission.md` as a technical note.
