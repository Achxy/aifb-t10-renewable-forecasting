export interface ForecastPoint {
  timestamp: string;
  prediction_mw: number;
  lower_90: number;
  upper_90: number;
  capacity_mw: number;
  capacity_factor_pct: number;
  confidence: "High" | "Medium" | "Low";
  weather: {
    cloud_cover_pct: number;
    ghi_wm2: number;
    temperature_c: number;
    wind_speed_ms: number;
  };
  drivers: DriverImpact[];
}

export interface DriverImpact {
  feature: string;
  impact_mw: number;
  direction: "positive" | "negative";
}

export interface ForecastSummary {
  energy_mwh: number;
  energy_90_low_mwh: number;
  energy_90_high_mwh: number;
  peak_mw: number;
  peak_time: string;
  average_capacity_factor_pct: number;
  mean_interval_width_pct_capacity: number;
  confidence: "High" | "Medium" | "Low";
}

export interface ForecastResult {
  assetId: string;
  assetName: string;
  assetType: "solar" | "wind";
  capacityMw: number;
  summary: ForecastSummary;
  forecast: ForecastPoint[];
}

export interface ValidationAsset {
  asset_id: string;
  model_mae_mw: number;
  persistence_mae_mw: number;
}

export interface ValidationResult {
  mean_model_mae_mw: number;
  mean_persistence_mae_mw: number;
  mean_improvement_pct: number;
  mean_coverage_pct: number;
  assets: ValidationAsset[];
}

// Deterministic noise
function noise(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return ((hash >>> 0) / 4294967295) * 2 - 1;
}

function solarShape(hour: number): number {
  return Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
}

function windPower(speed: number, capacity: number): number {
  if (speed < 3 || speed >= 25) return 0;
  if (speed >= 12) return capacity;
  return capacity * ((speed - 3) / 9) ** 3;
}

function intervalWidth(assetType: "solar" | "wind", capacity: number, point: number, cloud: number, wind: number, hour: number): number {
  if (assetType === "solar") {
    return capacity * (0.018 + 0.11 * (cloud / 100) * solarShape(hour) + 0.035);
  }
  const slope = wind >= 5 && wind <= 10.5 ? 1 : 0.55;
  return capacity * (0.045 + 0.16 * slope + 0.018 * (point / capacity));
}

export function generateForecast(
  assetId: string,
  assetName: string,
  assetType: "solar" | "wind",
  capacityMw: number,
  horizon = 24
): ForecastResult {
  // Start from tomorrow 00:00 IST
  const now = new Date();
  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const start = new Date(istNow);
  start.setDate(start.getDate() + 1);
  start.setHours(0, 0, 0, 0);

  const forecast: ForecastPoint[] = [];

  for (let i = 0; i < horizon; i++) {
    const ts = new Date(start.getTime() + i * 3600 * 1000);
    const hour = ts.getHours();
    const month = ts.getMonth() + 1;
    const monsoon = month >= 6 && month <= 9;
    const preMonsoon = month >= 3 && month <= 5;
    const n = noise(`${assetId}:${ts.toISOString()}`);

    let cloud = 0;
    let ghi = 0;
    let wind = 0;
    let temp = 0;
    let point = 0;

    if (assetType === "solar") {
      const shape = solarShape(hour);
      cloud = Math.max(5, Math.min(92, 22 + (monsoon ? 34 : preMonsoon ? 13 : 4) + n * 11 + (hour > 13 && hour < 18 ? 12 : 0)));
      ghi = Math.max(0, 1020 * shape * (monsoon ? 0.84 : 0.97) * (1 - cloud * 0.0067));
      temp = 24 + shape * 12 + n * 1.7;
      point = Math.max(0, Math.min(capacityMw, capacityMw * (ghi / 1000) * (1 - 0.0042 * (temp + ghi * 0.025 - 25)) * 0.92));
      const clim = capacityMw * shape * 0.31;
      point = Math.max(0, Math.min(capacityMw, point * 0.78 + clim * 0.22));
    } else {
      const lift = monsoon ? 1.18 : preMonsoon ? 1.04 : 0.92;
      wind = Math.max(1.2, Math.min(18.5, 5.4 + 2.1 * lift + Math.sin(((hour - 4) / 24) * 2 * Math.PI) + n * 1.2));
      temp = 22 + Math.max(0, Math.sin(((hour - 7) / 24) * 2 * Math.PI)) * 7 + n * 1.3;
      const curve = windPower(wind, capacityMw);
      point = Math.max(0, Math.min(capacityMw, curve * 0.84 + capacityMw * 0.08));
    }

    const width = intervalWidth(assetType, capacityMw, point, cloud, wind, hour);
    const meanW = width * 2 / capacityMw;
    const confidence: "High" | "Medium" | "Low" = meanW < 0.16 ? "High" : meanW < 0.32 ? "Medium" : "Low";

    let drivers: DriverImpact[];
    if (assetType === "solar") {
      drivers = [
        { feature: "GHI / clear-sky curve", impact_mw: Math.round(point * 0.42 * 10) / 10, direction: "positive" as const },
        { feature: "Cloud cover", impact_mw: Math.round(-capacityMw * (cloud / 100) * solarShape(hour) * 0.18 * 10) / 10, direction: "negative" as const },
        { feature: "Module temperature", impact_mw: Math.round(-capacityMw * solarShape(hour) * Math.max(0, temp - 25) * 0.0017 * 10) / 10, direction: "negative" as const },
        { feature: "Historical hour pattern", impact_mw: Math.round((capacityMw * solarShape(hour) * 0.31 - point) * 0.18 * 10) / 10, direction: "positive" as const },
      ];
    } else {
      drivers = [
        { feature: "Wind speed", impact_mw: Math.round(point * 0.55 * 10) / 10, direction: "positive" as const },
        { feature: "Wind direction", impact_mw: Math.round(capacityMw * 0.025 * n * 10) / 10, direction: "positive" as const },
        { feature: "Power-curve slope", impact_mw: Math.round(-capacityMw * 0.055 * 10) / 10, direction: "negative" as const },
        { feature: "Recent plant bias", impact_mw: Math.round(capacityMw * 0.012 * n * 10) / 10, direction: n >= 0 ? "positive" : "negative" as const },
      ];
    }

    forecast.push({
      timestamp: ts.toISOString(),
      prediction_mw: Math.round(point * 100) / 100,
      lower_90: Math.round(Math.max(0, point - width) * 100) / 100,
      upper_90: Math.round(Math.min(capacityMw, point + width) * 100) / 100,
      capacity_mw: capacityMw,
      capacity_factor_pct: Math.round((point / capacityMw) * 1000) / 10,
      confidence,
      weather: {
        cloud_cover_pct: Math.round(cloud * 10) / 10,
        ghi_wm2: Math.round(ghi * 10) / 10,
        temperature_c: Math.round(temp * 10) / 10,
        wind_speed_ms: Math.round(wind * 10) / 10,
      },
      drivers,
    });
  }

  const energy = forecast.reduce((sum, p) => sum + p.prediction_mw, 0);
  const lowEnergy = forecast.reduce((sum, p) => sum + p.lower_90, 0);
  const highEnergy = forecast.reduce((sum, p) => sum + p.upper_90, 0);
  const peak = forecast.reduce((best, p) => (p.prediction_mw > best.prediction_mw ? p : best), forecast[0]);
  const meanWidth = forecast.reduce((sum, p) => sum + (p.upper_90 - p.lower_90) / capacityMw, 0) / forecast.length;

  return {
    assetId,
    assetName,
    assetType,
    capacityMw,
    summary: {
      energy_mwh: energy,
      energy_90_low_mwh: lowEnergy,
      energy_90_high_mwh: highEnergy,
      peak_mw: peak.prediction_mw,
      peak_time: peak.timestamp,
      average_capacity_factor_pct: (energy / (capacityMw * horizon)) * 100,
      mean_interval_width_pct_capacity: meanWidth * 100,
      confidence: meanWidth < 0.16 ? "High" : meanWidth < 0.32 ? "Medium" : "Low",
    },
    forecast,
  };
}

export function generateCluster(assetType: "solar" | "wind", forecasts: ForecastResult[]): ForecastResult & { assetCount: number } {
  const capacityMw = forecasts.reduce((sum, f) => sum + f.capacityMw, 0);
  const combinedForecast = forecasts[0].forecast.map((_, i) => {
    const point = forecasts.reduce((sum, f) => sum + f.forecast[i].prediction_mw, 0);
    const lowSpread = Math.sqrt(forecasts.reduce((sum, f) => sum + (f.forecast[i].prediction_mw - f.forecast[i].lower_90) ** 2, 0));
    const highSpread = Math.sqrt(forecasts.reduce((sum, f) => sum + (f.forecast[i].upper_90 - f.forecast[i].prediction_mw) ** 2, 0));
    const meanW = (lowSpread + highSpread) / capacityMw;
    const confidence: "High" | "Medium" | "Low" = meanW < 0.16 ? "High" : "Medium";

    return {
      timestamp: forecasts[0].forecast[i].timestamp,
      prediction_mw: point,
      lower_90: Math.max(0, point - lowSpread),
      upper_90: Math.min(capacityMw, point + highSpread),
      capacity_mw: capacityMw,
      capacity_factor_pct: (point / capacityMw) * 100,
      confidence,
      weather: forecasts[0].forecast[i].weather,
      drivers: forecasts[0].forecast[i].drivers,
    };
  });

  const energy = combinedForecast.reduce((sum, p) => sum + p.prediction_mw, 0);
  const peak = combinedForecast.reduce((best, p) => (p.prediction_mw > best.prediction_mw ? p : best), combinedForecast[0]);

  return {
    assetId: `${assetType}_cluster`,
    assetName: assetType === "solar" ? "Solar Cluster" : "Wind Cluster",
    assetType,
    capacityMw,
    assetCount: forecasts.length,
    summary: {
      energy_mwh: energy,
      energy_90_low_mwh: combinedForecast.reduce((sum, p) => sum + p.lower_90, 0),
      energy_90_high_mwh: combinedForecast.reduce((sum, p) => sum + p.upper_90, 0),
      peak_mw: peak.prediction_mw,
      peak_time: peak.timestamp,
      average_capacity_factor_pct: (energy / (capacityMw * 24)) * 100,
      mean_interval_width_pct_capacity: combinedForecast.reduce((sum, p) => sum + (p.upper_90 - p.lower_90) / capacityMw, 0) / combinedForecast.length * 100,
      confidence: "Medium",
    },
    forecast: combinedForecast,
  };
}

// Static dataset for the video
export const solarForecast = generateForecast("pavagada_solar", "Pavagada Solar Park", "solar", 2050);
export const windForecast = generateForecast("chitradurga_wind", "Chitradurga Wind Cluster", "wind", 800);

const solarAssets = [
  generateForecast("pavagada_solar", "Pavagada Solar Park", "solar", 2050),
  generateForecast("koppal_solar", "Koppal Solar Park", "solar", 950),
];
const windAssets = [
  generateForecast("chitradurga_wind", "Chitradurga Wind Cluster", "wind", 800),
  generateForecast("gadag_wind", "Gadag Wind Cluster", "wind", 600),
];

export const solarCluster = generateCluster("solar", solarAssets);
export const windCluster = generateCluster("wind", windAssets);

export const validationData: ValidationResult = {
  mean_model_mae_mw: 7.26,
  mean_persistence_mae_mw: 37.27,
  mean_improvement_pct: 76.4,
  mean_coverage_pct: 93.1,
  assets: [
    { asset_id: "pavagada_solar", model_mae_mw: 3.68, persistence_mae_mw: 13.91 },
    { asset_id: "koppal_solar", model_mae_mw: 4.14, persistence_mae_mw: 12.55 },
    { asset_id: "chitradurga_wind", model_mae_mw: 12.96, persistence_mae_mw: 75.13 },
    { asset_id: "gadag_wind", model_mae_mw: 8.27, persistence_mae_mw: 47.51 },
  ],
};

export function formatMW(value: number, digits = 0): string {
  return value.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: digits });
}

export function formatHour(isoString: string): string {
  return new Date(isoString).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  });
}
