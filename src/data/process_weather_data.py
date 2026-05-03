"""
Process NREL weather data and convert to power generation using physics-based models.
"""

import pandas as pd
import numpy as np
import os

DATA_DIR = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/data/raw'
OUTPUT_DIR = '/home/hadakoi/Desktop/aifb-t10-renewable-forecasting/data/processed'

KARNATAKA_ASSETS = {
    'pavagada_solar': {'type': 'solar', 'capacity_mw': 2050, 'lat': 14.1, 'lon': 77.3, 'file': 'pavagada_solar_2018.csv', 'skiprows': 2},
    'koppal_solar': {'type': 'solar', 'capacity_mw': 500, 'lat': 15.3, 'lon': 76.2, 'file': 'koppal_solar_2018.csv', 'skiprows': 2},
    'chitradurga_wind': {'type': 'wind', 'capacity_mw': 800, 'lat': 14.3, 'lon': 76.4, 'file': 'chitradurga_wind_2014.csv', 'skiprows': 1},
    'gadag_wind': {'type': 'wind', 'capacity_mw': 600, 'lat': 15.4, 'lon': 75.7, 'file': 'gadag_wind_2014.csv', 'skiprows': 1}
}

def pvwatts_solar_power(ghi, temp, capacity_mw):
    POA = ghi
    temp_coefficient = -0.005
    cell_temp = temp + (POA / 1000) * 25 * (-0.05)
    efficiency = 0.16 * (1 + temp_coefficient * (cell_temp - 25))
    efficiency = np.clip(efficiency, 0, 0.22)
    dc_power = capacity_mw * 1000 * (POA / 1000) * efficiency / 0.16
    ac_power = dc_power * 0.85
    return np.clip(ac_power, 0, capacity_mw)

def wind_power_curve(wind_speed_ms, capacity_mw):
    cut_in, rated, cut_out = 3.0, 12.0, 25.0
    power = np.where(wind_speed_ms < cut_in, 0,
        np.where(wind_speed_ms >= cut_out, 0,
        np.where(wind_speed_ms <= rated,
            capacity_mw * ((wind_speed_ms - cut_in) / (rated - cut_in)) ** 3,
            capacity_mw * (1 - 0.1 * np.exp(-((wind_speed_ms - rated) / 8))))))
    return np.clip(power, 0, capacity_mw)

def process_solar_file(filepath, asset_id, config):
    df = pd.read_csv(filepath, skiprows=config['skiprows'])
    df['timestamp'] = pd.to_datetime(df['Year'].astype(str) + '-' + df['Month'].astype(str).str.zfill(2) + '-' + 
        df['Day'].astype(str).str.zfill(2) + ' ' + df['Hour'].astype(str).str.zfill(2) + ':00', format='%Y-%m-%d %H:%M')
    df['generation_mw'] = pvwatts_solar_power(df['GHI'].values, df['Temperature'].values, config['capacity_mw'])
    return pd.DataFrame({
        'timestamp': df['timestamp'], 'asset_id': asset_id, 'asset_type': 'solar', 'capacity_mw': config['capacity_mw'],
        'ghi': df['GHI'], 'dni': df['DNI'], 'dhi': df['DHI'], 'temperature': df['Temperature'],
        'relative_humidity': df['Relative Humidity'], 'wind_speed': df['Wind Speed'],
        'solar_zenith_angle': df['Solar Zenith Angle'], 'generation_mw': df['generation_mw'],
        'lat': config['lat'], 'lon': config['lon']
    })

def process_wind_file(filepath, asset_id, config):
    df = pd.read_csv(filepath, skiprows=config['skiprows'])
    df['timestamp'] = pd.to_datetime(df['Year'].astype(str) + '-' + df['Month'].astype(str).str.zfill(2) + '-' + 
        df['Day'].astype(str).str.zfill(2) + ' ' + df['Hour'].astype(str).str.zfill(2) + ':00', format='%Y-%m-%d %H:%M')
    wind_speed = df['wind speed at 100m (m/s)'].values
    df['generation_mw'] = wind_power_curve(wind_speed, config['capacity_mw'])
    return pd.DataFrame({
        'timestamp': df['timestamp'], 'asset_id': asset_id, 'asset_type': 'wind', 'capacity_mw': config['capacity_mw'],
        'wind_speed': wind_speed, 'temperature': df['temperature at 100m (C)'],
        'wind_direction': df['wind direction at 100m (deg)'], 'generation_mw': df['generation_mw'],
        'lat': config['lat'], 'lon': config['lon']
    })

def create_features(df):
    df['hour'] = df['timestamp'].dt.hour
    df['day_of_year'] = df['timestamp'].dt.dayofyear
    df['month'] = df['timestamp'].dt.month
    df['year'] = df['timestamp'].dt.year
    df['day_of_week'] = df['timestamp'].dt.dayofweek
    df['hour_sin'] = np.sin(2 * np.pi * df['hour'] / 24)
    df['hour_cos'] = np.cos(2 * np.pi * df['hour'] / 24)
    df['doy_sin'] = np.sin(2 * np.pi * df['day_of_year'] / 365)
    df['doy_cos'] = np.cos(2 * np.pi * df['day_of_year'] / 365)
    df['monsoon'] = ((df['month'] >= 6) & (df['month'] <= 9)).astype(int)
    df['capacity_factor'] = df['generation_mw'] / df['capacity_mw']
    return df

def main():
    os.makedirs(OUTPUT_DIR, exist_ok=True)
    all_assets = []
    for asset_id, config in KARNATAKA_ASSETS.items():
        filepath = os.path.join(DATA_DIR, config['file'])
        print(f"Processing {asset_id}...")
        if not os.path.exists(filepath):
            print(f"  Warning: {filepath} not found, skipping")
            continue
        df = process_solar_file(filepath, asset_id, config) if config['type'] == 'solar' else process_wind_file(filepath, asset_id, config)
        df = create_features(df)
        print(f"  Generated {len(df)} records, avg CF: {df['capacity_factor'].mean():.2%}")
        all_assets.append(df)
    combined = pd.concat(all_assets, ignore_index=True).sort_values(['timestamp', 'asset_id']).reset_index(drop=True)
    combined.to_csv(f'{OUTPUT_DIR}/karnataka_full_dataset.csv', index=False)
    print(f"\n=== Dataset Summary ===")
    print(f"Total records: {len(combined)}")
    print(f"Date range: {combined['timestamp'].min()} to {combined['timestamp'].max()}")
    print(f"Assets: {combined['asset_id'].unique().tolist()}")
    print(f"Total solar: {combined[combined['asset_type']=='solar']['capacity_mw'].sum()} MW")
    print(f"Total wind: {combined[combined['asset_type']=='wind'].groupby('asset_id')['capacity_mw'].first().sum()} MW")

if __name__ == '__main__':
    main()
