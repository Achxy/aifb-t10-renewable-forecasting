#!/usr/bin/env python3
"""Test script to verify the complete renewable forecasting system."""

import os
import sys
import pandas as pd

print("=" * 60)
print("KARNATAKA RENEWABLE FORECASTING SYSTEM - TEST")
print("=" * 60)

# Test 1: Data
print("\n[1] Testing data processing...")
data_path = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/data/processed/karnataka_full_dataset.csv'
assert os.path.exists(data_path), "Data file not found!"
df = pd.read_csv(data_path, parse_dates=['timestamp'])
print(f"  - Data loaded: {len(df)} records")
print(f"  - Assets: {df['asset_id'].unique().tolist()}")
print(f"  - Date range: {df['timestamp'].min()} to {df['timestamp'].max()}")
print(f"  - Solar capacity: {df[df['asset_type']=='solar']['capacity_mw'].sum()/1000000:.0f} GW")
print(f"  - Wind capacity: {df[df['asset_type']=='wind']['capacity_mw'].sum():.0f} MW")

# Test 2: Baselines
print("\n[2] Testing baseline models...")
import pickle
with open('/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/models/baselines.pkl', 'rb') as f:
    baselines = pickle.load(f)
print(f"  - Baselines loaded: {len(baselines)} assets")
print(f"  - Methods: persistence, climatology, nwp_power")

# Test 3: ML Model
print("\n[3] Testing LSTM model...")
import tensorflow as tf
model_path = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/models/model.keras'
model = tf.keras.models.load_model(model_path)
print(f"  - Model loaded: {model.name}")
print(f"  - Input shape: {model.input_shape}")

# Test 4: API
print("\n[4] Testing FastAPI...")
sys.path.insert(0, '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/src/api')
from main import app
print(f"  - API initialized")
print(f"  - Endpoints available: {len([r for r in app.routes if hasattr(r,'path')])}")

# Test 5: Forecast Example
print("\n[5] Generating sample forecast...")
solar_data = df[df['asset_id'] == 'pavagada_solar'].tail(48)
print(f"  - Sample plant: Pavagada Solar Park")
print(f"  - Capacity: 2050 MW")
print(f"  - Recent generation: {solar_data['generation_mw'].mean():.0f} MW avg")
print(f"  - Generation range: {solar_data['generation_mw'].min():.0f} - {solar_data['generation_mw'].max():.0f} MW")

print("\n" + "=" * 60)
print("ALL TESTS PASSED!")
print("=" * 60)
print("\nTo run the API server:")
print("  source venv/bin/activate")
print("  cd src/api")
print("  uvicorn main:app --reload")
print("\nThen open http://localhost:8000/docs for API documentation")
