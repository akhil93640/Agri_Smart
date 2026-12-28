# 04_Website

**Status:** Live ESP32 REST API dashboard

The dashboard reads real ESP32 values; it does not generate simulated sensor data. The browser water log remains local to the browser.

## Run Locally

From inside `04_Website/` (requires Node.js):

```powershell
node serve.js
```

Open **http://127.0.0.1:8080**. Press `Ctrl+C` in the terminal to stop the server. The browser must be able to reach the ESP32 on the same network, and the ESP32 API must allow CORS requests from the dashboard origin.

## ESP32 API

The API host is configured at the top of `app.js` in `ESP32_BASE_URL` (default: `http://10.155.122.243`).

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/status` | Read moisture, temperature, humidity, pump, auto mode, emergency stop, and sensor fault |
| GET | `/api/pump/on` | Request manual pump ON; displays ESP32 error responses such as HTTP 403 |
| GET | `/api/pump/off` | Request pump OFF and select manual mode |
| GET | `/api/mode/auto` | Enable automatic irrigation |

Status is polled every two seconds. A failed or timed-out request displays **Disconnected** and clears live readings instead of showing stale or simulated values. Temperature and humidity render as `--` when the ESP32 returns `null`. Emergency-stop and sensor-fault states are shown in the alert banner.

The dashboard cannot replace the physical emergency stop. The browser's LED and LCD panels are visual status previews only; they do not represent physical GPIO outputs.

## Files

| File | ESP32 LittleFS? | Purpose |
|---|---|---|
| [index.html](index.html) | Yes | Dashboard UI |
| [styles.css](styles.css) | Yes | Responsive dashboard styles |
| [app.js](app.js) | Yes | Live REST API polling and controls, charts, and browser-based water log with CSV export |
| [serve.js](serve.js) | **No (PC only)** | Zero-dependency local HTTP server bound to `127.0.0.1:8080` |

The water log is stored in browser local storage and supports `BASELINE` vs. `SMART` totals and efficiency calculations. This dashboard does not use flow, tank-level, ultrasonic, drainage, or rain sensors.
