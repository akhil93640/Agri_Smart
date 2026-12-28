# 04_Website

**Status:** Early **Stage 5 Local `SIMULATION` Preview** Ready *(NOT Connected to Real ESP32 Hardware — API Integration Scheduled for Stage 6)*  
**Last Updated:** 2026-12-28

> **Data Integrity Notice:** This local dashboard runs purely in **SIMULATION MODE** with an unmistakable banner (`SIMULATION DATA — NOT FROM SENSORS`). Real ESP32 sensor readings will replace the simulation loop during **Stage 6: ESP32 and Website API Integration**.

---

## Run Locally on Your PC

From inside `04_Website/` (requires Node.js):

```powershell
node serve.js
```

Then open **http://127.0.0.1:8080** in your browser. Press `Ctrl+C` in the terminal to stop the server.

---

## Files in This Folder

| File | ESP32 LittleFS? | Purpose |
|---|---|---|
| [index.html](index.html) | Yes | Responsive, zero-CDN dashboard UI matching Stage 2A hardware |
| [styles.css](styles.css) | Yes | Clean light agritech stylesheet (mobile & desktop friendly) |
| [app.js](app.js) | Yes | Isolated simulation engine, safety state machine, 3-LED priority (`4/2/1 Hz`), 16×2 LCD mirror, inline `<canvas>` charts, config & manual graduated-jug water log + CSV export |
| [serve.js](serve.js) | **No (PC only)** | Zero-dependency local HTTP preview server binding to `127.0.0.1:8080` |

## What You Can Test in This Preview
- `AUTO` hysteresis (`< 30%` start, `>= 45%` stop, hold `30%–45%`) & `MANUAL` override
- Two-pole NC (`2NC`) push-button press/release, **latching behavior**, refused rearm while pressed, and **broken `NC2` wire** fault
- Soil (`GPIO34`) & DHT22 (`GPIO4`) sensor fault lockouts
- Maximum pump runtime timeout protection
- Priority-based virtual **Red (`GPIO18*`), Green (`GPIO19*`), Yellow (`GPIO23*`)** LEDs & **16×2 LCD** mirror
- Manual graduated measuring jug water log (`BASELINE` vs. `SMART`), water-saving efficiency calculator (`((V_baseline - V_smart) / V_baseline) × 100`), and CSV export

*(Strictly excludes tank-level, ultrasonic, drainage, flow/YF-S201, and rain sensors.)*
