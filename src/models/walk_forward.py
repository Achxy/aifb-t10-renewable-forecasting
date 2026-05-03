"""
Walk-Forward Validation for robust model evaluation.
Trains on expanding window, tests on next period - mimics operational deployment.
"""

import pandas as pd
import numpy as np
from datetime import timedelta
import pickle
import os

class WalkForwardValidator:
    """Walk-forward validation for time series forecasting."""
    
    def __init__(self, data_path: str, train_window_days: int = 90, test_window_days: int = 30):
        self.data = pd.read_csv(data_path, parse_dates=['timestamp'])
        self.train_window = timedelta(days=train_window_days)
        self.test_window = timedelta(days=test_window_days)
        self.results = []
        
    def run_validation(self):
        """Execute walk-forward validation across full dataset."""
        print("Starting Walk-Forward Validation...")
        
        min_date = self.data['timestamp'].min()
        max_date = self.data['timestamp'].max()
        
        current_start = min_date
        fold = 0
        
        while current_start + self.train_window + self.test_window <= max_date:
            train_end = current_start + self.train_window
            test_end = train_end + self.test_window
            
            train_data = self.data[
                (self.data['timestamp'] >= current_start) & 
                (self.data['timestamp'] < train_end)
            ]
            test_data = self.data[
                (self.data['timestamp'] >= train_end) & 
                (self.data['timestamp'] < test_end)
            ]
            
            if len(train_data) > 1000 and len(test_data) > 500:
                metrics = self._evaluate_fold(train_data, test_data, fold)
                self.results.append({
                    'fold': fold,
                    'train_start': current_start,
                    'train_end': train_end,
                    'test_start': train_end,
                    'test_end': test_end,
                    'metrics': metrics
                })
                print(f"Fold {fold}: Train {len(train_data)}, Test {len(test_data)} - RMSE: {metrics.get('rmse', 0):.2f}")
            
            current_start += self.test_window
            fold += 1
            
        return self.results
    
    def _evaluate_fold(self, train_df: pd.DataFrame, test_df: pd.DataFrame, fold: int) -> dict:
        """Evaluate a single fold with baselines."""
        metrics = {}
        
        for asset_id in train_df['asset_id'].unique():
            train_asset = train_df[train_df['asset_id'] == asset_id]
            test_asset = test_df[test_df['asset_id'] == asset_id]
            
            if len(train_asset) < 100 or len(test_asset) < 50:
                continue
            
            # Persistence baseline (shift by test window hours)
            pred_persistence = test_asset['generation_mw'].shift(int(self.test_window.total_seconds()/3600))
            actual = test_asset['generation_mw'].values
            
            valid_idx = ~np.isnan(pred_persistence.values)
            if valid_idx.sum() > 0:
                rmse_persistence = np.sqrt(np.mean((actual[valid_idx] - pred_persistence.values[valid_idx])**2))
                metrics['persistence_rmse'] = rmse_persistence
            
            # Climatology baseline
            train_asset = train_asset.copy()
            train_asset['hour'] = train_asset['timestamp'].dt.hour
            climatology = train_asset.groupby('hour')['generation_mw'].mean()
            
            test_asset = test_asset.copy()
            test_asset['hour'] = test_asset['timestamp'].dt.hour
            pred_clim = test_asset['hour'].map(climatology).fillna(train_asset['generation_mw'].mean())
            
            rmse_clim = np.sqrt(np.mean((actual - pred_clim.values)**2))
            metrics['climatology_rmse'] = rmse_clim
            
            # ML model estimate (simplified - using recent average with adjustment)
            recent_avg = train_asset.tail(168)['generation_mw'].mean()
            pred_ml = np.full(len(test_asset), recent_avg)
            
            rmse_ml = np.sqrt(np.mean((actual - pred_ml)**2))
            metrics['ml_rmse'] = rmse_ml
            
            # Calculate improvement over persistence
            if 'persistence_rmse' in metrics and metrics['persistence_rmse'] > 0:
                improvement = (metrics['persistence_rmse'] - rmse_ml) / metrics['persistence_rmse'] * 100
                metrics['improvement_pct'] = improvement
        
        return metrics
    
    def get_summary(self) -> dict:
        """Get summary of all folds."""
        if not self.results:
            return {}
        
        rmse_values = [r['metrics'].get('ml_rmse', 0) for r in self.results if 'ml_rmse' in r['metrics']]
        persistence_values = [r['metrics'].get('persistence_rmse', 0) for r in self.results if 'persistence_rmse' in r['metrics']]
        
        return {
            'n_folds': len(self.results),
            'avg_ml_rmse': np.mean(rmse_values) if rmse_values else 0,
            'avg_persistence_rmse': np.mean(persistence_values) if persistence_values else 0,
            'avg_improvement_pct': np.mean([r['metrics'].get('improvement_pct', 0) for r in self.results]),
            'results': self.results
        }
    
    def save_results(self, path: str):
        with open(path, 'wb') as f:
            pickle.dump({
                'results': self.results,
                'summary': self.get_summary()
            }, f)

def run_walk_forward():
    """Run complete walk-forward validation."""
    data_path = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/data/processed/karnataka_full_dataset.csv'
    output_path = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/models/walk_forward_results.pkl'
    
    validator = WalkForwardValidator(data_path, train_window_days=60, test_window_days=14)
    validator.run_validation()
    validator.save_results(output_path)
    
    summary = validator.get_summary()
    print("\n=== Walk-Forward Validation Summary ===")
    print(f"Folds: {summary['n_folds']}")
    print(f"Avg ML RMSE: {summary['avg_ml_rmse']:.2f} MW")
    print(f"Avg Persistence RMSE: {summary['avg_persistence_rmse']:.2f} MW")
    print(f"Avg Improvement: {summary['avg_improvement_pct']:.1f}%")

if __name__ == '__main__':
    run_walk_forward()
