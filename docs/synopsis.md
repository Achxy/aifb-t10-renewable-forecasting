# Synopsis

GridCast Karnataka is a probabilistic renewable generation forecasting layer for KREDL / KSPDCL. It forecasts hourly solar and wind generation at plant and cluster level, supports day-ahead and intra-day updates, and communicates uncertainty through prediction intervals and confidence labels.

The model starts with physics-informed weather-to-power conversion: PVWatts-style irradiance and temperature terms for solar, and wind power-curve behavior for wind clusters. A global residual-learning pattern then adjusts for asset, geography, hour, season and recent performance bias. Rolling residual calibration produces 50% and 90% intervals.

The demo includes a FastAPI backend, a static operations console, screenshots, an editable PPTX deck and a source-code zip. It uses masked/synthetic data and does not send sensitive data to hosted LLMs.

Run:

```bash
pip install -r requirements.txt
python3 test_system.py
python3 -m uvicorn src.api.main:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000/demo/index.html.
