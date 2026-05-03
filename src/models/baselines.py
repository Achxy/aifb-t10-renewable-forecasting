"""
Baseline models for renewable energy forecasting:
- Persistence: tomorrow equals today
- Climatology: historical average for hour-of-day and day-of-year
- NWP-to-power: physics-based conversion
"""

import pandas as pd
import numpy as np
from typing import Dict, Tuple
import pickle
import os

class Baselines:
    """Baseline forecasting models."""
    
    def __init__(self, data_path: str):
        self.data = pd.read_csv(data_path, parse_dates=['timestamp'])
        self.baselines = {}
        
    def fit_persistence(self, train_df: pd.DataFrame) -> Dict:
        """Persistence doesn't need training, just compute historical stats."""
        return {'type': 'persistence'}
    
    def fit_climatology(self, train_df: pd.DataFrame) -> Dict:
        """Climatology: average generation by hour-of-day and day-of-year."""
        train_df = train_df.copy()
        train_df['hour'] = train_df['timestamp'].dt.hour
        train_df['day_of_year'] = train_df['timestamp'].dt.dayofyear
        
        climatology = train_df.groupby(['asset_id', 'hour', 'day_of_year'])['generation_mw'].mean().reset_index()
        climatology = climatology.rename(columns={'generation_mw': 'climatology'})
        
        return {'climatology': climatology, 'type': 'climatology'}
    
    def fit_nwp_power(self, train_df: pd.DataFrame) -> Dict:
        """NWP-to-power: linear relationship between weather and power."""
        train_df = train_df.copy()
        
        models = {}
        for asset_id in train_df['asset_id'].unique():
            asset_df = train_df[train_df['asset_id'] == asset_id].copy()
            asset_type = asset_df['asset_type'].iloc[0]
            
            if asset_type == 'solar':
                from sklearn.linear_model import LinearRegression
                X = asset_df[['ghi', 'temperature', 'relative_humidity']].fillna(0)
                y = asset_df['generation_mw']
                model = LinearRegression()
                model.fit(X, y)
                models[asset_id] = {'type': 'solar', 'model': model, 'feature_cols': ['ghi', 'temperature', 'relative_humidity']}
            else:
                from sklearn.linear_model import LinearRegression
                X = asset_df[['wind_speed', 'temperature']].fillna(0)
                y = asset_df['generation_mw']
                model = LinearRegression()
                model.fit(X, y)
                models[asset_id] = {'type': 'wind', 'model': model, 'feature_cols': ['wind_speed', 'temperature']}
        
        return {'models': models, 'type': 'nwp_power'}
    
    def fit_all(self) -> Dict:
        """Fit all baseline models."""
        for asset_id in self.data['asset_id'].unique():
            asset_df = self.data[self.data['asset_id'] == asset_id]
            self.baselines[asset_id] = {
                'persistence': self.fit_persistence(asset_df),
                'climatology': self.fit_climatology(asset_df),
                'nwp_power': self.fit_nwp_power(asset_df)
            }
        return self.baselines
    
    def predict(self, target_df: pd.DataFrame, asset_id: str, horizon: int = 24) -> pd.DataFrame:
        """Generate predictions from all baselines."""
        asset_baselines = self.baselines.get(asset_id, {})
        results = target_df.copy()
        
        for baseline_name, baseline_params in asset_baselines.items():
            if baseline_name == 'persistence':
                results['persistence'] = results['generation_mw'].shift(horizon).fillna(results['generation_mw'].mean())
            elif baseline_name == 'climatology':
                results['hour'] = results['timestamp'].dt.hour
                results['day_of_year'] = results['timestamp'].dt.dayofyear
                clim = baseline_params['climatology']
                results = results.merge(clim, on=['asset_id', 'hour', 'day_of_year'], how='left')
                results['climatology'] = results['climatology'].fillna(results['generation_mw'].mean())
            elif baseline_name == 'nwp_power':
                model_info = baseline_params['models'].get(asset_id)
                if model_info:
                    X = results[model_info['feature_cols']].fillna(0)
                    results['nwp_power'] = model_info['model'].predict(X)
        
        return results
    
    def evaluate(self, test_df: pd.DataFrame, asset_id: str) -> Dict:
        """Evaluate baseline performance."""
        pred_df = self.predict(test_df, asset_id)
        
        metrics = {}
        for col in ['persistence', 'climatology', 'nwp_power']:
            if col in pred_df.columns:
                actual = pred_df['generation_mw'].values
                pred = pred_df[col].values
                mae = np.mean(np.abs(actual - pred))
                rmse = np.sqrt(np.mean((actual - pred) ** 2))
                metrics[col] = {'mae': mae, 'rmse': rmse}
        
        return metrics

def save_baselines(baselines: Dict, path: str):
    with open(path, 'wb') as f:
        pickle.dump(baselines, f)

def load_baselines(path: str) -> Dict:
    with open(path, 'rb') as f:
        return pickle.load(f)

if __name__ == '__main__':
    data_path = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/data/processed/karnataka_full_dataset.csv'
    baselines = Baselines(data_path)
    baselines.fit_all()
    
    output_dir = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/models'
    os.makedirs(output_dir, exist_ok=True)
    save_baselines(baselines.baselines, f'{output_dir}/baselines.pkl')
    print("Baselines trained and saved!")
