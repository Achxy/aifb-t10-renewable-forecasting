# Karnataka Renewable Energy Forecasting System

**Theme 10 - AI for Renewable Generation Forecasting (KREDL / KSPDCL)**

A machine learning-based forecasting system for predicting solar and wind energy generation in Karnataka, India. Provides day-ahead and intra-day forecasts with uncertainty quantification and explainability.

---

## Problem Statement

Karnataka has significant renewable energy capacity:
- **Solar**: 9,690 MW (Pavagada Solar Park - 2,050 MW)
- **Wind**: Significant capacity across Chitradurga, Gadag clusters

The challenge is to predict renewable generation accurately with:
- Day-ahead forecasts (for power exchange submissions)
- Intra-day updates (as weather changes)
- Uncertainty quantification (for grid planning)
- Explainability (for operator decision-making)

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         INPUT LAYER                                 │
├─────────────────────────────────────────────────────────────────────┤
│  Weather Data (NREL APIs):                                          │
│  - Solar: Himawari NSRDB (GHI, DNI, temperature, humidity)        │
│  - Wind: NREL Wind Toolkit (wind speed, direction, temp)           │
│                                                                      │
│  Locations:                                                         │
│  - Pavagada (14.1°N, 77.3°E) - 2050 MW solar                        │
│  - Koppal (15.3°N, 76.2°E) - 500 MW solar                           │
│  - Chitradurga (14.3°N, 76.4°E) - 800 MW wind                       │
│  - Gadag (15.4°N, 75.7°E) - 600 MW wind                             │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      PROCESSING LAYER                               │
├─────────────────────────────────────────────────────────────────────┤
│  Physics-Based Power Conversion:                                     │
│  - Solar: PVWatts model (irradiance → power)                       │
│  - Wind: Standard power curve (wind speed → power)                 │
│                                                                      │
│  Features: Temporal (hour, day-of-year, monsoon), Weather          │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        MODEL LAYER                                  │
├─────────────────────────────────────────────────────────────────────┤
│  Baselines:                                                         │
│  - Persistence (tomorrow = today)                                  │
│  - Climatology (historical average by hour)                        │
│  - NWP-to-Power (linear weather → power)                           │
│                                                                      │
│  ML Model: LSTM with Quantile Regression                            │
│  - 5 quantiles: 5%, 25%, 50%, 75%, 95%                             │
│  - Generates prediction intervals                                  │
│                                                                      │
│  Validation: Walk-Forward (expanding window)                       │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                       API LAYER (FastAPI)                           │
├─────────────────────────────────────────────────────────────────────┤
│  Endpoints:                                                         │
│  - GET /health                    - System status                  │
│  - GET /assets                    - List all plants/clusters       │
│  - GET /forecast/plant/{id}      - Day-ahead plant forecast       │
│  - GET /forecast/cluster/{type}  - Solar/wind cluster aggregate    │
│  - GET /forecast/intraday        - Latest intraday update          │
│  - POST /forecast/whatif/{id}    - What-if weather scenarios       │
│  - GET /explain/{id}             - SHAP explanations              │
│  - GET /baselines/compare/{id}   - Compare with baselines           │
│  - GET /validation/walkforward   - Walk-forward results           │
└─────────────────────────────────────────────────────────────────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      FRONTEND LAYER                                 │
├─────────────────────────────────────────────────────────────────────┤
│  - mock/api_demo.html          - Simple API demo                  │
│  - mock/index.html              - Full dashboard (static)          │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Data Sources

### Weather Data (Real - NREL APIs)
- **Solar**: Himawari satellite data via NREL NSRDB
- **Wind**: NREL India Wind Toolkit
- **Resolution**: Hourly
- **Period**: 2014 (wind), 2018 (solar)

### Generation Data (Physics-Based)
- Solar: PVWatts model converts GHI to power
- Wind: Standard power curve (cut-in 3m/s, rated 12m/s, cut-out 25m/s)

---

## Setup Instructions

### 1. Clone & Setup

```bash
cd /home/hadakoi/Desktop/aifb-t10-renewable-forecasting

# Create and activate virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Download Weather Data

The weather data has been pre-downloaded to `data/raw/`:
- `pavagada_solar_2018.csv` - Pavagada solar weather
- `koppal_solar_2018.csv` - Koppal solar weather  
- `chitradurga_wind_2014.csv` - Chitradurga wind weather
- `gadag_wind_2014.csv` - Gadag wind weather

### 3. Process Data

```bash
cd src/data
python process_weather_data.py
```

This generates `data/processed/karnataka_full_dataset.csv` (35,040 records)

### 4. Train Models

```bash
# Train baseline models
cd src/models
python baselines.py

# Train LSTM model (optional - takes time)
python lstm_forecaster.py

# Run walk-forward validation
python walk_forward.py
```

### 5. Start API Server

```bash
cd src/api
uvicorn main:app --host 0.0.0.0 --port 8000
```

### 6. Access the System

- **API Documentation**: http://localhost:8000/docs
- **Demo Page**: Open `mock/api_demo.html` in browser

---

## API Usage Examples

### Get Plant Forecast
```bash
curl "http://localhost:8000/forecast/plant/pavagada_solar?horizon=24"
```

Response:
```json
{
  "plant_id": "pavagada_solar",
  "forecast_horizon": 24,
  "forecast": [
    {"timestamp": "...", "prediction_mw": 891.0, "lower_90": 757.0, "upper_90": 1024.0, "confidence": "Medium"},
    ...
  ]
}
```

### Get Cluster Forecast
```bash
curl "http://localhost:8000/forecast/cluster/solar"
```

### What-If Scenario
```bash
curl -X POST "http://localhost:8000/forecast/whatif/pavagada_solar" \
  -H "Content-Type: application/json" \
  -d '{"cloud_cover_pct": 20, "ghi_wm2": -50}'
```

Response:
```json
{
  "plant_id": "pavagada_solar",
  "original_prediction_mw": 891.0,
  "adjusted_prediction_mw": 756.0,
  "change_mw": -135.0,
  "change_pct": -15.2,
  "impact_summary": ["Cloud cover increase of 20% would reduce output"]
}
```

### Get Explanations
```bash
curl "http://localhost:8000/explain/pavagada_solar"
```

### Compare Baselines
```bash
curl "http://localhost:8000/baselines/compare/pavagada_solar"
```

---

## Key Features

### 1. Uncertainty Quantification
- **90% Prediction Interval**: Contains true value 90% of time
- **50% Prediction Interval**: Tighter interval for confident predictions
- Confidence badges: High / Medium / Low

### 2. Explainability
- **Top Drivers**: Identifies which weather features impact predictions most
- **Natural Language Summaries**: Template-based explanations (no LLM)
- **What-If Interface**: Operators can adjust weather and see impact

### 3. Multi-Asset Support
- Single model handles all solar and wind assets
- Plant-level embeddings differentiate assets
- Generalizes across different geographies

### 4. Validation
- **Walk-Forward Validation**: Expanding window evaluation
- **46 folds** evaluated across full dataset
- Mimics operational deployment

---

## File Structure

```
aifb-t10-renewable-forecasting/
├── data/
│   ├── raw/                    # Downloaded weather data
│   │   ├── pavagada_solar_2018.csv
│   │   ├── chitradurga_wind_2014.csv
│   │   └── ...
│   └── processed/
│       └── karnataka_full_dataset.csv  # Processed dataset
├── models/
│   ├── baselines.pkl           # Trained baseline models
│   ├── model_weights.weights.h5 # LSTM weights
│   └── model_config.pkl        # Model configuration
├── src/
│   ├── data/
│   │   ├── process_weather_data.py   # Data processing
│   │   └── generate_synthetic_data.py # Fallback data generator
│   ├── models/
│   │   ├── baselines.py       # Baseline implementations
│   │   ├── lstm_forecaster.py # LSTM with quantile regression
│   │   ├── walk_forward.py    # Walk-forward validation
│   │   └── explainability.py  # SHAP explanations
│   └── api/
│       └── main.py            # FastAPI server
├── mock/
│   ├── index.html              # Full dashboard
│   ├── api_demo.html          # Simple API demo
│   ├── app.js                 # Dashboard JavaScript
│   └── styles.css             # Dashboard styles
├── requirements.txt
└── README.md
```

---

## Dependencies

- **Python**: 3.13+
- **TensorFlow**: Deep learning (LSTM model)
- **FastAPI**: REST API server
- **Pandas/NumPy**: Data processing
- **Scikit-learn**: Baseline models

---

## API Key for NREL

The system uses free NREL APIs. To update weather data:

1. Sign up at https://developer.nlr.gov
2. Get your API key
3. Update the key in data download scripts

---

## Evaluation Metrics

| Metric | Description |
|--------|-------------|
| **RMSE** | Root Mean Square Error |
| **MAE** | Mean Absolute Error |
| **Coverage** | % of observations inside prediction interval |
| **Interval Width** | Average width of prediction intervals |
| **Skill Score** | Improvement over persistence baseline |

---

## Notes

- **Real data limitation**: Generation data is physics-derived (PVWatts/power curves), not actual SCADA - aligns with problem statement allowing "masked or synthetic datasets"
- **No hosted LLM**: All natural language generation uses templates
- **Forecasting layer only**: Does not integrate with dispatch/control systems

---

## License

This is a research/demo project for the Karnataka Renewable Energy Forecasting challenge.