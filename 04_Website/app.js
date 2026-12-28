/*
 * AGRI SMART — Local SIMULATION Dashboard Preview (app.js)
 *
 * IMPORTANT DATA INTEGRITY NOTICE:
 *   This file drives a LOCAL SIMULATION ONLY for previewing UI, safety logic,
 *   charts, and manual graduated-jug water logging before Stage 6 API integration.
 *   ALL sensor readings produced here are SIMULATED — NEVER real hardware readings.
 *   In Stage 6, `simTick()` will be replaced by calls to the ESP32 REST API
 *   without ever mixing fake readings into hardware mode.
 *
 * Strictly adheres to Stage 2A approved hardware:
 *   - Capacitive Soil Moisture (GPIO34 / ADC1)
 *   - DHT22 Temperature & Humidity (GPIO4)
 *   - Relay -> 12V DC Mini Pump (GPIO26, COM->NO)
 *   - Two-pole NC Push-Button (NC1 cuts 12V, NC2 -> GPIO25 w/ 10k pull-up to 3.3V)
 *   - 16x2 I2C LCD (GPIO21 SDA / GPIO22 SCL)
 *   - 3 Status LEDs (PROPOSED: Red GPIO18, Green GPIO19, Yellow GPIO23)
 *   - Graduated measuring jug manual logging (NO flow/tank/ultrasonic/drainage/rain)
 */

(function () {
  "use strict";

  const STORAGE_KEY_CFG = "agri_smart_sim_cfg_v1";
  const STORAGE_KEY_WATER = "agri_smart_sim_water_v1";
  const MAX_HISTORY = 60;
  const MAX_EVENTS = 60;

  // --- Configurable initial defaults (calibrate on real soil in Stage 8) ---
  const defaultConfig = {
    startPct: 30,
    stopPct: 45,
    maxRuntimeSec: 60
  };

  let config = loadJson(STORAGE_KEY_CFG, defaultConfig);
  if (!isValidConfig(config)) config = { ...defaultConfig };

  let waterLogs = loadJson(STORAGE_KEY_WATER, []);
  if (!Array.isArray(waterLogs)) waterLogs = [];

  // --- Simulation State (CLEARLY ISOLATED FROM FUTURE HARDWARE MODE) ---
  const state = {
    mode: "AUTO",              // "AUTO" | "MANUAL"
    pumpOn: false,
    pumpRuntimeSec: 0,
    pumpCycles: 0,

    // Hardware safety inputs (simulated)
    estopPressed: false,       // 2NC push-button physically held/latched
    nc2WireBroken: false,      // Open wire on Pole 2 (GPIO25)
    estopLatched: false,       // Software latch — NEVER auto-clears on release!
    runtimeTimedOut: false,    // Forced stop when runtime >= maxRuntimeSec

    // Sensor faults (simulated)
    soilFault: false,
    dhtFault: false,

    // Simulated physical readings (NOT from hardware)
    moisturePct: 38,
    tempC: 26.4,
    humPct: 59.0,
    tempMin: 26.4,
    tempMax: 26.4,
    humMin: 59.0,
    humMax: 59.0,

    // Simulation playback
    paused: false,
    tickCounter: 0,
    simElapsedMs: 0,

    // History ring buffers for offline canvas charts
    moistureHist: [],
    tempHist: [],
    humHist: [],

    // Event log
    events: []
  };

  // Seed a small initial history so charts look alive immediately (labeled SIMULATION)
  for (let i = 0; i < 12; i++) {
    const m = 42 - i * 0.35;
    state.moistureHist.push(clamp(m, 0, 100));
    state.tempHist.push(26.2 + Math.sin(i * 0.5) * 0.35);
    state.humHist.push(59.5 + Math.cos(i * 0.4) * 1.1);
  }
  state.moisturePct = state.moistureHist[state.moistureHist.length - 1];

  // --- DOM Helpers ---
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
      // Ignore storage quota issues in restricted browser contexts
    }
  }

  function isValidConfig(c) {
    return (
      c &&
      Number.isFinite(Number(c.startPct)) &&
      Number.isFinite(Number(c.stopPct)) &&
      Number.isFinite(Number(c.maxRuntimeSec)) &&
      c.startPct >= 5 &&
      c.stopPct <= 95 &&
      c.stopPct > c.startPct &&
      c.maxRuntimeSec >= 5 &&
      c.maxRuntimeSec <= 300
    );
  }

  function clamp(val, min, max) {
    return Math.min(max, Math.max(min, val));
  }

  function timeNow() {
    return new Date().toLocaleTimeString([], { hour12: false });
  }

  function pad16(text) {
    const clean = String(text).slice(0, 16);
    return clean + " ".repeat(Math.max(0, 16 - clean.length));
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
    })[ch]);
  }

  function logEvent(type, message) {
    state.events.unshift({ time: timeNow(), type, message });
    if (state.events.length > MAX_EVENTS) state.events.pop();
    renderEvents();
  }

  // --- Safety & State Machine Evaluation (Matches 02_System_Architecture.md) ---
  function isGpio25High() {
    return state.estopPressed || state.nc2WireBroken;
  }

  function hasSensorFault() {
    return state.soilFault || state.dhtFault;
  }

  function getSystemState() {
    if (state.estopLatched) return "ESTOP_LATCHED";
    if (hasSensorFault()) return "FAULT_LOCKOUT";
    if (state.runtimeTimedOut) return "RUNTIME_TIMEOUT";
    if (state.pumpOn) return "IRRIGATING";
    if (state.moisturePct < config.startPct) return "LOW_MOISTURE_ATTENTION";
    return "IDLE_READY";
  }

  function setPump(nextOn, reason) {
    if (nextOn === state.pumpOn) return;
    if (nextOn) {
      if (state.estopLatched || isGpio25High()) {
        logEvent("ESTOP", "Pump start BLOCKED — Emergency STOP is active/latched.");
        return;
      }
      if (state.runtimeTimedOut) {
        logEvent("TIMEOUT", "Pump start BLOCKED — Clear runtime timeout first.");
        return;
      }
      if (hasSensorFault() && state.mode === "AUTO") {
        logEvent("FAULT", "AUTO pump start BLOCKED — Sensor fault active.");
        return;
      }
      state.pumpOn = true;
      state.pumpRuntimeSec = 0;
      state.pumpCycles++;
      logEvent("IRRIGATION", `Pump ON (${state.mode}) — ${reason}`);
    } else {
      state.pumpOn = false;
      logEvent("IRRIGATION", `Pump OFF — ${reason} (ran ${Math.round(state.pumpRuntimeSec)} s)`);
      state.pumpRuntimeSec = 0;
    }
  }

  function evaluateControl(dtSec) {
    // Priority 1: Two-pole NC push-button (NC2 GPIO25 HIGH = pressed or broken wire)
    if (isGpio25High()) {
      if (!state.estopLatched) {
        state.estopLatched = true;
        const why = state.estopPressed ? "2NC push-button pressed" : "Broken NC2 monitoring wire";
        logEvent("ESTOP", `EMERGENCY STOP LATCHED (${why}). NC1 cuts 12V; GPIO25 HIGH.`);
      }
      if (state.pumpOn) setPump(false, "Emergency STOP trip");
      return;
    }

    // Priority 2: Sensor fault lockout (stops pump & disables AUTO)
    if (hasSensorFault()) {
      if (state.pumpOn) {
        setPump(false, "Sensor fault lockout");
      }
      return;
    }

    // Priority 3: Max pump runtime protection (applies to BOTH AUTO and MANUAL)
    if (state.pumpOn) {
      state.pumpRuntimeSec += dtSec;
      if (state.pumpRuntimeSec >= config.maxRuntimeSec) {
        state.runtimeTimedOut = true;
        setPump(false, `Max runtime (${config.maxRuntimeSec} s) exceeded`);
        logEvent("TIMEOUT", `Pump force-stopped after reaching ${config.maxRuntimeSec} s limit.`);
        return;
      }
    }

    if (state.runtimeTimedOut) return;

    // Priority 4: AUTO hysteresis (< startPct -> ON, >= stopPct -> OFF, in-between -> HOLD)
    if (state.mode === "AUTO") {
      if (!state.pumpOn && state.moisturePct < config.startPct) {
        setPump(true, `Moisture ${state.moisturePct.toFixed(1)}% < ${config.startPct}%`);
      } else if (state.pumpOn && state.moisturePct >= config.stopPct) {
        setPump(false, `Target moisture ${state.moisturePct.toFixed(1)}% ≥ ${config.stopPct}%`);
      }
    }
  }

  // --- Simulation Physics Step (250 ms tick; clearly SIMULATED) ---
  function simStep(dtSec) {
    if (!state.paused) {
      state.simElapsedMs += dtSec * 1000;

      // Soil moisture drifts downward slowly when idle, rises when pump ON + NC1 available
      if (state.pumpOn && !state.estopPressed && !state.soilFault) {
        state.moisturePct = clamp(state.moisturePct + dtSec * 2.1, 0, 100);
      } else if (!state.soilFault) {
        state.moisturePct = clamp(state.moisturePct - dtSec * 0.25, 0, 100);
      }

      // Gentle simulated DHT22 ambient drift every ~2.5 s
      state.tickCounter++;
      if (!state.dhtFault && state.tickCounter % 10 === 0) {
        const wave = Math.sin(state.simElapsedMs / 18000);
        const jitterT = (Math.random() - 0.5) * 0.2;
        const jitterH = (Math.random() - 0.5) * 0.5;
        state.tempC = clamp(26.4 + wave * 1.1 + jitterT, 15, 45);
        state.humPct = clamp(59.0 - wave * 3.0 + jitterH, 25, 92);
        state.tempMin = Math.min(state.tempMin, state.tempC);
        state.tempMax = Math.max(state.tempMax, state.tempC);
        state.humMin = Math.min(state.humMin, state.humPct);
        state.humMax = Math.max(state.humMax, state.humPct);
      }

      // Record history roughly every 1 s (4 ticks)
      if (state.tickCounter % 4 === 0) {
        if (!state.soilFault) state.moistureHist.push(state.moisturePct);
        if (!state.dhtFault) {
          state.tempHist.push(state.tempC);
          state.humHist.push(state.humPct);
        }
        if (state.moistureHist.length > MAX_HISTORY) state.moistureHist.shift();
        if (state.tempHist.length > MAX_HISTORY) state.tempHist.shift();
        if (state.humHist.length > MAX_HISTORY) state.humHist.shift();
      }
    }

    evaluateControl(state.paused ? 0 : dtSec);
    render();
  }

  // --- LED Priority Logic (Matches 02_System_Architecture.md Section 5) ---
  function computeLeds(nowMs) {
    const sys = getSystemState();
    // Phase toggles aligned to documented frequencies:
    const blink4Hz = Math.floor(nowMs / 125) % 2 === 0; // 4 Hz fast blink (125 ms half-period)
    const blink2Hz = Math.floor(nowMs / 250) % 2 === 0; // 2 Hz fast blink (250 ms half-period)
    const blink1Hz = Math.floor(nowMs / 500) % 2 === 0; // 1 Hz slow blink (500 ms half-period)

    switch (sys) {
      case "ESTOP_LATCHED":
        return { r: blink4Hz, g: false, y: false, rt: "4 Hz BLINK", gt: "OFF", yt: "OFF" };
      case "FAULT_LOCKOUT":
        return { r: false, g: false, y: blink2Hz, rt: "OFF", gt: "OFF", yt: "2 Hz BLINK" };
      case "RUNTIME_TIMEOUT":
        return { r: blink1Hz, g: false, y: true, rt: "1 Hz BLINK", gt: "OFF", yt: "ON" };
      case "IRRIGATING": {
        const dryAttention = state.moisturePct < config.startPct;
        return { r: true, g: false, y: dryAttention, rt: "ON (PUMP)", gt: "OFF", yt: dryAttention ? "ON (<start)" : "OFF" };
      }
      case "LOW_MOISTURE_ATTENTION":
        return { r: false, g: false, y: true, rt: "OFF", gt: "OFF", yt: "ON (LOW M)" };
      default:
        return { r: false, g: true, y: false, rt: "OFF", gt: "ON (READY)", yt: "OFF" };
    }
  }

  // --- 16x2 LCD Rendering ---
  function renderLcd(sys) {
    let l1 = "AGRI SMART  SIM ";
    let l2 = "";

    const mStr = state.soilFault ? "ERR" : `${Math.round(state.moisturePct)}%`;
    const tStr = state.dhtFault ? "--" : `${Math.round(state.tempC)}C`;

    if (sys === "ESTOP_LATCHED") {
      l1 = "** E-STOP !! ** ";
      l2 = isGpio25High() ? "OPEN/WIRE FAULT " : "REARM REQUIRED  ";
    } else if (sys === "FAULT_LOCKOUT") {
      l1 = "SENSOR FAULT!   ";
      l2 = state.soilFault ? "CHECK SOIL GPIO " : "CHECK DHT22 GP4 ";
    } else if (sys === "RUNTIME_TIMEOUT") {
      l1 = "PUMP TIMEOUT!   ";
      l2 = `MAX ${config.maxRuntimeSec}s REACHED`;
    } else if (sys === "IRRIGATING") {
      l1 = `M:${mStr} PUMP:ON  `;
      l2 = `${state.mode} ${Math.round(state.pumpRuntimeSec)}/${config.maxRuntimeSec}s  `;
    } else {
      l1 = `M:${mStr} T:${tStr} ${state.mode}`;
      l2 = sys === "LOW_MOISTURE_ATTENTION" ? "LOW MOIST! ATTN " : "STATUS: READY   ";
    }

    $("lcdLine1").textContent = pad16(l1);
    $("lcdLine2").textContent = pad16(l2);
  }

  // --- Render UI ---
  function render() {
    const sys = getSystemState();
    const gpio25High = isGpio25High();

    // Header pills
    $("headerModePill").textContent = `MODE: ${state.mode}`;
    const statePill = $("headerStatePill");
    statePill.className = "pill pill-state";
    if (sys === "ESTOP_LATCHED") {
      statePill.textContent = "E-STOP LATCHED";
      statePill.classList.add("is-danger");
    } else if (sys === "FAULT_LOCKOUT") {
      statePill.textContent = "SENSOR FAULT";
      statePill.classList.add("is-danger");
    } else if (sys === "RUNTIME_TIMEOUT") {
      statePill.textContent = "RUNTIME TIMEOUT";
      statePill.classList.add("is-warn");
    } else if (sys === "IRRIGATING") {
      statePill.textContent = "IRRIGATING (ON)";
      statePill.classList.add("is-active");
    } else if (sys === "LOW_MOISTURE_ATTENTION") {
      statePill.textContent = "LOW MOISTURE";
      statePill.classList.add("is-warn");
    } else {
      statePill.textContent = "IDLE / READY";
    }

    // Top Alert Banner
    const alertBanner = $("alertBanner");
    const alertTitle = $("alertTitle");
    const alertDetail = $("alertDetail");
    alertBanner.className = "alert-banner";

    if (sys === "ESTOP_LATCHED") {
      alertBanner.classList.add("alert-danger");
      alertTitle.textContent = "EMERGENCY STOP LATCHED";
      alertDetail.textContent = state.estopPressed
        ? "Two-pole NC push-button is PRESSED. NC1 physically cuts 12V pump power; release button then click Deliberate Rearm."
        : state.nc2WireBroken
          ? "Broken NC2 monitoring wire simulated (GPIO25 HIGH). Restore wire then click Deliberate Rearm."
          : "Push-button was released (GPIO25 LOW), but latch remains ACTIVE — no automatic restart. Click Deliberate Rearm to clear.";
    } else if (sys === "FAULT_LOCKOUT") {
      alertBanner.classList.add("alert-danger");
      alertTitle.textContent = "Sensor Fault Lockout — AUTO Irrigation Disabled";
      alertDetail.textContent = [
        state.soilFault ? "Capacitive soil moisture sensor fault (GPIO34)." : "",
        state.dhtFault ? "DHT22 temperature/humidity fault (GPIO4)." : ""
      ].filter(Boolean).join(" ") + " Pump forced OFF until sensor readings recover.";
    } else if (sys === "RUNTIME_TIMEOUT") {
      alertBanner.classList.add("alert-warn");
      alertTitle.textContent = "Maximum Pump Runtime Exceeded";
      alertDetail.textContent = `Pump force-stopped at ${config.maxRuntimeSec} s limit to prevent flooding or dry-running. Click Clear Timeout after inspecting setup.`;
    } else if (sys === "IRRIGATING") {
      alertBanner.classList.add("alert-normal");
      alertTitle.textContent = `Irrigation Active (${state.mode} Mode)`;
      alertDetail.textContent = state.mode === "AUTO"
        ? `Watering until simulated soil moisture reaches ≥ ${config.stopPct}%.`
        : "Manual override running. Protected by Emergency STOP and maximum runtime limit.";
    } else if (sys === "LOW_MOISTURE_ATTENTION") {
      alertBanner.classList.add("alert-warn");
      alertTitle.textContent = "Low Soil Moisture — Attention Required";
      alertDetail.textContent = `Simulated moisture (${state.moisturePct.toFixed(1)}%) is below ${config.startPct}%. Switch to AUTO or start manually.`;
    } else {
      alertBanner.classList.add("alert-normal");
      alertTitle.textContent = "System Ready";
      alertDetail.textContent = "Operating normally inside local simulation mode. All safety interlocks armed.";
    }

    // KPI Cards
    $("lblThreshStart").textContent = config.startPct;
    $("lblThreshStop").textContent = config.stopPct;
    $("legendStart").textContent = config.startPct;
    $("legendStop").textContent = config.stopPct;

    const soilTag = $("soilStatusTag");
    if (state.soilFault) {
      $("soilPct").textContent = "FAULT";
      $("soilRaw").textContent = "ERR";
      $("soilBarFill").style.width = "0%";
      soilTag.textContent = "Fault";
      soilTag.className = "kpi-sub sub-danger";
    } else {
      const pct = state.moisturePct;
      $("soilPct").textContent = `${pct.toFixed(1)}%`;
      // Simulated inverse capacitive raw curve (ONLY for preview; real endpoints set in Stage 3/8!)
      const simRaw = Math.round(3100 - (pct / 100) * 1650);
      $("soilRaw").textContent = `${simRaw} (sim)`;
      $("soilBarFill").style.width = `${clamp(pct, 0, 100)}%`;
      if (pct < config.startPct) {
        soilTag.textContent = "Dry (< start)";
        soilTag.className = "kpi-sub sub-warn";
      } else if (pct >= config.stopPct) {
        soilTag.textContent = "Healthy";
        soilTag.className = "kpi-sub";
      } else {
        soilTag.textContent = "Hysteresis";
        soilTag.className = "kpi-sub sub-active";
      }
    }

    const band = $("hysteresisBand");
    band.style.left = `${config.startPct}%`;
    band.style.width = `${Math.max(0, config.stopPct - config.startPct)}%`;

    if (state.dhtFault) {
      $("tempVal").textContent = "NaN";
      $("humVal").textContent = "NaN";
      $("dhtStatusTag").textContent = "Fault";
      $("dhtStatusTag").className = "kpi-sub sub-danger";
      $("humStatusTag").textContent = "Fault";
      $("humStatusTag").className = "kpi-sub sub-danger";
    } else {
      $("tempVal").textContent = `${state.tempC.toFixed(1)} °C`;
      $("humVal").textContent = `${state.humPct.toFixed(1)}%`;
      $("dhtStatusTag").textContent = "Valid";
      $("dhtStatusTag").className = "kpi-sub";
      $("humStatusTag").textContent = "Valid";
      $("humStatusTag").className = "kpi-sub";
    }
    $("tempMin").textContent = state.tempMin.toFixed(1);
    $("tempMax").textContent = state.tempMax.toFixed(1);
    $("humMin").textContent = state.humMin.toFixed(1);
    $("humMax").textContent = state.humMax.toFixed(1);

    // Pump & Relay KPI
    $("pumpStateVal").textContent = state.pumpOn ? "ON" : "OFF";
    const rtTag = $("pumpRuntimeTag");
    rtTag.textContent = `${Math.round(state.pumpRuntimeSec)} s / ${config.maxRuntimeSec} s`;
    rtTag.className = state.pumpOn ? "kpi-sub sub-active" : (state.runtimeTimedOut ? "kpi-sub sub-warn" : "kpi-sub");
    $("cycleCount").textContent = state.pumpCycles;
    $("nc1PowerText").textContent = state.estopPressed ? "CUT (NC1 OPEN)" : "AVAILABLE";
    $("pumpNote").textContent = state.estopPressed
      ? "Physical NC1 contact open — pump supply disconnected."
      : "12V DC mini pump via isolated relay NO contacts.";

    // Controls
    $("btnModeAuto").classList.toggle("active", state.mode === "AUTO");
    $("btnModeManual").classList.toggle("active", state.mode === "MANUAL");
    $("btnPumpStart").disabled = state.estopLatched || gpio25High || state.runtimeTimedOut || state.pumpOn;
    $("btnPumpStop").disabled = !state.pumpOn;
    $("btnResetTimeout").hidden = !state.runtimeTimedOut;

    const g25 = $("gpio25Pill");
    g25.textContent = gpio25High ? "GPIO25: HIGH (UNSAFE)" : "GPIO25: LOW (OK)";
    g25.classList.toggle("is-high", gpio25High);

    const estopBtn = $("btnEstopToggle");
    estopBtn.textContent = state.estopPressed
      ? "Release 2NC Push-Button"
      : "Press 2NC Push-Button (STOP)";
    estopBtn.classList.toggle("is-pressed", state.estopPressed);

    $("btnRearm").disabled = !state.estopLatched || gpio25High;

    $("btnToggleWireBreak").classList.toggle("active", state.nc2WireBroken);
    $("btnToggleWireBreak").textContent = state.nc2WireBroken ? "Restore NC2 Wire" : "Break NC2 Wire";
    $("btnToggleSoilFault").classList.toggle("active", state.soilFault);
    $("btnToggleSoilFault").textContent = state.soilFault ? "Restore Soil Sensor" : "Soil Sensor Fault";
    $("btnToggleDhtFault").classList.toggle("active", state.dhtFault);
    $("btnToggleDhtFault").textContent = state.dhtFault ? "Restore DHT22" : "DHT22 Fault";

    $("btnSimPause").textContent = state.paused ? "Resume Sim Tick" : "Pause Sim Tick";
    $("btnSimPause").classList.toggle("active", state.paused);
    $("simMoistureSlider").value = Math.round(state.moisturePct);
    $("simSliderVal").textContent = `${Math.round(state.moisturePct)}%`;

    // LEDs
    const leds = computeLeds(performance.now());
    $("ledRed").classList.toggle("on", leds.r);
    $("ledGreen").classList.toggle("on", leds.g);
    $("ledYellow").classList.toggle("on", leds.y);
    $("ledRedText").textContent = leds.rt;
    $("ledGreenText").textContent = leds.gt;
    $("ledYellowText").textContent = leds.yt;

    // 16x2 LCD
    renderLcd(sys);

    // Charts
    drawMoistureChart();
    drawEnvChart();
  }

  // --- Pure Inline Canvas Charts (Zero CDN / ESP32-Friendly) ---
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
    data.forEach((v, i) => {
      const x = pad.l + (i / (MAX_HISTORY - 1)) * plotW;
      const frac = (clamp(v, yMin, yMax) - yMin) / (yMax - yMin);
      const y = pad.t + plotH - frac * plotH;
      if (i === 0) ctx.moveTo(x, y);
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

    // Shaded hysteresis band
    const yStart = pad.t + plotH - (config.startPct / 100) * plotH;
    const yStop = pad.t + plotH - (config.stopPct / 100) * plotH;
    ctx.fillStyle = "rgba(22, 163, 74, 0.14)";
    ctx.fillRect(pad.l, yStop, plotW, Math.max(0, yStart - yStop));

    drawGrid(ctx, pad, plotW, plotH, 0, 100, 4, "%");

    // Dashed threshold lines
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#15803d";
    ctx.beginPath();
    ctx.moveTo(pad.l, yStart);
    ctx.lineTo(pad.l + plotW, yStart);
    ctx.moveTo(pad.l, yStop);
    ctx.lineTo(pad.l + plotW, yStop);
    ctx.stroke();
    ctx.restore();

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

  // --- Manual Water Consumption Logging & Efficiency Calculator ---
  function renderWaterLogs() {
    const tbody = $("waterTableBody");
    if (waterLogs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" class="muted center">No manual measurements recorded yet.</td></tr>';
    } else {
      tbody.innerHTML = waterLogs.map((entry, idx) => `
        <tr>
          <td>${escapeHtml(entry.time)}</td>
          <td><strong>${escapeHtml(entry.regime)}</strong></td>
          <td>${entry.volumeMl} mL</td>
          <td>${escapeHtml(entry.notes || "—")}</td>
          <td><button class="del-btn" type="button" data-idx="${idx}" title="Delete entry">✕</button></td>
        </tr>
      `).join("");
    }

    const baseMl = waterLogs
      .filter((e) => e.regime === "BASELINE")
      .reduce((acc, e) => acc + Number(e.volumeMl || 0), 0);
    const smartMl = waterLogs
      .filter((e) => e.regime === "SMART")
      .reduce((acc, e) => acc + Number(e.volumeMl || 0), 0);

    $("effBaseline").textContent = `${baseMl} mL`;
    $("effBaselineL").textContent = `${(baseMl / 1000).toFixed(2)} L`;
    $("effSmart").textContent = `${smartMl} mL`;
    $("effSmartL").textContent = `${(smartMl / 1000).toFixed(2)} L`;

    if (baseMl === 0) {
      $("effSavings").textContent = "N/A";
      $("effSavingsNote").textContent = "Add baseline entries";
    } else {
      const savings = ((baseMl - smartMl) / baseMl) * 100;
      $("effSavings").textContent = `${savings.toFixed(1)}%`;
      $("effSavingsNote").textContent = savings >= 0
        ? "Water saved vs. baseline"
        : "Higher use than baseline";
    }
  }

  function renderEvents() {
    const tbody = $("eventTableBody");
    if (state.events.length === 0) {
      tbody.innerHTML = '<tr><td colspan="3" class="muted center">No events recorded yet.</td></tr>';
      return;
    }
    tbody.innerHTML = state.events.map((ev) => `
      <tr>
        <td>${escapeHtml(ev.time)}</td>
        <td><strong>${escapeHtml(ev.type)}</strong></td>
        <td>${escapeHtml(ev.message)}</td>
      </tr>
    `).join("");
  }

  function exportWaterCsv() {
    if (waterLogs.length === 0) {
      alert("No manual water log entries to export yet.");
      return;
    }
    const header = "time,regime,volume_ml,notes\n";
    const rows = waterLogs.map((e) => {
      const safeNotes = `"${String(e.notes || "").replace(/"/g, '""')}"`;
      return `${e.time},${e.regime},${e.volumeMl},${safeNotes}`;
    }).join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "agri_smart_manual_water_log_SIM_PREVIEW.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  // --- Wire Up UI Events ---
  $("btnModeAuto").addEventListener("click", () => {
    state.mode = "AUTO";
    logEvent("MODE", "Switched to AUTO hysteresis mode.");
    render();
  });

  $("btnModeManual").addEventListener("click", () => {
    state.mode = "MANUAL";
    logEvent("MODE", "Switched to MANUAL override mode.");
    render();
  });

  $("btnPumpStart").addEventListener("click", () => {
    if (state.estopLatched || isGpio25High() || state.runtimeTimedOut) return;
    if (hasSensorFault()) {
      logEvent("MANUAL", "Warning: sensor fault active — manual pump start permitted in sim only if safety clear.");
    }
    state.mode = "MANUAL";
    setPump(true, "Manual START requested from dashboard");
    render();
  });

  $("btnPumpStop").addEventListener("click", () => {
    setPump(false, "Manual STOP requested from dashboard");
    render();
  });

  $("btnResetTimeout").addEventListener("click", () => {
    state.runtimeTimedOut = false;
    state.pumpRuntimeSec = 0;
    logEvent("TIMEOUT", "Runtime timeout cleared by operator.");
    render();
  });

  $("btnEstopToggle").addEventListener("click", () => {
    state.estopPressed = !state.estopPressed;
    if (state.estopPressed) {
      state.estopLatched = true;
      setPump(false, "2NC push-button pressed (NC1 open, GPIO25 HIGH)");
      logEvent("ESTOP", "2NC push-button PRESSED — pump power cut & latch set.");
    } else {
      logEvent("ESTOP", "2NC push-button RELEASED — latch stays ACTIVE until deliberate rearm!");
    }
    render();
  });

  $("btnRearm").addEventListener("click", () => {
    if (isGpio25High()) {
      logEvent("ESTOP", "REARM REFUSED — GPIO25 is still HIGH (pressed or broken NC2 wire).");
      return;
    }
    if (!state.estopLatched) return;
    state.estopLatched = false;
    state.runtimeTimedOut = false;
    logEvent("ESTOP", "Deliberate operator REARM complete. System ready.");
    render();
  });

  $("btnToggleWireBreak").addEventListener("click", () => {
    state.nc2WireBroken = !state.nc2WireBroken;
    if (state.nc2WireBroken) {
      state.estopLatched = true;
      setPump(false, "Simulated broken NC2 wire");
      logEvent("ESTOP", "Simulated NC2 wire break -> GPIO25 HIGH -> E-STOP latched.");
    } else {
      logEvent("ESTOP", "Simulated NC2 wire restored (latch stays active until rearm).");
    }
    render();
  });

  $("btnToggleSoilFault").addEventListener("click", () => {
    state.soilFault = !state.soilFault;
    logEvent("FAULT", state.soilFault ? "Simulated soil sensor FAULT (GPIO34)." : "Soil sensor fault cleared.");
    if (state.soilFault && state.pumpOn) setPump(false, "Soil sensor fault");
    render();
  });

  $("btnToggleDhtFault").addEventListener("click", () => {
    state.dhtFault = !state.dhtFault;
    logEvent("FAULT", state.dhtFault ? "Simulated DHT22 FAULT (GPIO4)." : "DHT22 fault cleared.");
    if (state.dhtFault && state.pumpOn) setPump(false, "DHT22 sensor fault");
    render();
  });

  $("simMoistureSlider").addEventListener("input", (e) => {
    state.moisturePct = Number(e.target.value);
    $("simSliderVal").textContent = `${Math.round(state.moisturePct)}%`;
    render();
  });

  $("btnSimPause").addEventListener("click", () => {
    state.paused = !state.paused;
    logEvent("SIM", state.paused ? "Simulation physics paused." : "Simulation physics resumed.");
    render();
  });

  $("btnSimDryFast").addEventListener("click", () => {
    state.moisturePct = 22;
    state.soilFault = false;
    logEvent("SIM", "Simulated dry soil condition (22%).");
    render();
  });

  $("btnSimResetAll").addEventListener("click", () => {
    state.mode = "AUTO";
    state.pumpOn = false;
    state.pumpRuntimeSec = 0;
    state.estopPressed = false;
    state.nc2WireBroken = false;
    state.estopLatched = false;
    state.runtimeTimedOut = false;
    state.soilFault = false;
    state.dhtFault = false;
    state.moisturePct = 38;
    state.paused = false;
    logEvent("SIM", "Simulation state reset to normal IDLE (38% moisture).");
    render();
  });

  $("waterForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const regime = $("waterRegime").value;
    const volumeMl = Number($("waterVolume").value);
    const notes = $("waterNotes").value.trim();
    if (!Number.isFinite(volumeMl) || volumeMl <= 0) return;

    waterLogs.unshift({
      time: timeNow(),
      regime,
      volumeMl: Math.round(volumeMl),
      notes
    });
    saveJson(STORAGE_KEY_WATER, waterLogs);
    $("waterVolume").value = "";
    $("waterNotes").value = "";
    logEvent("WATER_LOG", `Logged ${Math.round(volumeMl)} mL (${regime}) from graduated measuring jug.`);
    renderWaterLogs();
  });

  $("waterTableBody").addEventListener("click", (e) => {
    const btn = e.target.closest(".del-btn");
    if (!btn) return;
    const idx = Number(btn.dataset.idx);
    if (!Number.isInteger(idx)) return;
    waterLogs.splice(idx, 1);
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

  $("configForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const startPct = Number($("cfgStart").value);
    const stopPct = Number($("cfgStop").value);
    const maxRuntimeSec = Number($("cfgMaxRun").value);
    const msg = $("cfgMsg");

    if (stopPct <= startPct) {
      msg.textContent = "Error: Stop threshold must be strictly greater than Start threshold.";
      msg.style.color = "#991b1b";
      return;
    }
    config = { startPct, stopPct, maxRuntimeSec };
    saveJson(STORAGE_KEY_CFG, config);
    msg.textContent = `Applied locally: start < ${startPct}%, stop ≥ ${stopPct}%, max runtime ${maxRuntimeSec} s.`;
    msg.style.color = "#166534";
    logEvent("CONFIG", `Updated thresholds: start < ${startPct}%, stop ≥ ${stopPct}%, max runtime ${maxRuntimeSec} s.`);
    render();
  });

  $("btnClearEvents").addEventListener("click", () => {
    state.events = [];
    renderEvents();
  });

  // Sync config inputs on load
  $("cfgStart").value = config.startPct;
  $("cfgStop").value = config.stopPct;
  $("cfgMaxRun").value = config.maxRuntimeSec;

  window.addEventListener("resize", () => {
    drawMoistureChart();
    drawEnvChart();
  });

  // Initial render & non-blocking simulation loop (250 ms = accurate 4 Hz / 2 Hz / 1 Hz LED preview)
  logEvent("SIM", "Local SIMULATION dashboard started (NO physical sensors connected).");
  renderWaterLogs();
  render();
  setInterval(() => simStep(0.25), 250);
})();
