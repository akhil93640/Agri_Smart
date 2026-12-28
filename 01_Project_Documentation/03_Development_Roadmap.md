# 03 — 10-Stage Development Roadmap

**Project:** AGRI SMART  
**Approach:** Disciplined, gated progression — **do not skip stages**; verify exit criteria before advancing.  
**Last Updated:** 2026-12-28

---

## Stage Overview

```mermaid
flowchart LR
    S1["Stage 1<br/>Architecture & Docs"] --> S2["Stage 2 / 2A<br/>Hardware Design & Revision"]
    S2 --> S3["Stage 3<br/>Component Tests"]
    S3 --> S4["Stage 4<br/>ESP32 Firmware"]
    S4 --> S5["Stage 5<br/>Web Dashboard"]
    S5 --> S6["Stage 6<br/>API Integration"]
    S6 --> S7["Stage 7<br/>System Integration Test"]
    S7 --> S8["Stage 8<br/>Calibration & Trials"]
    S8 --> S9["Stage 9<br/>Water Efficiency Analysis"]
    S9 --> S10["Stage 10<br/>Final Report & Demo"]
```

---

## Detailed Stage Breakdown

### Stage 1: Project Architecture and Documentation *(Completed — Revised in Stage 2A)*
- **Folder:** `01_Project_Documentation/`, root `README.md`
- **Objectives:** Establish folder organization, scope boundaries, requirements, architecture, safety logic, roadmap, and open technical decisions.
- **Exit Criteria / Gate:** Approved by user; documentation aligned with Stage 2A hardware revision.

---

### Stage 2 / 2A: Hardware Design, Wiring Diagrams, Revision and Component Verification *(Design Revision Complete — Pending Physical Verification & Approval)*
- **Folder:** `02_Hardware_Design/`
- **Objectives:** Complete hardware design reflecting revised confirmed hardware (no rain sensor, three status LEDs on proposed `GPIO18`/`19`/`23`, two-pole NC push-button E-STOP with DC contactor safety rule), power distribution, and 3.3V GPIO safety.
- **Deliverables:**
  - `01_Complete_Component_List.md` (23-item BOM separating Essential vs. Optional/Recommended; no invented specs)
  - `02_GPIO_and_Wiring_Table.md` (wire-by-wire mapping for revised 9-GPIO allocation)
  - `03_Power_Supply_Architecture.md` (separate 12V/5V architecture, current budget framework, grounding & LED/relay power notes)
  - `04_Emergency_STOP_Circuit.md` (two-pole NC push-button + DC rating check + rated DC contactor option + `GPIO25` fail-safe sense)
  - `05_Relay_and_Pump_Connection.md` (`COM`/`NO` switching, Types A–D, DC rating warning, flyback diode & contactor integration note)
  - `06_Sensor_Installation_Guide.md` (Soil, DHT22, 16x2 I2C LCD, status LED placement & plumbing/jug guide)
  - `07_Hardware_Assembly_Guide.md` (phased unpowered assembly procedure including LEDs & 2NC push-button)
  - `08_Hardware_Safety_Checklist.md` (pre-power-on multimeter, DC contact rating, LED resistor & sign-off checklist)
  - `09_Hardware_Wiring_Diagram.md` (revised Mermaid schematics, LED wiring, 2NC push-button & contactor fallback)
- **Exit Criteria / Gate:** Stage 2A design documentation reviewed and approved. **Physical gate before energizing in Stage 3:** inspect/measure all `COMPONENT SPECIFICATIONS TO VERIFY` items (especially pump current & 2NC push-button DC rating) and complete [08_Hardware_Safety_Checklist.md](../02_Hardware_Design/08_Hardware_Safety_Checklist.md).

---

### Stage 3: Individual Sensor, Indicator and Actuator Testing *(IN PROGRESS — Test Sketches & Docs Prepared; Physical Tests NOT TESTED)*
- **Folders:** `03_ESP32_Firmware/Component_Tests/` (Arduino IDE 2.x standalone sketches), `06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/`
- **Objectives:** Test every peripheral **individually** on real hardware before combining them.
- **Prepared Deliverables:**
  - `01_ESP32_Board_Test` (`ESP32` ID, USB serial, proposed GPIO check)
  - `02_Soil_Moisture_Test` (`GPIO34`: raw ADC + uncalibrated-first endpoint workflow)
  - `03_DHT22_Test` (`GPIO4`: temp/humidity + `NaN`/range fault checks)
  - `04_LCD_Test` (`04_I2C_Scanner` + `04_LCD_Display_Test` on `GPIO21`/`GPIO22`)
  - `05_LED_Test` (proposed `GPIO18`/`19`/`23`: individual, all-ON, sync & alert blink previews)
  - `06_Relay_Test` (`GPIO26`: NO PUMP — polarity, boot-OFF & `COM`↔`NO` continuity)
  - `07_ESTOP_Test` (`GPIO25`: `NC2` monitoring, broken-wire & software latch test)
  - `08_Pump_Test/README.md` (isolated fused `12 V` bench test — no ESP32 sketch)
  - Stage 3 test plan, procedures, `NOT TESTED` results sheet, troubleshooting & safety verification docs
- **Exit Criteria / Gate:** Actual physical test results recorded (`PASS` / resolved issues) with all unknown specs measured before proceeding to Stage 4.

---

### Stage 4: Complete ESP32 Firmware *(Pending)*
- **Folder:** `03_ESP32_Firmware/`
- **Objectives:** Implement modular, non-blocking production firmware in **Arduino IDE 2.x** integrating Soil, DHT22, LCD UI, 3-LED priority indication, safety interlocks, hysteresis state machine, NVS/LittleFS storage, and `AP + STA` Wi-Fi.
- **Deliverables:**
  - Structured Arduino IDE 2.x firmware project
  - Drivers for Soil, DHT22, LCD, 3 Status LEDs, Relay, and Two-Pole NC Push-Button
  - Safety interlock engine (latched E-STOP, sensor fault lockout, max runtime timeout, cooldown)
  - NVS persistence for thresholds/calibration & bounded history storage
  - Firmware architecture & flashing instructions
- **Exit Criteria / Gate:** Firmware compiles cleanly, runs stably without blocking delays, LCD & LED priority patterns update accurately, and serial/bench verification confirms every safety state transition.

---

### Stage 5: Website Dashboard Development *(Pending)*
- **Folder:** `04_Website/`
- **Objectives:** Build a clean, lightweight, responsive web dashboard optimized to be hosted directly from ESP32 flash (no internet CDN dependency).
- **Deliverables:**
  - Live telemetry cards (soil moisture %, temperature, humidity, pump/mode state, active indicator status)
  - Mode switcher (`AUTO` / `MANUAL`), manual pump controls, and E-STOP rearm/reset flow
  - Alert banner system (E-STOP, sensor fault, runtime timeout, low-moisture attention)
  - History charts (lightweight SVG/Canvas chart code suitable for ESP32 serving)
  - Settings page (soil thresholds, max runtime, calibration helper)
  - Manual water consumption log form (graduated jug `mL`/`L`) + efficiency calculator view
  - Strict `SIMULATION` banner if previewed offline with mock data before Stage 6
- **Exit Criteria / Gate:** Mobile & desktop responsive UI verified; total compressed asset size fits comfortably inside allocated ESP32 LittleFS partition.

---

### Stage 6: ESP32 and Website API Integration *(Pending)*
- **Folders:** `05_API_Integration/`, `03_ESP32_Firmware/`, `04_Website/`
- **Objectives:** Define and implement the formal JSON REST API connecting the ESP32 firmware to the embedded dashboard.
- **Deliverables:**
  - API specification (`05_API_Integration/`): endpoints, HTTP methods, request/response schemas, error codes, safety rejection messages
  - Static asset deployment into ESP32 LittleFS
  - Live end-to-end binding with **actual hardware readings** (simulation stub disabled in hardware mode)
  - CSV/JSON export for experimental logging
- **Exit Criteria / Gate:** Dashboard displays live sensor data directly from ESP32, commands execute safely with accurate feedback, and invalid/unsafe requests are rejected server-side.

---

### Stage 7: Hardware and Software Integration Testing *(Pending)*
- **Folder:** `06_Testing_and_Calibration/`
- **Objectives:** Validate the complete wired system + firmware + dashboard across normal, boundary, and fault scenarios.
- **Deliverables:**
  - Formal integration test plan & recorded pass/fail log covering:
    - Boot with 2NC push-button pressed vs. released
    - Auto start `< 30%`, hold state `30%–45%`, and auto stop `>= 45%`
    - LED priority verification (E-STOP vs. sensor fault vs. timeout vs. pumping vs. low-moisture attention vs. normal ready)
    - Sensor disconnection/fault lockout (soil, DHT22)
    - Physical E-STOP trip during active pump run + non-auto-restart latch & deliberate rearm verification
    - Broken `NC2` wire detection (`GPIO25 HIGH`)
    - Max pump runtime cutoff
    - Manual mode start/stop & safety interlock enforcement
    - Wi-Fi `AP + STA` fallback & power-cycle persistence
    - Manual water log persistence across reboot
- **Exit Criteria / Gate:** Zero critical safety defects; 100% pass rate on E-STOP, fault lockout, and max-runtime tests.

---

### Stage 8: Calibration and Real-World Irrigation Experiments *(Pending)*
- **Folders:** `06_Testing_and_Calibration/`, `07_Experimental_Results/`
- **Objectives:** Calibrate the capacitive soil moisture sensor using actual soil/water conditions, refine thresholds, and execute controlled baseline vs. AGRI SMART irrigation trials.
- **Deliverables:**
  - Two-point (and intermediate check) actual-soil moisture calibration record
  - Controlled trial datasets comparing baseline watering vs. AGRI SMART watering
  - Raw graduated measuring jug water-volume logs
  - Field observations (soil percolation delay, pump flow consistency, environmental factors)
- **Exit Criteria / Gate:** Calibrated thresholds committed and backed by logged experimental data across sufficient watering cycles.

---

### Stage 9: Water Efficiency Analysis *(Pending)*
- **Folder:** `07_Experimental_Results/`
- **Objectives:** Quantitatively evaluate AGRI SMART water savings, irrigation consistency, and crop/soil moisture stability using Stage 8 experimental data.
- **Deliverables:**
  - Calculation tables using `((V_baseline - V_smart) / V_baseline) * 100`
  - Visual charts/graphs (water volume comparison, soil moisture band adherence, temperature/humidity correlation)
  - Uncertainty/limitation notes (manual jug reading error, weather variability, sample size)
  - Objective findings & recommendations for future improvements
- **Exit Criteria / Gate:** Reproducible calculations and honest, evidence-backed conclusions ready for reporting.

---

### Stage 10: Final Documentation, Presentation and Demonstration Preparation *(Pending)*
- **Folder:** `08_Final_Report/`
- **Objectives:** Package the project cleanly for community presentation, academic/stakeholder review, and live demonstration.
- **Deliverables:**
  - Complete final project report (abstract, architecture, hardware, firmware, web dashboard, calibration, results, conclusion)
  - Presentation slide deck outline / slides
  - Live demo script & safety checklist (including E-STOP demonstration & fallback steps)
  - Updated master `README.md` reflecting completed status across all stages
  - Final photos/screenshots organized cleanly inside `08_Final_Report/`
- **Exit Criteria / Gate:** All deliverables complete, verified, and reproducible solely from the `AGRI_SMART/` folder.
