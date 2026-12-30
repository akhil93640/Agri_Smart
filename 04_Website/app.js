/*
 * AGRI SMART — live ESP32 dashboard and browser-based water log.
 */

(function () {
  "use strict";

  const ESP32_BASE_URL = "http://10.155.122.243";
  const PUBLIC_API_BASE_URL = "https://hugh-gold-index-rehab.trycloudflare.com";
  const API_BASE_URL = (
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "localhost"
  ) ? ESP32_BASE_URL :
    window.location.hostname.endsWith("github.io")
      ? PUBLIC_API_BASE_URL
      : window.location.origin;
  const API_PATHS = {
    status: "/api/status",
    pumpOn: "/api/pump/on",
    pumpOff: "/api/pump/off",
    autoMode: "/api/mode/auto"
  };
  const POLL_INTERVAL_MS = 2000;
  const REQUEST_TIMEOUT_MS = 3500;
  const MAX_HISTORY = 60;
  const MAX_EVENTS = 60;
  const STORAGE_KEY_WATER = "agri_smart_sim_water_v1";

  const state = {
    connected: false,
    moisture: null,
    temperature: null,
    humidity: null,
    pump: null,
    autoMode: null,
    emergencyStop: null,
    sensorFault: null,
    commandError: "",
    busy: false,
    moistureHist: [],
    tempHist: [],
    humHist: [],
    tempMin: null,
    tempMax: null,
    humMin: null,
    humMax: null,
    events: []
  };

  let waterLogs = loadJson(STORAGE_KEY_WATER, []);
  if (!Array.isArray(waterLogs)) waterLogs = [];

  const $ = (id) => document.getElementById(id);

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Keep the in-memory water log usable if browser storage is unavailable.
    }
  }

  function timeNow() {
    return new Date().toLocaleTimeString([], { hour12: false });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    })[ch]);
  }

  function logEvent(type, message) {
    state.events.unshift({ time: timeNow(), type, message });
    if (state.events.length > MAX_EVENTS) state.events.pop();
    renderEvents();
  }

  async function requestJson(path) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(`${API_BASE_URL}${path}`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal
      });
      const body = await response.text();
      let payload = {};
      if (body) {
        try {
          payload = JSON.parse(body);
        } catch {
          throw new Error(`ESP32 returned invalid JSON (HTTP ${response.status}).`);
        }
      }
      if (!response.ok) {
        const error = new Error(payload.error || `ESP32 request failed (HTTP ${response.status}).`);
        error.status = response.status;
        throw error;
      }
      return payload;
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("ESP32 request timed out.");
      }
      throw error;
    } finally {
      window.clearTimeout(timeoutId);
    }
  }

  function isNullableNumber(value) {
    return value === null || (typeof value === "number" && Number.isFinite(value));
  }

  function validateStatus(data) {
    const valid =
      data &&
      typeof data === "object" &&
      typeof data.moisture === "number" &&
      Number.isFinite(data.moisture) &&
      isNullableNumber(data.temperature) &&
      isNullableNumber(data.humidity) &&
      typeof data.pump === "boolean" &&
      typeof data.autoMode === "boolean" &&
      typeof data.emergencyStop === "boolean" &&
      typeof data.sensorFault === "boolean";
    if (!valid) {
      throw new Error("ESP32 status response is missing required fields or has invalid values.");
    }
  }

  function pushHistory(series, value) {
    if (typeof value !== "number" || !Number.isFinite(value)) return;
    series.push(value);
    if (series.length > MAX_HISTORY) series.shift();
  }

  function applyStatus(data) {
    validateStatus(data);
    state.connected = true;
    state.moisture = data.moisture;
    state.temperature = data.temperature;
    state.humidity = data.humidity;
    state.pump = data.pump;
    state.autoMode = data.autoMode;
    state.emergencyStop = data.emergencyStop;
    state.sensorFault = data.sensorFault;

    pushHistory(state.moistureHist, data.moisture);
    pushHistory(state.tempHist, data.temperature);
    pushHistory(state.humHist, data.humidity);
    if (data.temperature !== null) {
      state.tempMin = state.tempMin === null ? data.temperature : Math.min(state.tempMin, data.temperature);
      state.tempMax = state.tempMax === null ? data.temperature : Math.max(state.tempMax, data.temperature);
    }
    if (data.humidity !== null) {
      state.humMin = state.humMin === null ? data.humidity : Math.min(state.humMin, data.humidity);
      state.humMax = state.humMax === null ? data.humidity : Math.max(state.humMax, data.humidity);
    }
  }

  function markDisconnected(error) {
    const wasConnected = state.connected;
    state.connected = false;
    state.moisture = null;
    state.temperature = null;
    state.humidity = null;
    state.pump = null;
    state.autoMode = null;
    state.emergencyStop = null;
    state.sensorFault = null;
    if (wasConnected) logEvent("CONNECTION", `ESP32 disconnected: ${error.message}`);
    render();
  }

  async function pollStatus() {
    try {
      const data = await requestJson(API_PATHS.status);
      const wasConnected = state.connected;
      applyStatus(data);
      if (!wasConnected) logEvent("CONNECTION", "Connected to ESP32 live status API.");
      render();
    } catch (error) {
      markDisconnected(error);
    } finally {
      window.setTimeout(pollStatus, POLL_INTERVAL_MS);
    }
  }

  async function runCommand(path, description) {
    if (state.busy) return;
    state.busy = true;
    state.commandError = "";
    render();
    let commandAccepted = false;
    try {
      await requestJson(path);
      state.commandError = "";
      logEvent("CONTROL", description);
      commandAccepted = true;
    } catch (error) {
      state.commandError = error.message;
      logEvent("ERROR", error.message);
    }
    if (commandAccepted) {
      try {
        await pollOnce();
      } catch (error) {
        state.commandError = `Command accepted, but status refresh failed: ${error.message}`;
        logEvent("CONNECTION", state.commandError);
      }
    }
    state.busy = false;
    render();
  }

  async function pollOnce() {
    try {
      const data = await requestJson(API_PATHS.status);
      const wasConnected = state.connected;
      applyStatus(data);
      if (!wasConnected) logEvent("CONNECTION", "Connected to ESP32 live status API.");
      render();
    } catch (error) {
      markDisconnected(error);
      throw error;
    }
  }

  function setBanner(kind, title, detail) {
    const banner = $("alertBanner");
    banner.className = `alert-banner alert-${kind}`;
    $("alertTitle").textContent = title;
    $("alertDetail").textContent = detail;
  }

  function renderBanner() {
    if (state.emergencyStop) {
      const detail = state.commandError
        ? `Emergency STOP is active. ${state.commandError}`
        : "Emergency STOP is active on the ESP32. Pump start is blocked; use the physical stop/reset procedure.";
      setBanner("danger", "EMERGENCY STOP ACTIVE", detail);
    } else if (state.sensorFault) {
      setBanner("warn", "SENSOR FAULT", "The ESP32 reports a sensor fault. Temperature or humidity may be unavailable.");
    } else if (state.commandError) {
      setBanner("danger", "ESP32 COMMAND FAILED", state.commandError);
    } else if (!state.connected) {
      setBanner("danger", "ESP32 DISCONNECTED", "Unable to fetch live status. Check the ESP32, Wi-Fi network, and API address.");
    } else {
      setBanner("normal", "ESP32 Connected", "Live sensor and pump status are updating from the ESP32.");
    }
  }

  function renderLcd() {
    const moisture = state.moisture === null ? "--" : `${Math.round(state.moisture)}%`;
    const temperature = state.temperature === null ? "--" : `${Math.round(state.temperature)}C`;
    const mode = state.autoMode === null ? "--" : (state.autoMode ? "AUTO" : "MANUAL");
    const status = !state.connected
      ? "DISCONNECTED"
      : state.emergencyStop
        ? "E-STOP ACTIVE"
        : state.sensorFault
          ? "SENSOR FAULT"
          : state.pump
            ? "PUMP: ON"
            : "STATUS: READY";
    const line1 = `M:${moisture} T:${temperature} ${mode}`;
    $("lcdLine1").textContent = line1.slice(0, 16).padEnd(16, " ");
    $("lcdLine2").textContent = status.slice(0, 16).padEnd(16, " ");
  }

  function render() {
    const connectionStatus = $("connectionStatus");
    const connectionBanner = $("connectionBanner");
    connectionStatus.textContent = state.connected ? "Connected" : "Disconnected";
    connectionStatus.className = `pill pill-source ${state.connected ? "is-connected" : "is-disconnected"}`;
    connectionBanner.textContent = state.connected
      ? `Connected to ESP32 at ${API_BASE_URL}`
      : "ESP32 Disconnected — live readings unavailable.";
    connectionBanner.className = `connection-banner ${state.connected ? "is-connected" : "is-disconnected"}`;

    $("headerModePill").textContent = `MODE: ${state.autoMode === null ? "--" : (state.autoMode ? "AUTO" : "MANUAL")}`;
    const statePill = $("headerStatePill");
    statePill.className = "pill pill-state";
    if (!state.connected) {
      statePill.textContent = "DISCONNECTED";
      statePill.classList.add("is-danger");
    } else if (state.emergencyStop) {
      statePill.textContent = "E-STOP ACTIVE";
      statePill.classList.add("is-danger");
    } else if (state.sensorFault) {
      statePill.textContent = "SENSOR FAULT";
      statePill.classList.add("is-warn");
    } else if (state.pump) {
      statePill.textContent = "PUMP ON";
      statePill.classList.add("is-active");
    } else {
      statePill.textContent = "READY";
    }
    renderBanner();
    $("commandError").textContent = state.commandError;
    $("commandError").hidden = !state.commandError;

    const moistureKnown = state.moisture !== null;
    $("soilPct").textContent = moistureKnown ? `${state.moisture.toFixed(1)}%` : "--%";
    $("soilBarFill").style.width = moistureKnown ? `${Math.max(0, Math.min(100, state.moisture))}%` : "0%";
    const soilTag = $("soilStatusTag");
    soilTag.textContent = !state.connected ? "Disconnected" : state.sensorFault ? "Fault" : "Live";
    soilTag.className = `kpi-sub${state.sensorFault ? " sub-danger" : ""}`;

    $("tempVal").textContent = state.temperature === null ? "-- °C" : `${state.temperature.toFixed(1)} °C`;
    $("humVal").textContent = state.humidity === null ? "--%" : `${state.humidity.toFixed(1)}%`;
    $("dhtStatusTag").textContent = !state.connected ? "Disconnected" : state.temperature === null ? "Unavailable" : "Live";
    $("humStatusTag").textContent = !state.connected ? "Disconnected" : state.humidity === null ? "Unavailable" : "Live";
    $("dhtStatusTag").className = `kpi-sub${state.sensorFault ? " sub-danger" : ""}`;
    $("humStatusTag").className = `kpi-sub${state.sensorFault ? " sub-danger" : ""}`;
    $("tempMin").textContent = state.tempMin === null ? "--" : state.tempMin.toFixed(1);
    $("tempMax").textContent = state.tempMax === null ? "--" : state.tempMax.toFixed(1);
    $("humMin").textContent = state.humMin === null ? "--" : state.humMin.toFixed(1);
    $("humMax").textContent = state.humMax === null ? "--" : state.humMax.toFixed(1);

    $("pumpStateVal").textContent = state.pump === null ? "--" : (state.pump ? "ON" : "OFF");
    $("pumpMode").textContent = state.autoMode === null ? "--" : (state.autoMode ? "AUTO" : "MANUAL");
    $("pumpRuntimeTag").textContent = state.connected ? "Live status" : "Unavailable";

    $("btnModeAuto").classList.toggle("active", state.autoMode === true);
    $("btnModeManual").classList.toggle("active", state.autoMode === false);
    $("btnModeAuto").disabled = !state.connected || state.busy || state.autoMode === true;
    $("btnModeManual").disabled = !state.connected || state.busy;
    $("btnPumpStart").disabled = !state.connected || state.busy || state.pump === true || state.emergencyStop;
    $("btnPumpStop").disabled = !state.connected || state.busy || state.pump !== true;

    const emergencyOn = state.connected && state.emergencyStop;
    const sensorOn = state.connected && state.sensorFault;
    $("ledRed").classList.toggle("on", emergencyOn);
    $("ledGreen").classList.toggle("on", state.connected && !emergencyOn && !sensorOn && state.pump === false);
    $("ledYellow").classList.toggle("on", sensorOn);
    $("ledRedText").textContent = emergencyOn ? "ACTIVE" : "OFF";
    $("ledGreenText").textContent = state.connected && !emergencyOn && !sensorOn && state.pump === false ? "READY" : "OFF";
    $("ledYellowText").textContent = sensorOn ? "FAULT" : "OFF";

    renderLcd();
    drawMoistureChart();
    drawEnvChart();
  }

  function setupCanvasHiDpi(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(260, Math.round(rect.width));
    const h = Math.max(180, Math.round(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }

  function drawGrid(ctx, pad, plotW, plotH, yMin, yMax, ticks, unit) {
    ctx.strokeStyle = "#e6ece8";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#64748b";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= ticks; i++) {
      const frac = i / ticks;
      const y = pad.t + plotH - frac * plotH;
      const val = yMin + frac * (yMax - yMin);
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(pad.l + plotW, y);
      ctx.stroke();
      ctx.fillText(`${Math.round(val)}${unit}`, pad.l - 6, y);
    }
  }

  function drawLineSeries(ctx, data, pad, plotW, plotH, yMin, yMax, color) {
    if (data.length < 2) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.lineJoin = "round";
    ctx.beginPath();
    data.forEach((value, index) => {
      const x = pad.l + (index / (MAX_HISTORY - 1)) * plotW;
      const fraction = (Math.max(yMin, Math.min(yMax, value)) - yMin) / (yMax - yMin);
      const y = pad.t + plotH - fraction * plotH;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }

  function drawMoistureChart() {
    const canvas = $("moistureChart");
    const { ctx, w, h } = setupCanvasHiDpi(canvas);
    const pad = { l: 42, r: 14, t: 12, b: 18 };
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    drawGrid(ctx, pad, plotW, plotH, 0, 100, 4, "%");
    drawLineSeries(ctx, state.moistureHist, pad, plotW, plotH, 0, 100, "#0284c7");
  }

  function drawEnvChart() {
    const canvas = $("envChart");
    const { ctx, w, h } = setupCanvasHiDpi(canvas);
    const pad = { l: 42, r: 14, t: 12, b: 18 };
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    drawGrid(ctx, pad, plotW, plotH, 0, 100, 4, "");
    drawLineSeries(ctx, state.tempHist, pad, plotW, plotH, 0, 100, "#dc2626");
    drawLineSeries(ctx, state.humHist, pad, plotW, plotH, 0, 100, "#16a34a");
  }

  function renderWaterLogs() {
    const tbody = $("waterTableBody");
    if (waterLogs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="muted center">No manual measurements recorded yet.</td></tr>';
    } else {
      tbody.innerHTML = waterLogs.map((entry, index) => `
        <tr>
          <td>${escapeHtml(entry.time)}</td>
          <td><strong>${escapeHtml(entry.regime)}</strong></td>
          <td>${entry.volumeMl} mL</td>
          <td>${escapeHtml(entry.notes || "—")}</td>
          <td><button class="del-btn" type="button" data-idx="${index}" title="Delete entry">✕</button></td>
        </tr>
      `).join("");
    }

    const baselineMl = waterLogs
      .filter((entry) => entry.regime === "BASELINE")
      .reduce((sum, entry) => sum + Number(entry.volumeMl || 0), 0);
    const smartMl = waterLogs
      .filter((entry) => entry.regime === "SMART")
      .reduce((sum, entry) => sum + Number(entry.volumeMl || 0), 0);
    $("effBaseline").textContent = `${baselineMl} mL`;
    $("effBaselineL").textContent = `${(baselineMl / 1000).toFixed(2)} L`;
    $("effSmart").textContent = `${smartMl} mL`;
    $("effSmartL").textContent = `${(smartMl / 1000).toFixed(2)} L`;
    if (baselineMl === 0) {
      $("effSavings").textContent = "N/A";
      $("effSavingsNote").textContent = "Add baseline entries";
    } else {
      const savings = ((baselineMl - smartMl) / baselineMl) * 100;
      $("effSavings").textContent = `${savings.toFixed(1)}%`;
      $("effSavingsNote").textContent = savings >= 0 ? "Water saved vs. baseline" : "Higher use than baseline";
    }
  }

  function renderEvents() {
    const tbody = $("eventTableBody");
    if (state.events.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" class="muted center">No events recorded yet.</td></tr>';
      return;
    }
    tbody.innerHTML = state.events.map((event) => `
      <tr>
        <td>${escapeHtml(event.time)}</td>
        <td><strong>${escapeHtml(event.type)}</strong></td>
        <td>${escapeHtml(event.message)}</td>
      </tr>
    `).join("");
  }

  function exportWaterCsv() {
    if (waterLogs.length === 0) {
      alert("No manual water log entries to export yet.");
      return;
    }
    const header = "time,regime,volume_ml,notes\n";
    const rows = waterLogs.map((entry) => {
      const notes = `"${String(entry.notes || "").replace(/"/g, '""')}"`;
      return `${entry.time},${entry.regime},${entry.volumeMl},${notes}`;
    }).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "agri_smart_manual_water_log.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  $("btnModeAuto").addEventListener("click", () => {
    runCommand(API_PATHS.autoMode, "Enabled AUTO irrigation mode.");
  });

  $("btnModeManual").addEventListener("click", () => {
    runCommand(API_PATHS.pumpOff, "Selected MANUAL mode and requested pump OFF.");
  });

  $("btnPumpStart").addEventListener("click", () => {
    runCommand(API_PATHS.pumpOn, "Requested pump ON.");
  });

  $("btnPumpStop").addEventListener("click", () => {
    runCommand(API_PATHS.pumpOff, "Requested pump OFF.");
  });

  $("waterForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const regime = $("waterRegime").value;
    const volumeMl = Number($("waterVolume").value);
    const notes = $("waterNotes").value.trim();
    if (!Number.isFinite(volumeMl) || volumeMl <= 0) return;
    waterLogs.unshift({ time: timeNow(), regime, volumeMl: Math.round(volumeMl), notes });
    saveJson(STORAGE_KEY_WATER, waterLogs);
    $("waterVolume").value = "";
    $("waterNotes").value = "";
    logEvent("WATER_LOG", `Logged ${Math.round(volumeMl)} mL (${regime}) from graduated measuring jug.`);
    renderWaterLogs();
  });

  $("waterTableBody").addEventListener("click", (event) => {
    const button = event.target.closest(".del-btn");
    if (!button) return;
    const index = Number(button.dataset.idx);
    if (!Number.isInteger(index)) return;
    waterLogs.splice(index, 1);
    saveJson(STORAGE_KEY_WATER, waterLogs);
    renderWaterLogs();
  });

  $("btnExportCsv").addEventListener("click", exportWaterCsv);
  $("btnClearLogs").addEventListener("click", () => {
    if (waterLogs.length === 0) return;
    waterLogs = [];
    saveJson(STORAGE_KEY_WATER, waterLogs);
    logEvent("WATER_LOG", "Cleared manual water consumption entries.");
    renderWaterLogs();
  });
  $("btnClearEvents").addEventListener("click", () => {
    state.events = [];
    renderEvents();
  });

  window.addEventListener("resize", () => {
    drawMoistureChart();
    drawEnvChart();
  });

  renderWaterLogs();
  renderEvents();
  render();
  logEvent("CONNECTION", `Connecting to ESP32 at ${API_BASE_URL}.`);
  pollStatus();
})();
