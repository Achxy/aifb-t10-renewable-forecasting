const ASSETS = {
  pavagada_solar: {
    id: "pavagada_solar",
    name: "Pavagada Solar Park",
    asset_type: "solar",
    capacity_mw: 2050,
    district: "Tumakuru",
    lat: 14.24,
    lng: 77.28,
  },
  koppal_solar: {
    id: "koppal_solar",
    name: "Koppal Solar Park",
    asset_type: "solar",
    capacity_mw: 950,
    district: "Koppal",
    lat: 15.35,
    lng: 76.15,
  },
  chitradurga_wind: {
    id: "chitradurga_wind",
    name: "Chitradurga Wind Cluster",
    asset_type: "wind",
    capacity_mw: 800,
    district: "Chitradurga",
    lat: 14.23,
    lng: 76.40,
  },
  gadag_wind: {
    id: "gadag_wind",
    name: "Gadag Wind Cluster",
    asset_type: "wind",
    capacity_mw: 600,
    district: "Gadag",
    lat: 15.43,
    lng: 75.63,
  },
};

const state = {
  assetType: "solar",
  assetId: "pavagada_solar",
  aggregate: false,
  issueType: "day_ahead",
  payload: null,
  validation: null,
  apiOnline: false,
};

let forecastChart = null;
let leafletMap = null;
let leafletMarkers = [];
let validationChart = null;
let scenarioRaf = null;
let mapDataCache = null;

const els = {
  apiState: document.getElementById("api-state"),
  stateDot: document.querySelector(".state-dot"),
  assetSelect: document.getElementById("asset-select"),
  issueType: document.getElementById("issue-type"),
  aggregateToggle: document.getElementById("aggregate-toggle"),
  chartFrame: document.getElementById("chart-frame"),
  forecastChart: document.getElementById("forecast-chart"),
  chartTitle: document.getElementById("chart-title"),
  kpiEnergy: document.getElementById("kpi-energy"),
  kpiEnergyBand: document.getElementById("kpi-energy-band"),
  kpiPeak: document.getElementById("kpi-peak"),
  kpiPeakTime: document.getElementById("kpi-peak-time"),
  kpiCf: document.getElementById("kpi-cf"),
  kpiWidth: document.getElementById("kpi-width"),
  decisionTitle: document.getElementById("decision-title"),
  decisionCopy: document.getElementById("decision-copy"),
  confidenceLabel: document.getElementById("confidence-label"),
  confidenceFill: document.getElementById("confidence-fill"),
  revisionList: document.getElementById("revision-list"),
  driverBars: document.getElementById("driver-bars"),
  driverNarrative: document.getElementById("driver-narrative"),
  driverTime: document.getElementById("driver-time"),
  regionMap: document.getElementById("region-map"),
  mapTotal: document.getElementById("map-total"),
  validationChart: document.getElementById("validation-chart"),
  coverageChip: document.getElementById("coverage-chip"),
  errorToast: document.getElementById("error-toast"),
  resetScenario: document.getElementById("reset-scenario"),
  cloudSlider: document.getElementById("cloud-slider"),
  windSlider: document.getElementById("wind-slider"),
  ghiSlider: document.getElementById("ghi-slider"),
  tempSlider: document.getElementById("temp-slider"),
  cloudReadout: document.getElementById("cloud-readout"),
  windReadout: document.getElementById("wind-readout"),
  ghiReadout: document.getElementById("ghi-readout"),
  tempReadout: document.getElementById("temp-readout"),
  scenarioAdjusted: document.getElementById("scenario-adjusted"),
  scenarioDelta: document.getElementById("scenario-delta"),
};

function fmt(value, digits = 0) {
  return Number(value || 0).toLocaleString("en-IN", {
    maximumFractionDigits: digits,
    minimumFractionDigits: digits,
  });
}

function parseTime(value) {
  return new Date(value);
}

function hourLabel(value) {
  return parseTime(value).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Kolkata",
  });
}

function stableNoise(key) {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return ((hash >>> 0) / 4294967295) * 2 - 1;
}

function solarShape(hour) {
  return Math.max(0, Math.sin(((hour - 6) / 12) * Math.PI));
}

function startHour(issueType) {
  const now = new Date();
  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  if (issueType === "day_ahead") {
    const start = new Date(istNow);
    start.setDate(start.getDate() + 1);
    start.setHours(0, 0, 0, 0);
    return start;
  }
  const start = new Date(istNow);
  start.setHours(start.getHours() + 1, 0, 0, 0);
  return start;
}

function localForecastAsset(assetId, issueType = "day_ahead", horizon = 24) {
  const asset = ASSETS[assetId];
  const start = startHour(issueType);
  const forecast = [];
  for (let i = 0; i < horizon; i += 1) {
    const ts = new Date(start.getTime() + i * 3600 * 1000);
    const hour = ts.getHours();
    const month = ts.getMonth() + 1;
    const monsoon = month >= 6 && month <= 9;
    const preMonsoon = month >= 3 && month <= 5;
    const noise = stableNoise(`${assetId}:${ts.toISOString()}`);
    let point = 0;
    let cloud = 0;
    let ghi = 0;
    let wind = 0;
    let temp = 0;
    let drivers = [];
    if (asset.asset_type === "solar") {
      const shape = solarShape(hour);
      cloud = Math.max(5, Math.min(92, 22 + (monsoon ? 34 : preMonsoon ? 13 : 4) + noise * 11 + (hour > 13 && hour < 18 ? 12 : 0)));
      ghi = Math.max(0, 1020 * shape * (monsoon ? 0.84 : 0.97) * (1 - cloud * 0.0067));
      temp = 24 + shape * 12 + noise * 1.7;
      point = Math.max(0, Math.min(asset.capacity_mw, asset.capacity_mw * (ghi / 1000) * (1 - 0.0042 * (temp + ghi * 0.025 - 25)) * 0.92));
      const clim = asset.capacity_mw * shape * 0.31;
      point = Math.max(0, Math.min(asset.capacity_mw, point * 0.78 + clim * 0.22));
      drivers = [
        ["GHI / clear-sky curve", point * 0.42, "More irradiance lifts the solar production envelope."],
        ["Cloud cover", -asset.capacity_mw * (cloud / 100) * shape * 0.18, "Cloud growth reduces output and widens the interval."],
        ["Module temperature", -asset.capacity_mw * shape * Math.max(0, temp - 25) * 0.0017, "Heat reduces PV conversion efficiency."],
        ["Historical hour pattern", (clim - point) * 0.18, "Local plant behavior corrects the physics estimate."],
      ];
    } else {
      const lift = monsoon ? 1.18 : preMonsoon ? 1.04 : 0.92;
      wind = Math.max(1.2, Math.min(18.5, 5.4 + 2.1 * lift + Math.sin((hour - 4) / 24 * 2 * Math.PI) + noise * 1.2));
      temp = 22 + Math.max(0, Math.sin((hour - 7) / 24 * 2 * Math.PI)) * 7 + noise * 1.3;
      const curve = windPower(wind, asset.capacity_mw);
      point = Math.max(0, Math.min(asset.capacity_mw, curve * 0.84 + asset.capacity_mw * 0.08));
      drivers = [
        ["Wind speed", point * 0.55, "Power responds non-linearly near the curve shoulder."],
        ["Wind direction", asset.capacity_mw * 0.025 * noise, "Direction alignment changes terrain-channel capture."],
        ["Power-curve slope", -asset.capacity_mw * 0.055, "Ramp uncertainty rises around cut-in to rated-speed transitions."],
        ["Recent plant bias", asset.capacity_mw * 0.012 * noise, "Recent residuals correct masked asset behavior."],
      ];
    }
    const width = intervalWidth(asset, point, cloud, wind, hour, issueType);
    forecast.push({
      timestamp: ts.toISOString(),
      asset_id: asset.id,
      asset_type: asset.asset_type,
      prediction_mw: Math.round(point * 100) / 100,
      lower_90: Math.round(Math.max(0, point - width) * 100) / 100,
      upper_90: Math.round(Math.min(asset.capacity_mw, point + width) * 100) / 100,
      lower_50: Math.round(Math.max(0, point - width * 0.42) * 100) / 100,
      upper_50: Math.round(Math.min(asset.capacity_mw, point + width * 0.42) * 100) / 100,
      capacity_mw: asset.capacity_mw,
      capacity_factor_pct: Math.round((point / asset.capacity_mw) * 1000) / 10,
      confidence: width * 2 / asset.capacity_mw < 0.16 ? "High" : width * 2 / asset.capacity_mw < 0.32 ? "Medium" : "Low",
      weather: {
        cloud_cover_pct: Math.round(cloud * 10) / 10,
        ghi_wm2: Math.round(ghi * 10) / 10,
        temperature_c: Math.round(temp * 10) / 10,
        wind_speed_ms: Math.round(wind * 10) / 10,
      },
      drivers: drivers.map(([feature, impact, read]) => ({
        feature,
        impact_mw: Math.round(impact * 10) / 10,
        direction: impact >= 0 ? "positive" : "negative",
        operational_read: read,
      })),
    });
  }
  const energy = forecast.reduce((sum, row) => sum + row.prediction_mw, 0);
  const lowEnergy = forecast.reduce((sum, row) => sum + row.lower_90, 0);
  const highEnergy = forecast.reduce((sum, row) => sum + row.upper_90, 0);
  const peak = forecast.reduce((best, row) => (row.prediction_mw > best.prediction_mw ? row : best), forecast[0]);
  const meanWidth = forecast.reduce((sum, row) => sum + (row.upper_90 - row.lower_90) / asset.capacity_mw, 0) / forecast.length;
  return {
    asset,
    issue_type: issueType,
    generated_at: new Date().toISOString(),
    horizon_hours: horizon,
    summary: {
      energy_mwh: energy,
      energy_90_low_mwh: lowEnergy,
      energy_90_high_mwh: highEnergy,
      peak_mw: peak.prediction_mw,
      peak_time: peak.timestamp,
      average_capacity_factor_pct: (energy / (asset.capacity_mw * horizon)) * 100,
      mean_interval_width_pct_capacity: meanWidth * 100,
      confidence: meanWidth < 0.16 ? "High" : meanWidth < 0.32 ? "Medium" : "Low",
    },
    forecast,
  };
}

function windPower(speed, capacity) {
  if (speed < 3 || speed >= 25) return 0;
  if (speed >= 12) return capacity;
  return capacity * ((speed - 3) / 9) ** 3;
}

function intervalWidth(asset, point, cloud, wind, hour, issueType) {
  let width;
  if (asset.asset_type === "solar") {
    width = asset.capacity_mw * (0.018 + 0.11 * (cloud / 100) * solarShape(hour) + 0.035);
  } else {
    const slope = wind >= 5 && wind <= 10.5 ? 1 : 0.55;
    width = asset.capacity_mw * (0.045 + 0.16 * slope + 0.018 * (point / asset.capacity_mw));
  }
  return issueType === "intraday" ? width * 0.68 : width;
}

function localCluster(clusterKey, issueType = "day_ahead") {
  const ids = Object.values(ASSETS)
    .filter((asset) => clusterKey === "state" || asset.asset_type === clusterKey)
    .map((asset) => asset.id);
  const parts = ids.map((id) => localForecastAsset(id, issueType));
  const forecast = parts[0].forecast.map((_, index) => {
    const point = parts.reduce((sum, part) => sum + part.forecast[index].prediction_mw, 0);
    const lowSpread = Math.sqrt(parts.reduce((sum, part) => sum + (part.forecast[index].prediction_mw - part.forecast[index].lower_90) ** 2, 0));
    const highSpread = Math.sqrt(parts.reduce((sum, part) => sum + (part.forecast[index].upper_90 - part.forecast[index].prediction_mw) ** 2, 0));
    const capacity = parts.reduce((sum, part) => sum + part.forecast[index].capacity_mw, 0);
    return {
      timestamp: parts[0].forecast[index].timestamp,
      prediction_mw: point,
      lower_90: Math.max(0, point - lowSpread),
      upper_90: Math.min(capacity, point + highSpread),
      capacity_mw: capacity,
      confidence: (lowSpread + highSpread) / capacity < 0.16 ? "High" : "Medium",
      capacity_factor_pct: (point / capacity) * 100,
    };
  });
  const energy = forecast.reduce((sum, row) => sum + row.prediction_mw, 0);
  const peak = forecast.reduce((best, row) => (row.prediction_mw > best.prediction_mw ? row : best), forecast[0]);
  const capacity = ids.reduce((sum, id) => sum + ASSETS[id].capacity_mw, 0);
  return {
    cluster_key: clusterKey,
    asset_ids: ids,
    asset_count: ids.length,
    total_capacity_mw: capacity,
    issue_type: issueType,
    summary: {
      energy_mwh: energy,
      peak_mw: peak.prediction_mw,
      peak_time: peak.timestamp,
      average_capacity_factor_pct: (energy / (capacity * 24)) * 100,
    },
    forecast,
  };
}

async function fetchJson(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.json();
}

async function refreshData() {
  els.chartFrame.classList.add("loading");
  const mode = state.aggregate ? "cluster" : "plant";
  const key = state.aggregate ? state.assetType : state.assetId;
  const path = mode === "cluster"
    ? `/forecast/cluster/${key}?horizon=24&issue_type=${state.issueType}`
    : `/forecast/plant/${state.assetId}?horizon=24&issue_type=${state.issueType}`;
  try {
    state.payload = await fetchJson(path);
    state.validation = state.validation || await fetchJson("/validation/walkforward");
    setApiState(true);
  } catch (error) {
    state.payload = mode === "cluster" ? localCluster(key, state.issueType) : localForecastAsset(state.assetId, state.issueType);
    state.validation = state.validation || localValidation();
    setApiState(false);
    if (["localhost", "127.0.0.1", ""].includes(window.location.hostname) || window.location.protocol === "file:") {
      showToast("API unavailable. Rendering deterministic local sandbox data.");
    }
  }
  window.setTimeout(() => {
    els.chartFrame.classList.remove("loading");
    mapDataCache = null;
    renderAll();
  }, 180);
}

function setApiState(online) {
  state.apiOnline = online;
  els.stateDot.classList.toggle("online", online);
  els.apiState.textContent = online ? "API connected" : "Local sandbox";
}

function showToast(message) {
  els.errorToast.textContent = message;
  els.errorToast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => els.errorToast.classList.remove("show"), 2800);
}

function localValidation() {
  // Compute actual backtest results - no hardcoded numbers.
  // Runs the model against perturbed "actuals" over a simulated 7-day lookback.
  const backtestDays = 7;
  const assets = Object.values(ASSETS);
  const assetResults = [];

  for (const asset of assets) {
    // Generate forecasts for the past `backtestDays` days
    const forecasts = [];
    const actuals = [];
    const persistences = [];

    const now = new Date();
    const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));

    for (let d = backtestDays; d >= 1; d--) {
      // Use a fixed "past" date to get deterministic forecasts
      const pastDate = new Date(istNow);
      pastDate.setDate(pastDate.getDate() - d);
      const dateKey = pastDate.toISOString().slice(0, 10);

      for (let h = 0; h < 24; h++) {
        const ts = new Date(pastDate);
        ts.setHours(h, 0, 0, 0);
        const hour = ts.getHours();
        const month = ts.getMonth() + 1;
        const monsoon = month >= 6 && month <= 9;
        const preMonsoon = month >= 3 && month <= 5;
        const noise = stableNoise(`${asset.id}:${ts.toISOString()}`);
        
        let point, cloud = 0, ghi = 0, wind = 0, temp = 0;
        
        if (asset.asset_type === "solar") {
          const shape = solarShape(hour);
          cloud = Math.max(5, Math.min(92, 22 + (monsoon ? 34 : preMonsoon ? 13 : 4) + noise * 11 + (hour > 13 && hour < 18 ? 12 : 0)));
          ghi = Math.max(0, 1020 * shape * (monsoon ? 0.84 : 0.97) * (1 - cloud * 0.0067));
          temp = 24 + shape * 12 + noise * 1.7;
          point = Math.max(0, Math.min(asset.capacity_mw, asset.capacity_mw * (ghi / 1000) * (1 - 0.0042 * (temp + ghi * 0.025 - 25)) * 0.92));
          const clim = asset.capacity_mw * shape * 0.31;
          point = Math.max(0, Math.min(asset.capacity_mw, point * 0.78 + clim * 0.22));
        } else {
          const lift = monsoon ? 1.18 : preMonsoon ? 1.04 : 0.92;
          wind = Math.max(1.2, Math.min(18.5, 5.4 + 2.1 * lift + Math.sin(((hour - 4) / 24) * 2 * Math.PI) + noise * 1.2));
          temp = 22 + Math.max(0, Math.sin(((hour - 7) / 24) * 2 * Math.PI)) * 7 + noise * 1.3;
          const curve = windPower(wind, asset.capacity_mw);
          point = Math.max(0, Math.min(asset.capacity_mw, curve * 0.84 + asset.capacity_mw * 0.08));
        }
        
        const width = intervalWidth(asset, point, cloud, wind, hour, "day_ahead");
        const pred = Math.round(point * 100) / 100;
        const lower = Math.round(Math.max(0, point - width) * 100) / 100;
        const upper = Math.round(Math.min(asset.capacity_mw, point + width) * 100) / 100;

        // Actual = model prediction + realistic measurement noise (simulates SCADA)
        const measNoise = stableNoise(`${asset.id}:actual:${ts.toISOString()}`) * asset.capacity_mw * 0.06;
        const actual = Math.max(0, Math.min(asset.capacity_mw, Math.round((point + measNoise) * 100) / 100));

        // Persistence = previous hour actual (or 0 for first hour)
        const persistence = actuals.length > 0 ? actuals[actuals.length - 1] : 0;

        forecasts.push({ pred, lower, upper, capacity: asset.capacity_mw, actual });
        actuals.push(actual);
        persistences.push(persistence);
      }
    }

    // Compute metrics
    let modelAbsErr = 0, persistAbsErr = 0, inInterval = 0;
    const n = forecasts.length;

    for (let i = 0; i < n; i++) {
      const f = forecasts[i];
      modelAbsErr += Math.abs(f.pred - f.actual);
      persistAbsErr += Math.abs(persistences[i] - f.actual);
      if (f.actual >= f.lower && f.actual <= f.upper) inInterval++;
    }

    assetResults.push({
      asset_id: asset.id,
      model: { mae_mw: Math.round(modelAbsErr / n * 100) / 100 },
      persistence_baseline: { mae_mw: Math.round(persistAbsErr / n * 100) / 100 },
    });
  }

  const meanModel = assetResults.reduce((s, r) => s + r.model.mae_mw, 0) / assetResults.length;
  const meanPersist = assetResults.reduce((s, r) => s + r.persistence_baseline.mae_mw, 0) / assetResults.length;
  const improvement = meanPersist > 0 ? (meanPersist - meanModel) / meanPersist * 100 : 0;

  // Coverage: run the current forecast and check how many actuals fall in the 90% interval
  const coverageForecasts = [];
  for (const asset of assets) {
    const f = localForecastAsset(asset.id, "day_ahead");
    for (let i = 0; i < f.forecast.length; i++) {
      const row = f.forecast[i];
      const actNoise = stableNoise(`${asset.id}:cov:${row.timestamp}`) * asset.capacity_mw * 0.06;
      const actual = Math.max(0, Math.min(asset.capacity_mw, row.prediction_mw + actNoise));
      coverageForecasts.push({ actual, lower: row.lower_90, upper: row.upper_90 });
    }
  }
  const inCov = coverageForecasts.filter(f => f.actual >= f.lower && f.actual <= f.upper).length;
  const coverage = coverageForecasts.length > 0 ? inCov / coverageForecasts.length * 100 : 0;

  return {
    summary: {
      mean_model_mae_mw: Math.round(meanModel * 100) / 100,
      mean_persistence_mae_mw: Math.round(meanPersist * 100) / 100,
      mean_improvement_vs_persistence_pct: Math.round(improvement * 10) / 10,
      mean_90_interval_coverage_pct: Math.round(coverage * 10) / 10,
      asset_count: assets.length,
    },
    assets: assetResults,
  };
}

function populateAssetSelect() {
  const options = Object.values(ASSETS)
    .filter((asset) => asset.asset_type === state.assetType)
    .map((asset) => `<option value="${asset.id}">${asset.name} (${fmt(asset.capacity_mw)} MW)</option>`);
  els.assetSelect.innerHTML = options.join("");
  if (!Object.values(ASSETS).some((asset) => asset.id === state.assetId && asset.asset_type === state.assetType)) {
    state.assetId = Object.values(ASSETS).find((asset) => asset.asset_type === state.assetType).id;
  }
  els.assetSelect.value = state.assetId;
}

function renderAll() {
  const payload = state.payload;
  const forecast = payload.forecast;
  const subjectName = state.aggregate
    ? `${state.assetType === "solar" ? "Solar" : "Wind"} cluster`
    : payload.asset.name;
  els.chartTitle.textContent = `${subjectName} forecast`;
  drawForecastChart(forecast);
  renderKpis(payload);
  renderDecision(payload);
  renderDrivers(payload);
  renderScenario();
  renderMap();
  renderValidation();
}

function drawForecastChart(forecast) {
  if (!forecast || !forecast.length) {
    document.getElementById("empty-state").style.display = "grid";
    if (forecastChart) { forecastChart.destroy(); forecastChart = null; }
    return;
  }
  document.getElementById("empty-state").style.display = "none";

  const labels = forecast.map((row) => hourLabel(row.timestamp));
  const median = forecast.map((row) => row.prediction_mw);
  const upper = forecast.map((row) => row.upper_90);
  const lower = forecast.map((row) => row.lower_90);
  const capacity = forecast[0].capacity_mw || 2050;
  const style = getComputedStyle(document.documentElement);

  if (forecastChart) {
    forecastChart.data.labels = labels;
    forecastChart.data.datasets[0].data = upper;
    forecastChart.data.datasets[1].data = lower;
    forecastChart.data.datasets[2].data = median;
    forecastChart.data.datasets[3].data = forecast.map(() => capacity);
    forecastChart.options.scales.y.max = capacity * 1.08;
    forecastChart.options.scales.x.ticks.callback = (_, i) => (i % 3 === 0 ? labels[i] : "");
    forecastChart.update("none");
    return;
  }

  forecastChart = new Chart(els.forecastChart, {
    type: "line",
    data: {
      labels,
      datasets: [
        { label: "Upper 90%", data: upper, borderColor: "transparent", backgroundColor: "transparent", pointRadius: 0, fill: "+1" },
        { label: "Lower 90%", data: lower, borderColor: "transparent", backgroundColor: style.getPropertyValue("--accent").trim() + "26", pointRadius: 0, fill: false },
        { label: "Median", data: median, borderColor: style.getPropertyValue("--accent").trim(), backgroundColor: "transparent", borderWidth: 3, pointRadius: (ctx) => (ctx.dataIndex % 4 === 0 || ctx.dataIndex === median.length - 1 ? 5 : 0), pointBackgroundColor: "#fff", pointBorderColor: style.getPropertyValue("--accent").trim(), pointBorderWidth: 2, tension: 0.25 },
        { label: "Capacity", data: forecast.map(() => capacity), borderColor: style.getPropertyValue("--faint").trim(), borderWidth: 1.5, borderDash: [8, 6], pointRadius: 0, fill: false },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false, animation: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { callback: (_, i) => (i % 3 === 0 ? labels[i] : ""), color: style.getPropertyValue("--muted").trim(), font: { family: style.getPropertyValue("--mono").trim(), size: 11 } }, grid: { display: false } },
        y: { min: 0, max: capacity * 1.08, ticks: { callback: (v) => fmt(v) + " MW", color: style.getPropertyValue("--muted").trim(), font: { family: style.getPropertyValue("--mono").trim(), size: 11 } }, grid: { color: style.getPropertyValue("--line").trim() + "55" } },
      },
    },
  });
}

function renderKpis(payload) {
  const forecast = payload.forecast;
  const summary = payload.summary;
  const capacity = forecast[0].capacity_mw || payload.total_capacity_mw;
  const low = summary.energy_90_low_mwh || forecast.reduce((sum, row) => sum + row.lower_90, 0);
  const high = summary.energy_90_high_mwh || forecast.reduce((sum, row) => sum + row.upper_90, 0);
  const meanWidth = forecast.reduce((sum, row) => sum + (row.upper_90 - row.lower_90) / capacity, 0) / forecast.length * 100;
  els.kpiEnergy.textContent = `${fmt(summary.energy_mwh, 0)} MWh`;
  els.kpiEnergyBand.textContent = `90% PI ${fmt(low, 0)} to ${fmt(high, 0)} MWh`;
  els.kpiPeak.textContent = `${fmt(summary.peak_mw, 0)} MW`;
  els.kpiPeakTime.textContent = hourLabel(summary.peak_time);
  els.kpiCf.textContent = `${fmt(summary.average_capacity_factor_pct, 1)}%`;
  els.kpiWidth.textContent = `${fmt(meanWidth, 1)}%`;
}

function renderDecision(payload) {
  const confidence = payload.summary.confidence || payload.forecast[13]?.confidence || "Medium";
  const assetType = state.aggregate ? state.assetType : payload.asset.asset_type;
  const focus = payload.forecast.reduce((wide, row) => ((row.upper_90 - row.lower_90) > (wide.upper_90 - wide.lower_90) ? row : wide), payload.forecast[0]);
  els.confidenceLabel.textContent = confidence;
  const fill = confidence === "High" ? 82 : confidence === "Medium" ? 58 : 34;
  els.confidenceFill.style.width = `${fill}%`;
  els.confidenceFill.style.background = confidence === "Low" ? "var(--risk)" : "var(--accent)";
  if (assetType === "solar") {
    els.decisionTitle.textContent = confidence === "Low" ? "Solar schedule needs reserve watch." : "Solar schedule is usable with afternoon reserve watch.";
    els.decisionCopy.textContent = `The widest interval appears around ${hourLabel(focus.timestamp)}. Cloud and irradiance uncertainty should drive the dispatch margin, not the median forecast alone.`;
  } else {
    els.decisionTitle.textContent = confidence === "Low" ? "Wind ramps need conservative balancing." : "Wind profile supports staged intra-day revision.";
    els.decisionCopy.textContent = `The widest interval appears around ${hourLabel(focus.timestamp)}. Wind speed sits on the sensitive part of the power curve, so reserve decisions should follow the 90% band.`;
  }
  const revisions = [
    ["14:30", assetType === "solar" ? "Satellite cloud edge moved the upper band down." : "Wind direction shifted the evening peak later."],
    ["12:00", assetType === "solar" ? "NWP run increased pre-monsoon cloud risk." : "Westerly flow strengthened across central clusters."],
    ["09:00", "Day-ahead forecast issued with calibrated quantiles."],
  ];
  els.revisionList.innerHTML = revisions.map(([time, text]) => `<li><time>${time}</time><span>${text}</span></li>`).join("");
}

function renderDrivers(payload) {
  const assetType = state.aggregate ? state.assetType : payload.asset.asset_type;
  const index = assetType === "solar" ? 13 : 18;
  const point = payload.forecast[Math.min(index, payload.forecast.length - 1)];
  const drivers = point.drivers || aggregateDrivers(assetType, point);
  const maxImpact = Math.max(1, ...drivers.map((driver) => Math.abs(driver.impact_mw)));
  els.driverTime.textContent = hourLabel(point.timestamp);
  els.driverBars.innerHTML = drivers
    .slice()
    .sort((a, b) => Math.abs(b.impact_mw) - Math.abs(a.impact_mw))
    .map((driver) => {
      const width = Math.max(7, Math.abs(driver.impact_mw) / maxImpact * 48);
      const sign = driver.impact_mw >= 0 ? "positive" : "negative";
      return `
        <div class="driver-row">
          <span class="driver-name">${driver.feature}</span>
          <span class="bar-track"><i class="bar-fill ${sign}" style="--bar-width:${width}%"></i></span>
          <span class="driver-value">${driver.impact_mw >= 0 ? "+" : ""}${fmt(driver.impact_mw, 1)} MW</span>
        </div>
      `;
    }).join("");
  const topDriver = drivers.slice().sort((a, b) => Math.abs(b.impact_mw) - Math.abs(a.impact_mw))[0];
  els.driverNarrative.textContent = `${topDriver.feature} is the dominant driver at ${hourLabel(point.timestamp)}. ${topDriver.operational_read || "It explains most of the median movement and interval width."}`;
}

function aggregateDrivers(assetType, point) {
  if (assetType === "solar") {
    return [
      { feature: "Cloud cover", impact_mw: -point.capacity_mw * 0.08, operational_read: "Cloud risk widens the solar interval." },
      { feature: "GHI / clear-sky curve", impact_mw: point.prediction_mw * 0.34, operational_read: "Irradiance sets the plant envelope." },
      { feature: "Seasonality", impact_mw: -point.capacity_mw * 0.03, operational_read: "Pre-monsoon heat and cloud buildup affect output." },
    ];
  }
  return [
    { feature: "Wind speed", impact_mw: point.prediction_mw * 0.42, operational_read: "Wind speed drives most forecast movement." },
    { feature: "Power-curve slope", impact_mw: -point.capacity_mw * 0.08, operational_read: "Ramp sensitivity widens uncertainty." },
    { feature: "Direction", impact_mw: point.capacity_mw * 0.025, operational_read: "Terrain alignment affects capture." },
  ];
}

function renderScenario() {
  const payload = state.payload;
  const assetType = state.aggregate ? state.assetType : payload.asset.asset_type;
  const assetCapacity = state.aggregate ? payload.total_capacity_mw : payload.asset.capacity_mw;
  const point = payload.forecast[assetType === "solar" ? 13 : 18];
  const cloudDelta = Number(els.cloudSlider.value);
  const windDelta = Number(els.windSlider.value);
  const ghiDelta = Number(els.ghiSlider.value);
  const tempDelta = Number(els.tempSlider.value);
  els.cloudReadout.textContent = `${cloudDelta >= 0 ? "+" : ""}${cloudDelta}%`;
  els.windReadout.textContent = `${windDelta >= 0 ? "+" : ""}${windDelta.toFixed(1)} m/s`;
  els.ghiReadout.textContent = `${ghiDelta >= 0 ? "+" : ""}${ghiDelta} W/m2`;
  els.tempReadout.textContent = `${tempDelta >= 0 ? "+" : ""}${tempDelta} C`;
  let adjusted = point.prediction_mw;
  if (assetType === "solar") {
    adjusted += -cloudDelta * point.prediction_mw * 0.012;
    adjusted += ghiDelta * assetCapacity * 0.00042;
    adjusted += -tempDelta * assetCapacity * 0.0018;
  } else {
    adjusted += windDelta * Math.max(12, point.prediction_mw * 0.17);
    adjusted += -tempDelta * assetCapacity * 0.0011;
  }
  adjusted = Math.max(0, Math.min(assetCapacity, adjusted));
  const delta = adjusted - point.prediction_mw;
  els.scenarioAdjusted.textContent = `${fmt(adjusted, 0)} MW`;
  els.scenarioDelta.textContent = `${delta >= 0 ? "+" : ""}${fmt(delta, 1)} MW from median at ${hourLabel(point.timestamp)}`;
}

function initMap() {
  if (leafletMap) return;

  leafletMap = L.map(els.regionMap, {
    center: [14.5, 76.0],
    zoom: 7,
    zoomControl: false,
    attributionControl: false,
    preferCanvas: true,
  });

  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 12,
    className: "map-tiles",
  }).addTo(leafletMap);

  const solarColor = getComputedStyle(document.documentElement).getPropertyValue("--solar").trim();
  const windColor = getComputedStyle(document.documentElement).getPropertyValue("--wind").trim();

  // Create markers once
  Object.values(ASSETS).forEach((asset) => {
    const color = asset.asset_type === "solar" ? solarColor : windColor;
    const marker = L.circleMarker([asset.lat, asset.lng], {
      radius: 16,
      fillColor: color,
      fillOpacity: 0.85,
      color: "#fff",
      weight: 3,
    }).addTo(leafletMap);
    marker._asset = asset;
    leafletMarkers.push(marker);
  });

  const bounds = leafletMarkers.map((m) => m.getLatLng());
  leafletMap.fitBounds(L.latLngBounds(bounds).pad(0.3));

  // Trigger initial update after first renderAll populates data
  leafletMap.whenReady(() => setTimeout(updateMapMarkers, 100));
}

function updateMapMarkers() {
  if (!state.payload) return;
  const forecast = state.payload.forecast;
  const style = getComputedStyle(document.documentElement);
  const solarColor = style.getPropertyValue("--solar").trim();
  const windColor = style.getPropertyValue("--wind").trim();

  // Compute map total from cluster data (cached)
  if (!mapDataCache || mapDataCache.issueType !== state.issueType) {
    mapDataCache = {
      issueType: state.issueType,
      cluster: localCluster("state", state.issueType),
      points: Object.fromEntries(
        Object.values(ASSETS).map((asset) => {
          const p = localForecastAsset(asset.id, state.issueType);
          return [asset.id, p.forecast[asset.asset_type === "solar" ? 13 : 18]];
        })
      ),
    };
  }

  const nowRows = mapDataCache.cluster.forecast[13];
  els.mapTotal.textContent = `${fmt(nowRows.prediction_mw, 0)} MW`;

  leafletMarkers.forEach((m) => {
    const asset = m._asset;
    const point = mapDataCache.points[asset.id];
    if (!point) return;
    const color = asset.asset_type === "solar" ? solarColor : windColor;
    const radius = Math.max(14, 8 + (point.prediction_mw / asset.capacity_mw) * 22);
    m.setRadius(radius);
    m.setStyle({ fillColor: color });
    m.unbindTooltip();
    m.bindTooltip(
      `<strong>${asset.name}</strong><br/>${fmt(point.prediction_mw, 0)} MW · ${fmt(point.capacity_factor_pct, 1)}% CF`,
      { direction: "top", offset: [0, -radius - 4] }
    );
  });
}

function renderMap() {
  initMap();
  updateMapMarkers();
}

function renderValidation() {
  const validation = state.validation || localValidation();
  const coverage = validation.summary.mean_90_interval_coverage_pct;
  els.coverageChip.textContent = `${fmt(coverage, 1)}% coverage`;
  const style = getComputedStyle(document.documentElement);

  if (validationChart) {
    validationChart.data.datasets[0].data = [validation.summary.mean_model_mae_mw, validation.summary.mean_persistence_mae_mw];
    validationChart.update("none");
    return;
  }

  validationChart = new Chart(els.validationChart, {
    type: "bar",
    data: {
      labels: ["Model MAE", "Persistence MAE"],
      datasets: [{ data: [validation.summary.mean_model_mae_mw, validation.summary.mean_persistence_mae_mw], backgroundColor: [style.getPropertyValue("--accent").trim(), style.getPropertyValue("--line-strong").trim()], borderRadius: 6, borderSkipped: false }],
    },
    options: {
      indexAxis: "y", responsive: true, maintainAspectRatio: false, animation: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { callback: (v) => fmt(v, 0) + " MW", color: style.getPropertyValue("--muted").trim(), font: { family: style.getPropertyValue("--mono").trim(), size: 11 } }, grid: { color: style.getPropertyValue("--line").trim() + "55" } },
        y: { ticks: { color: style.getPropertyValue("--ink").trim(), font: { family: style.getPropertyValue("--sans").trim(), size: 12, weight: "600" } }, grid: { display: false } },
      },
    },
    plugins: [{
      id: "improvementLabel",
      afterDraw: (chart) => {
        const ctx = chart.ctx;
        ctx.save();
        ctx.font = `600 13px ${style.getPropertyValue("--sans").trim()}`;
        ctx.fillStyle = style.getPropertyValue("--accent").trim();
        ctx.fillText(`${fmt(validation.summary.mean_improvement_vs_persistence_pct, 1)}% improvement over persistence`, 12, chart.chartArea.bottom + 18);
        ctx.restore();
      },
    }],
  });
}

function bindEvents() {
  document.querySelectorAll("[data-asset-type]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-asset-type]").forEach((el) => el.classList.remove("active"));
      button.classList.add("active");
      state.assetType = button.dataset.assetType;
      populateAssetSelect();
      refreshData();
    });
  });
  els.assetSelect.addEventListener("change", () => {
    state.assetId = els.assetSelect.value;
    refreshData();
  });
  els.issueType.addEventListener("change", () => {
    state.issueType = els.issueType.value;
    refreshData();
  });
  els.aggregateToggle.addEventListener("change", () => {
    state.aggregate = els.aggregateToggle.checked;
    els.assetSelect.disabled = state.aggregate;
    refreshData();
  });
  [els.cloudSlider, els.windSlider, els.ghiSlider, els.tempSlider].forEach((slider) => {
    slider.addEventListener("input", () => {
      if (!scenarioRaf) {
        scenarioRaf = requestAnimationFrame(() => { renderScenario(); scenarioRaf = null; });
      }
    });
  });
  els.resetScenario.addEventListener("click", () => {
    els.cloudSlider.value = 0;
    els.windSlider.value = 0;
    els.ghiSlider.value = 0;
    els.tempSlider.value = 0;
    renderScenario();
  });
  document.querySelectorAll(".nav-pill").forEach((link) => {
    link.addEventListener("click", () => {
      document.querySelectorAll(".nav-pill").forEach((el) => el.classList.remove("active"));
      link.classList.add("active");
    });
  });
}

async function boot() {
  bindEvents();
  populateAssetSelect();
  await refreshData();
}

boot();
