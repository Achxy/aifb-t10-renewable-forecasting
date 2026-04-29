(function () {
  var SOLAR_COLOR = "#d4a843";
  var SOLAR_FILL = "rgba(212,168,67,0.12)";
  var WIND_COLOR = "#2d8a7e";
  var WIND_FILL = "rgba(45,138,126,0.12)";
  var CORAL = "#e06050";
  var MUTED = "#7a8599";
  var DARK_MUTED = "#4a5568";
  var TEXT_SEC = "#a0a8b8";

  var HOURS = [];
  for (var h = 0; h < 24; h++) {
    HOURS.push(String(h).padStart(2, "0") + ":00");
  }

  function solarProfile(capacity, cloudOktas, monsoonFactor) {
    var cf = cloudOktas / 8;
    var points = [];
    for (var h = 0; h < 24; h++) {
      var hour = h;
      var sinVal = Math.sin(((hour - 6) / 12) * Math.PI);
      var base = Math.max(0, sinVal) * capacity * 0.78;
      var cloudLoss = base * cf * 0.55;
      var tempLoss = hour >= 12 && hour <= 16 ? base * 0.015 : 0;
      var val = Math.max(0, base - cloudLoss - tempLoss);
      val *= monsoonFactor;
      points.push(Math.round(val));
    }
    return points;
  }

  function solarPI(pointForecast, capacity, monsoonFactor) {
    var lower = [];
    var upper = [];
    for (var h = 0; h < 24; h++) {
   var baseWidth = capacity * (0.06 + 0.04 * (pointForecast[h] / capacity));
      var hourVariation = 0;
      if (h >= 14 && h <= 18) hourVariation = capacity * 0.06 * monsoonFactor;
      if (h >= 6 && h <= 8) hourVariation = capacity * 0.03;
      var width = baseWidth + hourVariation;
      lower.push(Math.max(0, Math.round(pointForecast[h] - width)));
      upper.push(Math.min(capacity, Math.round(pointForecast[h] + width)));
    }
    return { lower: lower, upper: upper };
  }

  function windProfile(capacity, baseSpeed, monsoonFactor) {
    var points = [];
    for (var h = 0; h < 24; h++) {
      var diurnal = Math.sin(((h - 4) / 24) * 2 * Math.PI) * 0.15;
      var gust = (Math.sin(h * 7.3) * 0.5 + Math.sin(h * 3.1) * 0.3) * 0.08;
      var cf = Math.max(0.05, 0.28 + diurnal + gust) * monsoonFactor;
      cf = Math.min(cf, 0.85);
      points.push(Math.round(capacity * cf));
    }
    return points;
  }

  function windPI(pointForecast, capacity) {
    var lower = [];
    var upper = [];
    for (var h = 0; h < 24; h++) {
      var width = capacity * (0.12 + 0.06 * (pointForecast[h] / capacity));
      lower.push(Math.max(0, Math.round(pointForecast[h] - width)));
      upper.push(Math.min(capacity, Math.round(pointForecast[h] + width)));
    }
    return { lower: lower, upper: upper };
  }

  var PLANTS = {
    pavagada: {
      name: "Pavagada Solar Park",
      type: "solar",
      capacity: 2050,
      district: "Tumkur",
      cloudOktas: 4,
      monsoonFactor: 0.88,
    },
    koppal: {
      name: "Koppal Solar Park",
      type: "solar",
      capacity: 950,
      district: "Koppal",
      cloudOktas: 3,
      monsoonFactor: 0.90,
    },
    chitradurga: {
      name: "Chitradurga Wind Cluster",
      type: "wind",
      capacity: 1800,
      district: "Chitradurga",
      baseSpeed: 6.5,
      monsoonFactor: 1.15,
    },
    gadag: {
      name: "Gadag Wind Cluster",
      type: "wind",
      capacity: 1200,
      district: "Gadag",
      baseSpeed: 5.8,
      monsoonFactor: 1.12,
    },
  };

  function getForecastData(plantId) {
    var p = PLANTS[plantId];
    if (p.type === "solar") {
      var pf = solarProfile(p.capacity, p.cloudOktas, p.monsoonFactor);
      var pi = solarPI(pf, p.capacity, p.monsoonFactor);
      return { point: pf, lower: pi.lower, upper: pi.upper, capacity: p.capacity, type: "solar" };
    } else {
      var pf = windProfile(p.capacity, p.baseSpeed, p.monsoonFactor);
      var pi = windPI(pf, p.capacity);
      return { point: pf, lower: pi.lower, upper: pi.upper, capacity: p.capacity, type: "wind" };
    }
  }

  function clearSkyProfile(capacity) {
    var points = [];
    for (var h = 0; h < 24; h++) {
      var sinVal = Math.sin(((h - 6) / 12) * Math.PI);
      points.push(Math.round(Math.max(0, sinVal) * capacity * 0.82));
    }
    return points;
  }

  var SHAP_DATA = {
    pavagada: {
      13: {
        base: 1450,
        features: [
          { name: "GHI", value: 200, positive: true },
          { name: "Cloud Cover", value: -120, positive: false },
          { name: "Temperature", value: -15, positive: false },
          { name: "Humidity", value: -8, positive: false },
          { name: "Wind Speed", value: 3, positive: true },
          { name: "DNI", value: 7, positive: true },
        ],
      },
    },
  };

  function getShapData(plantId, hour) {
    var plant = PLANTS[plantId];
    if (plant.type === "wind") {
      return {
        base: Math.round(plant.capacity * 0.2),
        features: [
          { name: "Wind Speed", value: Math.round(plant.capacity * 0.18), positive: true },
          { name: "Wind Direction", value: Math.round(plant.capacity * 0.04), positive: true },
          { name: "Temperature", value: -Math.round(plant.capacity * 0.02), positive: false },
          { name: "Pressure", value: -Math.round(plant.capacity * 0.015), positive: false },
          { name: "Humidity", value: Math.round(plant.capacity * 0.01), positive: true },
        ],
      };
    }
    var profile = solarProfile(plant.capacity, plant.cloudOktas, plant.monsoonFactor);
    var pointVal = profile[hour];
    var base = Math.round(plant.capacity * 0.68);
    var residual = pointVal - base;
    var ghiFrac = 0.55;
    var cloudFrac = -0.38;
    var tempFrac = -0.05;
    var humFrac = -0.03;
    var windFrac = 0.01;
    var dniFrac = residual - residual * (ghiFrac + cloudFrac + tempFrac + humFrac + windFrac);
    return {
      base: base,
      features: [
        { name: "GHI", value: Math.round(residual * ghiFrac), positive: true },
        { name: "Cloud Cover", value: Math.round(residual * cloudFrac), positive: false },
        { name: "Temperature", value: Math.round(residual * tempFrac), positive: false },
        { name: "Humidity", value: Math.round(residual * humFrac), positive: false },
        { name: "Wind Speed", value: Math.round(residual * windFrac), positive: true },
        { name: "DNI", value: Math.round(dniFrac), positive: dniFrac >= 0 },
      ],
    };
  }

  function getConfidence(plantId, hour) {
    var plant = PLANTS[plantId];
    if (plant.type === "solar") {
      if (hour >= 14 && hour <= 18) return "LOW";
      if (hour >= 6 && hour <= 8) return "MEDIUM";
      if (hour < 6 || hour > 19) return "HIGH";
      return "MEDIUM";
    }
    return hour >= 10 && hour <= 16 ? "MEDIUM" : "LOW";
  }

  var WATCHLIST_DATA = [
    { name: "Pavagada Solar Park", type: "solar", forecast: 1580, piLow: 1320, piHigh: 1780, piWidth: 22, driver: "Monsoon cloud variability" },
    { name: "Chitradurga Wind", type: "wind", forecast: 720, piLow: 480, piHigh: 960, piWidth: 27, driver: "Westerly flow uncertainty" },
    { name: "Gadag Wind", type: "wind", forecast: 480, piLow: 300, piHigh: 660, piWidth: 30, driver: "Terrain channeling" },
    { name: "Koppal Solar Park", type: "solar", forecast: 740, piLow: 650, piHigh: 810, piWidth: 17, driver: "Afternoon convective clouds" },
    { name: "Bellary Solar", type: "solar", forecast: 520, piLow: 440, piHigh: 590, piWidth: 15, driver: "Dust haze" },
    { name: "Raichur Wind-Solar", type: "wind", forecast: 310, piLow: 200, piHigh: 420, piWidth: 35, driver: "Monsoon onset timing" },
  ];

  var REVISION_LOG = [
    { time: "14:30 IST", source: "INSAT-3D Sat", change: "Pavagada PM forecast revised -80 MW (cloud advection)" },
    { time: "12:00 IST", source: "ECMWF 06Z", change: "Chitradurga wind +120 MW (stronger westerly)" },
    { time: "09:15 IST", source: "GFS 00Z", change: "Koppal solar -40 MW (earlier cloud onset)" },
    { time: "06:00 IST", source: "Initial Issue", change: "Day-ahead forecast issued" },
  ];

  var CLUSTER_MAP_DATA = [
    { id: "pavagada", name: "Pavagada", x: 180, y: 230, type: "solar", mw: 1580, capacity: 2050, uncertainty: "med" },
    { id: "koppal", name: "Koppal", x: 220, y: 170, type: "solar", mw: 740, capacity: 950, uncertainty: "low" },
    { id: "bellary", name: "Bellary", x: 250, y: 210, type: "solar", mw: 520, capacity: 700, uncertainty: "low" },
    { id: "chitradurga", name: "Chitradurga", x: 195, y: 260, type: "wind", mw: 720, capacity: 1800, uncertainty: "high" },
    { id: "gadag", name: "Gadag", x: 160, y: 170, type: "wind", mw: 480, capacity: 1200, uncertainty: "high" },
    { id: "raichur", name: "Raichur", x: 270, y: 270, type: "wind", mw: 310, capacity: 650, uncertainty: "high" },
    { id: "dharwad", name: "Dharwad", x: 120, y: 130, type: "wind", mw: 350, capacity: 800, uncertainty: "med" },
    { id: "tumkur", name: "Tumkur", x: 170, y: 280, type: "solar", mw: 420, capacity: 540, uncertainty: "low" },
  ];

  var charts = {};

  function fmt(n) {
    return n.toLocaleString("en-IN");
  }

  function destroyChart(id) {
    if (charts[id]) {
      charts[id].destroy();
      charts[id] = null;
    }
  }

  Chart.defaults.color = TEXT_SEC;
  Chart.defaults.borderColor = "rgba(42,49,72,0.6)";
  Chart.defaults.font.family = "-apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif";
  Chart.defaults.font.size = 11;

  function navClick(targetId) {
    document.querySelectorAll(".view-section").forEach(function (el) {
      el.classList.remove("active");
    });
    document.getElementById(targetId).classList.add("active");

    document.querySelectorAll(".nav-item").forEach(function (el) {
      el.classList.remove("active");
    });
    document.querySelector('.nav-item[data-target="' + targetId + '"]').classList.add("active");

    var titles = {
      "dashboard-view": "Plant & Cluster Forecast",
      "drivers-view": "Drivers & Uncertainty",
      "baseline-view": "Baseline Comparison",
      "regional-view": "Regional Aggregation",
    };
    document.getElementById("view-title").textContent = titles[targetId] || "";

    if (targetId === "dashboard-view") renderMainChart();
    if (targetId === "drivers-view") renderDriversScreen();
    if (targetId === "baseline-view") renderBaselineChart();
    if (targetId === "regional-view") renderRegionalScreen();
  }

  document.querySelectorAll(".nav-item").forEach(function (btn) {
    btn.addEventListener("click", function () {
      navClick(btn.dataset.target);
    });
  });

  function getLocationValue() {
    return document.getElementById("location-select").value;
  }

  function getAssetType() {
    var active = document.querySelector("#asset-toggle .toggle-btn.active");
    return active ? active.dataset.type : "solar";
  }

  function updateLocationOptions(type) {
    var sel = document.getElementById("location-select");
    sel.innerHTML = "";
    if (type === "solar") {
      sel.innerHTML =
        '<option value="pavagada">Pavagada Solar Park (2,050 MW)</option>' +
        '<option value="koppal">Koppal Solar Park (950 MW)</option>';
    } else {
      sel.innerHTML =
        '<option value="chitradurga">Chitradurga Wind Cluster (1,800 MW)</option>' +
        '<option value="gadag">Gadag Wind Cluster (1,200 MW)</option>';
    }
  }

  document.querySelectorAll("#asset-toggle .toggle-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("#asset-toggle .toggle-btn").forEach(function (b) {
        b.classList.remove("active");
      });
      btn.classList.add("active");
      updateLocationOptions(btn.dataset.type);
      renderMainChart();
    });
  });

  document.getElementById("location-select").addEventListener("change", renderMainChart);
  document.getElementById("date-select").addEventListener("change", renderMainChart);
  document.getElementById("agg-toggle").addEventListener("change", renderMainChart);

  function renderMainChart() {
    destroyChart("mainForecast");
    var plantId = getLocationValue();
    var isAgg = document.getElementById("agg-toggle").checked;
    var canvas = document.getElementById("mainForecastChart");
    var ctx = canvas.getContext("2d");

    var datasets = [];
    var mainColor, fillColor;

    if (isAgg) {
      var solarPlants = ["pavagada", "koppal"];
      var windPlants = ["chitradurga", "gadag"];
      var allPlants = solarPlants.concat(windPlants);

      var totalPoint = [];
      var totalLower = [];
      var totalUpper = [];
      var solarPoint = [];
      var solarLower = [];
      var solarUpper = [];
      var windPoint = [];
      var windLower = [];
      var windUpper = [];

      for (var h = 0; h < 24; h++) {
        var st = 0;
        var sl = 0;
        var su = 0;
        var wt = 0;
        var wl = 0;
        var wu = 0;
        solarPlants.forEach(function (pid) {
          var d = getForecastData(pid);
          st += d.point[h];
          sl += d.lower[h];
          su += d.upper[h];
        });
        windPlants.forEach(function (pid) {
          var d = getForecastData(pid);
          wt += d.point[h];
          wl += d.lower[h];
          wu += d.upper[h];
        });
        solarPoint.push(st);
        solarLower.push(sl);
        solarUpper.push(su);
        windPoint.push(wt);
        windLower.push(wl);
        windUpper.push(wu);
        totalPoint.push(st + wt);
        totalLower.push(sl + wl);
        totalUpper.push(su + wu);
      }

      datasets.push({
        label: "Combined Forecast",
        data: totalPoint,
        borderColor: "#f0f2f5",
        backgroundColor: "rgba(240,242,245,0.08)",
        borderWidth: 2,
        pointRadius: 0,
        tension: 0.3,
        fill: false,
      });
      datasets.push({
        label: "90% PI (upper)",
        data: totalUpper,
        borderColor: "transparent",
        backgroundColor: "rgba(240,242,245,0.06)",
        borderWidth: 0,
        pointRadius: 0,
        tension: 0.3,
        fill: "+1",
      });
      datasets.push({
        label: "90% PI (lower)",
        data: totalLower,
        borderColor: "transparent",
        borderWidth: 0,
        pointRadius: 0,
        tension: 0.3,
        fill: false,
      });
      datasets.push({
        label: "Solar",
        data: solarPoint,
        borderColor: SOLAR_COLOR,
        borderWidth: 1.5,
        pointRadius: 0,
        tension: 0.3,
        borderDash: [4, 3],
        fill: false,
      });
      datasets.push({
        label: "Wind",
        data: windPoint,
        borderColor: WIND_COLOR,
        borderWidth: 1.5,
        pointRadius: 0,
        tension: 0.3,
        borderDash: [4, 3],
        fill: false,
      });

      mainColor = "#f0f2f5";
      fillColor = "rgba(240,242,245,0.06)";
    } else {
      var d = getForecastData(plantId);
      mainColor = d.type === "solar" ? SOLAR_COLOR : WIND_COLOR;
      fillColor = d.type === "solar" ? SOLAR_FILL : WIND_FILL;

      if (d.type === "solar") {
        var cs = clearSkyProfile(d.capacity);
        datasets.push({
          label: "Clear-Sky Potential",
          data: cs,
          borderColor: "rgba(240,242,245,0.15)",
          borderWidth: 1,
          pointRadius: 0,
          tension: 0.3,
          borderDash: [3, 4],
          fill: false,
        });
      }

      datasets.push({
        label: "Point Forecast",
        data: d.point,
        borderColor: mainColor,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
        tension: 0.3,
        fill: false,
      });
      datasets.push({
        label: "90% PI (upper)",
        data: d.upper,
        borderColor: "transparent",
        backgroundColor: fillColor,
        borderWidth: 0,
        pointRadius: 0,
        tension: 0.3,
        fill: "+1",
      });
      datasets.push({
        label: "90% PI (lower)",
        data: d.lower,
        borderColor: "rgba(" + (d.type === "solar" ? "212,168,67" : "45,138,126") + ",0.3)",
        borderWidth: 1,
        pointRadius: 0,
        tension: 0.3,
        borderDash: [2, 3],
        fill: false,
      });
    }

    charts.mainForecast = new Chart(ctx, {
      type: "line",
      data: { labels: HOURS, datasets: datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#1e2436",
            borderColor: "#2a3148",
            borderWidth: 1,
            titleFont: { family: "-apple-system, BlinkMacSystemFont, sans-serif" },
            bodyFont: { family: "SF Mono, Fira Code, monospace", size: 11 },
            callbacks: {
              label: function (ctx) {
                if (ctx.dataset.label.includes("PI (lower)")) return null;
                if (ctx.dataset.label.includes("PI (upper)")) return null;
                return ctx.dataset.label + ": " + fmt(ctx.parsed.y) + " MW";
              },
              afterBody: function (items) {
                var idx = items[0].dataIndex;
                if (isAgg) {
                  return "PI: [" + fmt(totalLower[idx]) + " - " + fmt(totalUpper[idx]) + "] MW";
                }
                var d2 = getForecastData(plantId);
                return "PI: [" + fmt(d2.lower[idx]) + " - " + fmt(d2.upper[idx]) + "] MW";
              },
            },
          },
        },
        scales: {
          x: {
            grid: { color: "rgba(42,49,72,0.4)" },
            ticks: { maxTicksLimit: 12 },
          },
          y: {
            grid: { color: "rgba(42,49,72,0.4)" },
            ticks: {
              callback: function (v) {
                return fmt(v);
              },
            },
            title: { display: true, text: "MW", color: TEXT_SEC },
          },
        },
      },
    });

    updateKPIs(plantId, isAgg);
  }

  function updateKPIs(plantId, isAgg) {
    var d = getForecastData(plantId);
    if (isAgg) {
      var solarP = [];
      var windP = [];
      for (var h = 0; h < 24; h++) {
        var sp = 0;
        var wp = 0;
        ["pavagada", "koppal"].forEach(function (pid) {
          sp += getForecastData(pid).point[h];
        });
        ["chitradurga", "gadag"].forEach(function (pid) {
          wp += getForecastData(pid).point[h];
        });
        solarP.push(sp);
        windP.push(wp);
      }
      var total = solarP.map(function (v, i) {
        return v + windP[i];
      });
      var energy = total.reduce(function (a, b) {
        return a + b;
      }, 0);
      var peak = Math.max.apply(null, total);
      var cap = 9690 + 5300;
      document.getElementById("kpi-energy").textContent = fmt(Math.round(energy)) + " MWh";
      document.getElementById("kpi-energy-pi").textContent = "PI: [" + fmt(Math.round(energy * 0.88)) + " - " + fmt(Math.round(energy * 1.08)) + "] MWh";
      document.getElementById("kpi-peak").textContent = fmt(peak) + " MW";
      document.getElementById("kpi-peak-time").textContent = "at " + HOURS[total.indexOf(peak)] + " IST";
      document.getElementById("kpi-cf").textContent = ((energy / (cap * 24)) * 100).toFixed(1) + "%";
      document.getElementById("kpi-cf-note").textContent = "combined capacity " + fmt(cap) + " MW";
      document.getElementById("kpi-uncertainty").textContent = "MEDIUM";
      document.getElementById("kpi-uncertainty-note").textContent = "monsoon season active";
    } else {
      var energy = d.point.reduce(function (a, b) {
        return a + b;
      }, 0);
      var peak = Math.max.apply(null, d.point);
      var peakHour = d.point.indexOf(peak);
      var cf = ((energy / (d.capacity * 24)) * 100).toFixed(1);
      var avgWidth = 0;
      for (var h = 0; h < 24; h++) {
        avgWidth += d.upper[h] - d.lower[h];
      }
      avgWidth = avgWidth / 24;
      var piPct = ((avgWidth / d.capacity) * 100).toFixed(0);
      var conf = piPct < 15 ? "LOW" : piPct < 25 ? "MEDIUM" : "HIGH";

      document.getElementById("kpi-energy").textContent = fmt(Math.round(energy)) + " MWh";
      document.getElementById("kpi-energy-pi").textContent = "PI: [" + fmt(Math.round(energy * 0.87)) + " - " + fmt(Math.round(energy * 1.09)) + "] MWh";
      document.getElementById("kpi-peak").textContent = fmt(peak) + " MW";
      document.getElementById("kpi-peak-time").textContent = "at " + HOURS[peakHour] + " IST";
      document.getElementById("kpi-cf").textContent = cf + "%";
      document.getElementById("kpi-cf-note").textContent = "vs " + (d.type === "solar" ? "20" : "22") + "% annual avg";
      document.getElementById("kpi-uncertainty").textContent = conf;
      document.getElementById("kpi-uncertainty-note").textContent = "PI width " + piPct + "% of capacity";
    }
  }

  function renderDriversScreen() {
    var plantId = document.getElementById("driver-plant-select").value;
    var hour = parseInt(document.getElementById("hour-slider").value);
    document.getElementById("hour-display").textContent = HOURS[hour] + " IST";

    var conf = getConfidence(plantId, hour);
    var badge = document.getElementById("confidence-badge");
    badge.className = "confidence-badge " + conf.toLowerCase();
    badge.querySelector(".conf-text").textContent = conf + " CONFIDENCE";

    renderSHAPChart(plantId, hour);
    updateWhatIf(plantId, hour);
    updateNarrative(plantId, hour);
  }

  function renderSHAPChart(plantId, hour) {
    destroyChart("shap");
    var canvas = document.getElementById("shapChart");
    var ctx = canvas.getContext("2d");
    var shap = getShapData(plantId, hour);

    document.getElementById("shap-base").textContent = fmt(shap.base) + " MW";
    var pred = shap.base + shap.features.reduce(function (a, f) { return a + f.value; }, 0);
    document.getElementById("shap-pred").textContent = fmt(pred) + " MW";

    var sorted = shap.features.slice().sort(function (a, b) { return Math.abs(b.value) - Math.abs(a.value); });

    var labels = sorted.map(function (f) { return f.name; });
    var values = sorted.map(function (f) { return f.value; });
    var colors = sorted.map(function (f) {
      return f.positive ? "rgba(45,138,126,0.75)" : "rgba(224,96,80,0.75)";
    });
    var borderColors = sorted.map(function (f) {
      return f.positive ? WIND_COLOR : CORAL;
    });

    charts.shap = new Chart(ctx, {
      type: "bar",
      data: {
        labels: labels,
        datasets: [
          {
            label: "SHAP Value (MW)",
            data: values,
            backgroundColor: colors,
            borderColor: borderColors,
            borderWidth: 1,
            borderRadius: 3,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#1e2436",
            borderColor: "#2a3148",
            borderWidth: 1,
            callbacks: {
              label: function (ctx) {
                return (ctx.parsed.x >= 0 ? "+" : "") + fmt(ctx.parsed.x) + " MW";
              },
            },
          },
        },
        scales: {
          x: {
            grid: { color: "rgba(42,49,72,0.4)" },
            ticks: { callback: function (v) { return (v >= 0 ? "+" : "") + v; } },
            title: { display: true, text: "Contribution (MW)", color: TEXT_SEC },
          },
          y: {
            grid: { display: false },
          },
        },
      },
    });
  }

  function updateWhatIf(plantId, hour) {
    var plant = PLANTS[plantId];
    var shap = getShapData(plantId, hour);
    var cloudSlider = document.getElementById("cloud-slider");
    var windSlider = document.getElementById("wind-slider");
    var ghiSlider = document.getElementById("ghi-slider");
    var tempSlider = document.getElementById("temp-slider");

    var origCloud = plant.type === "solar" ? plant.cloudOktas : 4;
    var origWind = plant.type === "wind" ? plant.baseSpeed : 5.2;
    var origGHI = 850;
    var origTemp = 34;

    document.getElementById("cloud-val").textContent = cloudSlider.value + " oktas";
    document.getElementById("wind-val").textContent = parseFloat(windSlider.value).toFixed(1) + " m/s";
    document.getElementById("ghi-val").textContent = ghiSlider.value + " W/m\u00B2";
    document.getElementById("temp-val").textContent = tempSlider.value + " \u00B0C";

    var cloudDelta = (parseInt(cloudSlider.value) - origCloud) * (plant.capacity * 0.04);
    var windDelta = (parseFloat(windSlider.value) - origWind) * (plant.capacity * 0.03);
    var ghiDelta = (parseInt(ghiSlider.value) - origGHI) * (plant.capacity * 0.0008);
    var tempDelta = (parseInt(tempSlider.value) - origTemp) * (plant.capacity * -0.002);

    var baseForecast = shap.base + shap.features.reduce(function (a, f) { return a + f.value; }, 0);
    var adjusted = Math.max(0, Math.min(plant.capacity, Math.round(baseForecast + cloudDelta + windDelta + ghiDelta + tempDelta)));

    document.getElementById("original-forecast").textContent = fmt(Math.round(baseForecast)) + " MW";
    document.getElementById("adjusted-forecast").textContent = fmt(adjusted) + " MW";

    var delta = adjusted - Math.round(baseForecast);
    var deltaEl = document.getElementById("forecast-delta");
    if (delta > 0) {
      deltaEl.textContent = "+" + fmt(delta) + " MW from baseline";
      deltaEl.className = "result-delta positive";
    } else if (delta < 0) {
      deltaEl.textContent = fmt(delta) + " MW from baseline";
      deltaEl.className = "result-delta negative";
    } else {
      deltaEl.textContent = "No change";
      deltaEl.className = "result-delta neutral";
    }

    var piWidth = plant.capacity * 0.09 * (1 + Math.abs(parseInt(cloudSlider.value) - origCloud) * 0.08);
    document.getElementById("adjusted-pi").textContent = "90% PI: [" + fmt(Math.round(adjusted - piWidth)) + " - " + fmt(Math.round(adjusted + piWidth)) + "] MW";
  }

  function updateNarrative(plantId, hour) {
    var plant = PLANTS[plantId];
    var shap = getShapData(plantId, hour);
    var pred = shap.base + shap.features.reduce(function (a, f) { return a + f.value; }, 0);
    var conf = getConfidence(plantId, hour);

    var topFeature = shap.features.reduce(function (a, b) { return Math.abs(b.value) > Math.abs(a.value) ? b : a; });
    var topDir = topFeature.value > 0 ? "increasing" : "reducing";
    var typeLabel = plant.type === "solar" ? "Solar" : "Wind";
    var unitLabel = plant.type === "solar" ? "output" : "generation";

    var text =
      typeLabel + " " + unitLabel + " at " + plant.name + " is forecast at " + fmt(Math.round(pred)) +
      " MW at " + HOURS[hour] + " IST. " +
      topFeature.name + " is the primary driver, " + topDir + " output by " + fmt(Math.abs(Math.round(topFeature.value))) +
      " MW. Confidence is " + conf + " for this hour. ";

    if (conf === "LOW") {
      if (plant.type === "solar") {
        text += "Monsoon-season cloud variability in the afternoon creates wide prediction intervals. Cloud motion vector tracking from INSAT-3D shows rapid advection, contributing to uncertainty in the 14:00-18:00 window.";
      } else {
        text += "Wind flow patterns in the " + plant.district + " region show high variability during this period. Western Ghats terrain effects and monsoon flow uncertainty contribute to wide prediction intervals.";
      }
    } else if (conf === "MEDIUM") {
      text += "Prediction interval width is moderate. NWP models agree on general conditions but disagree on timing of weather transitions. Satellite imagery supports the current forecast direction.";
    } else {
      text += "Conditions are stable with good model agreement. NWP ensemble spread is narrow and satellite-derived clear-sky index confirms the forecast direction.";
    }

    document.getElementById("narrative-text").textContent = text;
  }

  document.getElementById("hour-slider").addEventListener("input", function () {
    renderDriversScreen();
  });
  document.getElementById("driver-plant-select").addEventListener("change", function () {
    renderDriversScreen();
  });
  ["cloud-slider", "wind-slider", "ghi-slider", "temp-slider"].forEach(function (id) {
    document.getElementById(id).addEventListener("input", function () {
      var plantId = document.getElementById("driver-plant-select").value;
      var hour = parseInt(document.getElementById("hour-slider").value);
      updateWhatIf(plantId, hour);
    });
  });

  function renderBaselineChart() {
    destroyChart("baseline");
    var canvas = document.getElementById("baselineChart");
    var ctx = canvas.getContext("2d");
    var assetId = document.getElementById("baseline-asset-select").value;
    var d = getForecastData(assetId);

    var persistence = d.point.map(function (v, i) {
      return Math.max(0, Math.round(v + (Math.sin(i * 1.7) * d.capacity * 0.08) - d.capacity * 0.03));
    });
    var climatology = d.point.map(function (v, i) {
      var base = d.type === "solar" ? d.capacity * 0.22 * Math.max(0, Math.sin(((i - 6) / 12) * Math.PI)) : d.capacity * 0.25;
      return Math.round(base);
    });
    var rawNwp = d.point.map(function (v, i) {
      return Math.max(0, Math.round(v + (Math.sin(i * 2.3 + 1) * d.capacity * 0.05)));
    });

    charts.baseline = new Chart(ctx, {
      type: "line",
      data: {
        labels: HOURS,
        datasets: [
          {
            label: "Model Forecast",
            data: d.point,
            borderColor: SOLAR_COLOR,
            borderWidth: 2.5,
            pointRadius: 0,
            tension: 0.3,
            fill: false,
          },
          {
            label: "Raw NWP",
            data: rawNwp,
            borderColor: WIND_COLOR,
            borderWidth: 1.5,
            pointRadius: 0,
            tension: 0.3,
            borderDash: [5, 3],
            fill: false,
          },
          {
            label: "Persistence",
            data: persistence,
            borderColor: MUTED,
            borderWidth: 1.5,
            pointRadius: 0,
            tension: 0.3,
            borderDash: [3, 3],
            fill: false,
          },
          {
            label: "Climatology",
            data: climatology,
            borderColor: DARK_MUTED,
            borderWidth: 1.5,
            pointRadius: 0,
            tension: 0.3,
            borderDash: [8, 4],
            fill: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#1e2436",
            borderColor: "#2a3148",
            borderWidth: 1,
            bodyFont: { family: "SF Mono, Fira Code, monospace", size: 11 },
            callbacks: {
              label: function (ctx) {
                return ctx.dataset.label + ": " + fmt(ctx.parsed.y) + " MW";
              },
            },
          },
        },
        scales: {
          x: {
            grid: { color: "rgba(42,49,72,0.4)" },
            ticks: { maxTicksLimit: 12 },
          },
          y: {
            grid: { color: "rgba(42,49,72,0.4)" },
            ticks: { callback: function (v) { return fmt(v); } },
            title: { display: true, text: "MW", color: TEXT_SEC },
          },
        },
      },
    });
  }

  document.getElementById("baseline-asset-select").addEventListener("change", renderBaselineChart);

  document.querySelectorAll("#baseline-toggle .toggle-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.classList.toggle("active");
      if (charts.baseline) {
        var idx = Array.from(btn.parentNode.children).indexOf(btn);
        charts.baseline.data.datasets[idx].hidden = !btn.classList.contains("active");
        charts.baseline.update();
      }
    });
  });

  function renderRegionalScreen() {
    renderKarnatakaMap();
    renderWatchlist();
    renderRevisionLog();
  }

  function renderKarnatakaMap() {
    var container = document.getElementById("karnataka-map");
    var type = "solar";
    var activeBtn = document.querySelector("#regional-type-toggle .toggle-btn.active");
    if (activeBtn) type = activeBtn.dataset.rtype;

    var width = 400;
    var height = 380;

    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.style.overflow = "visible";

    var karnatakaPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    karnatakaPath.setAttribute("d", "M80,60 L120,40 L180,35 L240,38 L290,50 L330,70 L350,100 L360,140 L355,180 L340,220 L320,260 L290,290 L260,310 L220,325 L180,330 L140,320 L110,300 L85,270 L70,230 L60,190 L55,150 L60,110 Z");
    karnatakaPath.setAttribute("fill", "rgba(42,49,72,0.4)");
    karnatakaPath.setAttribute("stroke", "#3a4560");
    karnatakaPath.setAttribute("stroke-width", "1.5");
    svg.appendChild(karnatakaPath);

    var label = document.createElementNS("http://www.w3.org/2000/svg", "text");
    label.setAttribute("x", "200");
    label.setAttribute("y", "55");
    label.setAttribute("text-anchor", "middle");
    label.setAttribute("fill", "#4a5568");
    label.setAttribute("font-size", "11");
    label.setAttribute("font-family", "-apple-system, sans-serif");
    label.setAttribute("font-weight", "600");
    label.textContent = "KARNATAKA";
    svg.appendChild(label);

    CLUSTER_MAP_DATA.forEach(function (c) {
      if (type === "solar" && c.type !== "solar") return;
      if (type === "wind" && c.type !== "wind") return;

      var cf = c.mw / c.capacity;
      var r = 8 + cf * 14;
      var color = c.type === "solar" ? SOLAR_COLOR : WIND_COLOR;
      if (c.uncertainty === "high") color = CORAL;

      var g = document.createElementNS("http://www.w3.org/2000/svg", "g");

      var pulseCircle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      pulseCircle.setAttribute("cx", c.x);
      pulseCircle.setAttribute("cy", c.y);
      pulseCircle.setAttribute("r", r + 4);
      pulseCircle.setAttribute("fill", "none");
      pulseCircle.setAttribute("stroke", color);
      pulseCircle.setAttribute("stroke-width", "1");
      pulseCircle.setAttribute("opacity", "0.3");
      if (c.uncertainty === "high") {
        pulseCircle.setAttribute("stroke-dasharray", "3,2");
      }
      g.appendChild(pulseCircle);

      var circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", c.x);
      circle.setAttribute("cy", c.y);
      circle.setAttribute("r", r);
      circle.setAttribute("fill", color);
      circle.setAttribute("opacity", "0.7");
      circle.setAttribute("class", "cluster-dot");
      g.appendChild(circle);

      var nameEl = document.createElementNS("http://www.w3.org/2000/svg", "text");
      nameEl.setAttribute("x", c.x);
      nameEl.setAttribute("y", c.y + r + 14);
      nameEl.setAttribute("text-anchor", "middle");
      nameEl.setAttribute("class", "cluster-label");
      nameEl.textContent = c.name;
      g.appendChild(nameEl);

      var valEl = document.createElementNS("http://www.w3.org/2000/svg", "text");
      valEl.setAttribute("x", c.x);
      valEl.setAttribute("y", c.y + r + 24);
      valEl.setAttribute("text-anchor", "middle");
      valEl.setAttribute("class", "cluster-value");
      valEl.textContent = fmt(c.mw) + " MW";
      g.appendChild(valEl);

      svg.appendChild(g);
    });

    container.innerHTML = "";
    container.appendChild(svg);
  }

  function renderWatchlist() {
    var tbody = document.getElementById("watchlist-body");
    tbody.innerHTML = "";
    WATCHLIST_DATA.forEach(function (w) {
      var piWidth = w.piWidth;
      var tr = document.createElement("tr");
      var uncClass = piWidth >= 25 ? "high-unc" : "";
      tr.innerHTML =
        "<td>" + w.name + "</td>" +
        '<td><span class="tag ' + w.type + '">' + w.type + "</span></td>" +
        "<td>" + fmt(w.forecast) + "</td>" +
        "<td>[" + fmt(w.piLow) + " - " + fmt(w.piHigh) + "]</td>" +
        '<td class="' + (piWidth >= 25 ? "coral-text" : "") + '">' + piWidth + "%</td>" +
        "<td>" + w.driver + "</td>";
      tbody.appendChild(tr);
    });
  }

  function renderRevisionLog() {
    var tbody = document.getElementById("revision-log-body");
    tbody.innerHTML = "";
    REVISION_LOG.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + r.time + "</td><td>" + r.source + "</td><td>" + r.change + "</td>";
      tbody.appendChild(tr);
    });
  }

  document.querySelectorAll("#regional-type-toggle .toggle-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      document.querySelectorAll("#regional-type-toggle .toggle-btn").forEach(function (b) {
        b.classList.remove("active");
      });
      btn.classList.add("active");
      renderKarnatakaMap();
    });
  });

  renderMainChart();
})();