# 01 — Project Overview & Requirements

**Project:** AGRI SMART  
**Full Title:** IoT-Based Smart Irrigation, Crop Monitoring and Water Efficiency Management System  
**Tagline:** *Smart Irrigation. Better Agriculture. Efficient Water Usage.*  
**Document Stage:** Stage 2A Revision (Aligned with Revised Hardware Baseline)  
**Last Updated:** 2026-12-28

---

## 1. Problem Statement

Conventional manual or timer-based irrigation frequently suffers from two opposite problems:

1. **Over-irrigation:** Watering on a fixed schedule regardless of actual soil moisture wastes scarce freshwater, leaches soil nutrients, and can harm root health.
2. **Under-irrigation:** Missed or delayed watering leads to moisture stress, stunted growth, and reduced crop yield.

Small community gardens and home growers rarely have access to affordable, transparent, safety-focused smart irrigation systems that let them *observe* real environmental conditions, *safely automate* watering, and *quantitatively verify* water savings without expensive flow sensors or cloud subscriptions.

---

## 2. Project Objectives

1. **Continuous Monitoring:** Measure soil moisture, ambient temperature, and relative humidity in real time using reliable, low-cost sensors interfaced with an ESP32 DevKit V1.
2. **Safe Automated Irrigation:** Automatically control a 12V DC mini water pump using configurable, soil-calibrated hysteresis thresholds (`< 30%` start, `>= 45%` stop initial defaults; maintain state between `30%` and `45%`) with sensor fault protection, maximum pump runtime limiting, and latched Emergency STOP safety via a two-pole NC push-button.
3. **Local Status & Control:** Provide immediate on-site visibility via three status LEDs (Red, Green, Yellow) and a 16x2 I2C LCD, plus full local monitoring/control via a responsive web dashboard hosted directly on the ESP32.
4. **Manual Water Efficiency Tracking:** Support manual recording of water volume measured with a graduated measuring jug and compute transparent water-saving efficiency against a baseline irrigation method.
5. **Maintainability & Transparency:** Organize hardware design, firmware, web UI, API contracts, calibration logs, experimental results, and final reporting in a clean, reproducible repository.

---

## 3. Project Scope

### 3.1 In-Scope Features
- Live soil moisture monitoring (calibrated percentage + raw diagnostic visibility)
- Ambient temperature and relative humidity monitoring (DHT22)
- Automatic irrigation with hysteresis (initial defaults: start `< 30%`, stop `>= 45%`, hold state `30%–45%`)
- Manual irrigation control from the web dashboard (must obey Emergency STOP and all hardware safety protections)
- Two-pole NC (2NC) emergency STOP push-button with independent physical pump power cutoff and latched software state
- Three status LEDs: Red (Pump ON / emergency alert pattern), Green (System ready / normal), Yellow (Low soil moisture / fault attention)
- 16x2 I2C LCD local status display
- ESP32-hosted responsive web dashboard (accessible from phone/laptop over local Wi-Fi, `AP + STA` fallback)
- Manual water consumption entry (`mL` / `L` from graduated measuring jug)
- Water-saving efficiency calculation comparing smart vs. baseline irrigation
- Sensor reading history and visual charts
- Irrigation event alerts and sensor fault alerts

### 3.2 Explicitly Excluded (Out of Scope)
To honor strict project constraints, the following **must not** be added to hardware, firmware, API, or UI:
- Water tank-level monitoring
- Ultrasonic sensors (e.g., HC-SR04)
- Drainage monitoring
- Water-flow sensors
- YF-S201 flow sensor
- Rain sensor or rain detection functionality *(removed in Stage 2A — do not replace with another sensor)*

---

## 4. Functional Requirements

| ID | Requirement | Verification Stage |
|---|---|---|
| **FR-01** | Read capacitive soil moisture via `GPIO34` (`ADC1`) and convert to calibrated `%` using configurable dry/wet calibration points. | Stages 3, 4, 8 |
| **FR-02** | Read temperature (`°C`) and relative humidity (`%`) from DHT22 via `GPIO4` respecting minimum sampling interval (`>= 2 s`). | Stages 3, 4 |
| **FR-03** | *(Removed in Stage 2A — rain detection removed; ID reserved to prevent renumbering confusion.)* | N/A |
| **FR-04** | Display concise, readable system state, moisture %, temp/humidity, pump status, and active faults/E-STOP on the 16x2 I2C LCD (`GPIO21`/`GPIO22`). | Stages 3, 4 |
| **FR-05** | Control relay (`GPIO26`) to drive the 12V DC pump safely in `AUTO` and `MANUAL` modes without unintended activation on boot/reset. | Stages 3, 4, 7 |
| **FR-06** | Execute automatic irrigation using configurable thresholds (initial: start `< 30%`, stop `>= 45%`, maintain previous state `30%–45%`) only when all safety conditions are satisfied. | Stages 4, 7, 8 |
| **FR-07** | *(Removed in Stage 2A — rain suspend removed; ID reserved.)* | N/A |
| **FR-08** | Detect invalid, NaN, out-of-range, disconnected, or stale sensor readings; stop the pump, disable `AUTO` irrigation, and raise a fault alert on LCD, LEDs, and dashboard. | Stages 4, 7 |
| **FR-09** | Monitor two-pole NC push-button `NC2` on `GPIO25` (`10 kΩ` pull-up to `3.3 V`: `LOW`=normal closed, `HIGH`=pressed/broken wire), immediately stop the pump in software (complementing physical `NC1` cutoff), and **latch** the emergency state until physically released AND explicitly reset by the operator. | Stages 2A, 3, 4, 7 |
| **FR-10** | Enforce configurable maximum continuous pump runtime protection (and optional cooldown/soak period) to prevent flooding or dry-running. | Stages 4, 7 |
| **FR-11** | Serve a responsive web dashboard directly from the ESP32 showing live readings, pump/mode status, active alerts, history charts, configuration controls, and manual water log entry. | Stages 5, 6 |
| **FR-12** | Record manual water consumption entries (date/time or session ID, mode/group, volume in `mL`/`L` measured with graduated jug, optional notes) and compute water-saving efficiency. | Stages 5, 6, 9 |
| **FR-13** | Drive three status LEDs (proposed: Red `GPIO18`, Green `GPIO19`, Yellow `GPIO23`) according to the priority strategy defined in [02_System_Architecture.md](02_System_Architecture.md), ensuring Emergency STOP and sensor faults are unmistakably distinct from normal ready operation. | Stages 3, 4, 7 |

---

## 5. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| **NFR-01** | **Safety** | Fail-safe design: two-pole NC push-button physically breaks pump power (via verified contacts or rated DC contactor if needed); relay defaults OFF during ESP32 boot/brownout/crash; all ESP32 GPIO inputs stay within `0–3.3 V`. |
| **NFR-02** | **Reliability** | Non-blocking firmware architecture (no long `delay()` loops that stall E-STOP/LED/web responsiveness); watchdog consideration; graceful handling of Wi-Fi dropouts without disrupting local control/safety. |
| **NFR-03** | **Data Integrity** | Zero fake/placeholder readings in actual hardware mode. Any simulation mode used in development must be explicitly isolated and visually marked `SIMULATION`. |
| **NFR-04** | **Usability** | Mobile-friendly, low-bandwidth web UI tailored to serve quickly from ESP32 flash storage; clear plain-language status, LED patterns, and alert messages for community users. |
| **NFR-05** | **Configurability** | Soil calibration values, moisture thresholds, and max pump runtime must be adjustable without rewriting core logic (persisted in non-volatile storage). |
| **NFR-06** | **Maintainability** | Clean modular code separation (sensors, safety interlocks, irrigation controller, LED manager, LCD UI, storage, web API) and complete documentation inside `AGRI_SMART/`. |

---

## 6. Water Efficiency Measurement Methodology

Because automated flow sensors are explicitly excluded, water consumption is tracked accurately through **manual graduated measuring jug measurements**:

1. Measure the exact volume of water supplied for each irrigation session or daily cycle using a graduated measuring jug (recorded in milliliters `mL` or liters `L`).
2. Compare two matched regimes during Stage 8–9 experiments:
   - **Baseline (Traditional/Manual or Fixed-Schedule):** \(V_{\text{baseline}}\)
   - **AGRI SMART (Sensor-Guided Automated Irrigation):** \(V_{\text{smart}}\)
3. Compute Water-Saving Efficiency:

$$\text{Water Savings (\%)} = \frac{V_{\text{baseline}} - V_{\text{smart}}}{V_{\text{baseline}}} \times 100$$

4. Log each measurement directly on the dashboard (and export/archive in `07_Experimental_Results/`) alongside ambient conditions and soil moisture responses so results are auditable and reproducible.

> Note: Handle edge cases clearly in the UI and analysis (e.g., if \(V_{\text{baseline}} = 0\), display `N/A` instead of division by zero; if \(V_{\text{smart}} > V_{\text{baseline}}\), display negative percentage accurately without clamping).

---

## 7. Data Integrity Policy (Hardware vs. Simulation)

| Mode | Source of Readings | Allowed Usage | Mandatory Labeling |
|---|---|---|---|
| **Hardware Mode** (Default / Production) | Live readings from physical ESP32 GPIO/I2C sensors only | Integration testing, calibration, field trials, live demos | `LIVE HARDWARE` |
| **Simulation Mode** (Optional, Dev Only) | Clearly separated test stub/generator (never compiled into default hardware mode) | Early UI/chart layout checks before sensors are wired | Prominent banner: `SIMULATION DATA — NOT FROM SENSORS` |

Sensor failures in Hardware Mode must **never** be masked by fallback dummy values; they must surface as `FAULT` / `INVALID` states, stop the pump, and inhibit automatic irrigation.
