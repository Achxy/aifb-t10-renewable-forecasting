# GridCast Karnataka

Probabilistic solar and wind generation forecasting layer for **Theme 10 - AI for Renewable Generation Forecasting by KREDL / KSPDCL**.

GridCast forecasts hourly renewable generation at plant and cluster level, publishes 50% and 90% uncertainty intervals, explains the top weather and seasonality drivers, and compares results against persistence and climatology baselines. It is designed as a sidecar layer: existing grid systems are not modified or replaced.

## Demo

- Public static prototype: https://deploy-static-rho.vercel.app
- Local full API demo: http://127.0.0.1:8000/demo/index.html
- API docs: http://127.0.0.1:8000/docs

The deployed prototype uses deterministic local fallback data because the FastAPI service is not deployed there. The local demo uses the API and the masked/synthetic dataset in this repository.

## What It Covers

- Day-ahead and intra-day hourly forecasts.
- Plant-level forecasts for Pavagada, Koppal, Chitradurga and Gadag sample assets.
- Solar, wind and state-level cluster aggregation.
- Prediction intervals and confidence labels.
- Operational driver attribution without hosted LLM calls.
- What-if weather scenarios for cloud, GHI, wind speed and temperature.
- Baseline comparison with masked replay validation.

## Architecture

```text
weather + masked generation + asset metadata
              |
              v
physics conversion: PVWatts-style solar + wind power curve
              |
              v
global residual learner pattern using asset, geography, time and weather features
              |
              v
rolling residual calibration for 50% and 90% intervals
              |
              v
FastAPI + static operations console + submission artifacts
```

## Run Locally

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 test_system.py
python3 -m uvicorn src.api.main:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000/demo/index.html.

## API Examples

```bash
curl "http://127.0.0.1:8000/forecast/plant/pavagada_solar?horizon=24&issue_type=day_ahead"
curl "http://127.0.0.1:8000/forecast/cluster/state?horizon=24&issue_type=intraday"
curl "http://127.0.0.1:8000/explain/chitradurga_wind?hour_index=18"
curl -X POST "http://127.0.0.1:8000/forecast/whatif/pavagada_solar" \
  -H "Content-Type: application/json" \
  -d '{"cloud_cover_delta_pct":18,"ghi_delta_wm2":-90}'
```

## Submission Artifacts

- Pitch deck: `exports/gridcast-karnataka-pitch.pptx`
- Screenshots: `assets/screenshots/gridcast-dashboard.png`, `assets/screenshots/gridcast-model.png`
- Demo video: https://deploy-static-rho.vercel.app/gridcast-demo.mp4
- Source zip: `exports/gridcast-karnataka-source.zip`
- Paste-ready fields: `docs/hackathon-submission.md`
- Demo script: `docs/demo-script.md`

## Research Anchors

- NREL Wind Toolkit India data documents wind speed, direction, temperature and pressure variables at high temporal and spatial resolution: https://developer.nrel.gov/docs/wind/wind-toolkit/
- PVWatts maps irradiance and temperature to PV output with a temperature correction around reference irradiance and temperature: https://pvpmc.sandia.gov/modeling-guide/2-dc-module-iv/point-value-models/pvwatts/
- Quantile regression and pinball loss are standard tools for probabilistic energy forecasting: https://www.sciencedirect.com/science/article/pii/S0169207019301621
- Conformal time-series forecasting motivates residual calibration for prediction interval coverage: https://papers.neurips.cc/paper/2021/file/312f1ba2a72318edaaa995a67835fad5-Paper.pdf
