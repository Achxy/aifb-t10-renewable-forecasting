"""
LSTM-based renewable energy forecasting with proper serialization.
"""

import os
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'

import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from sklearn.preprocessing import StandardScaler, LabelEncoder
import pickle

def quantile_loss(q):
    """Custom quantile loss for model loading."""
    def loss(y_true, y_pred):
        e = y_true - y_pred
        return tf.reduce_mean(tf.maximum(q * e, (q - 1) * e))
    return loss

class LSTMQuantileForecaster:
    """LSTM model with quantile regression for uncertainty-aware forecasting."""
    
    def __init__(self, sequence_length: int = 48, horizon: int = 24):
        self.sequence_length = sequence_length
        self.horizon = horizon
        self.quantiles = [0.05, 0.25, 0.5, 0.75, 0.95]
        self.scaler_X = StandardScaler()
        self.scaler_y = StandardScaler()
        self.asset_encoder = LabelEncoder()
        self.model = None
        self.history = None
        
    def create_sequences(self, X, y, asset_ids):
        X_seq, y_seq, assets_seq = [], [], []
        for i in range(len(X) - self.sequence_length - self.horizon):
            X_seq.append(X[i:i+self.sequence_length])
            y_seq.append(y[i+self.sequence_length:i+self.sequence_length+self.horizon])
            assets_seq.append(asset_ids[i+self.sequence_length])
        return np.array(X_seq), np.array(y_seq), np.array(assets_seq)
    
    def build_model(self, n_features: int, n_assets: int):
        inputs = layers.Input(shape=(self.sequence_length, n_features))
        asset_input = layers.Input(shape=(1,))
        
        x = layers.LSTM(64, return_sequences=True)(inputs)
        x = layers.LSTM(32)(x)
        
        asset_emb = layers.Embedding(n_assets, 8)(asset_input)
        asset_emb = layers.Flatten()(asset_emb)
        
        x = layers.Concatenate()([x, asset_emb])
        x = layers.Dense(32, activation='relu')(x)
        
        outputs = []
        for q in self.quantiles:
            out = layers.Dense(self.horizon, name=f'quantile_{q}')(x)
            outputs.append(out)
        
        self.model = keras.Model(inputs=[inputs, asset_input], outputs=outputs)
        
        self.model.compile(
            optimizer=keras.optimizers.Adam(0.001),
            loss=[quantile_loss(q) for q in self.quantiles],
            loss_weights=[1 for _ in self.quantiles]
        )
    
    def prepare_data(self, df: pd.DataFrame):
        feature_cols = ['ghi', 'temperature', 'relative_humidity', 'wind_speed',
                        'hour_sin', 'hour_cos', 'doy_sin', 'doy_cos', 'monsoon']
        
        df = df.copy()
        for col in feature_cols:
            if col not in df.columns:
                df[col] = 0
        
        X = df[feature_cols].fillna(0).values
        y = df['generation_mw'].values
        asset_ids = self.asset_encoder.fit_transform(df['asset_id'])
        
        return X, y, asset_ids
    
    def train(self, train_df: pd.DataFrame, epochs: int = 20, batch_size: int = 64, validation_split: float = 0.1):
        X, y, asset_ids = self.prepare_data(train_df)
        
        X_scaled = self.scaler_X.fit_transform(X)
        y_scaled = self.scaler_y.fit_transform(y.reshape(-1, 1)).flatten()
        
        X_seq, y_seq, assets_seq = self.create_sequences(X_scaled, y_scaled, asset_ids)
        
        n_assets = len(self.asset_encoder.classes_)
        self.build_model(X_seq.shape[-1], n_assets)
        
        y_seq_transposed = [y_seq for _ in self.quantiles]
        
        self.history = self.model.fit(
            [X_seq, assets_seq], y_seq_transposed,
            epochs=epochs, batch_size=batch_size,
            validation_split=validation_split, verbose=1
        )
        
        return self.history
    
    def predict(self, X, asset_id):
        X_scaled = self.scaler_X.transform(X)
        
        asset_enc = self.asset_encoder.transform([asset_id])[0]
        
        predictions = self.model.predict([X_scaled, np.full(len(X_scaled), asset_enc)], verbose=0)
        
        pred_values = [self.scaler_y.inverse_transform(p.reshape(1, -1)).flatten() for p in predictions]
        
        result = {}
        for i, q in enumerate(self.quantiles):
            result[f'q_{q}'] = pred_values[i]
        
        return result
    
    def save(self, path: str):
        os.makedirs(path, exist_ok=True)
        
        # Save model weights only (not the full model to avoid serialization issues)
        weights_path = os.path.join(path, 'model_weights.weights.h5')
        self.model.save_weights(weights_path)
        
        # Save scalers and config
        config = {
            'scaler_X_mean': self.scaler_X.mean_,
            'scaler_X_scale': self.scaler_X.scale_,
            'scaler_y_mean': self.scaler_y.mean_,
            'scaler_y_scale': self.scaler_y.scale_,
            'asset_classes': list(self.asset_encoder.classes_),
            'quantiles': self.quantiles,
            'sequence_length': self.sequence_length,
            'horizon': self.horizon,
            'n_features': 9,
            'n_assets': len(self.asset_encoder.classes_)
        }
        
        with open(os.path.join(path, 'model_config.pkl'), 'wb') as f:
            pickle.dump(config, f)
        
        print(f"Model saved to {path}")
    
    @classmethod
    def load(cls, path: str):
        with open(os.path.join(path, 'model_config.pkl'), 'rb') as f:
            config = pickle.load(f)
        
        instance = cls(
            sequence_length=config['sequence_length'],
            horizon=config['horizon']
        )
        instance.quantiles = config['quantiles']
        instance.asset_encoder.classes_ = np.array(config['asset_classes'])
        
        instance.scaler_X.mean_ = config['scaler_X_mean']
        instance.scaler_X.scale_ = config['scaler_X_scale']
        instance.scaler_y.mean_ = config['scaler_y_mean']
        instance.scaler_y.scale_ = config['scaler_y_scale']
        
        # Rebuild model
        instance.build_model(config['n_features'], config['n_assets'])
        
        # Load weights
        instance.model.load_weights(os.path.join(path, 'model_weights.weights.h5'))
        
        return instance

def train_model():
    data_path = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/data/processed/karnataka_full_dataset.csv'
    df = pd.read_csv(data_path, parse_dates=['timestamp'])
    df = df.sort_values(['asset_id', 'timestamp']).reset_index(drop=True)
    
    split_date = pd.Timestamp('2018-06-01')
    train_df = df[df['timestamp'] < split_date]
    
    print(f"Training samples: {len(train_df)}")
    
    model = LSTMQuantileForecaster(sequence_length=48, horizon=24)
    model.train(train_df, epochs=15, batch_size=64, validation_split=0.1)
    
    output_dir = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/models'
    model.save(output_dir)
    print("Model training complete!")

if __name__ == '__main__':
    train_model()
