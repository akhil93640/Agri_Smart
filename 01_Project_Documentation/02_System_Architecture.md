# 02 — System Architecture & Control Design

**Project:** AGRI SMART  
**Document Stage:** Stage 2A Revision (Aligned with Revised Hardware Baseline — Physical Verification Pending)  
**Last Updated:** 2026-12-28

---

## 1. High-Level Layered Architecture

AGRI SMART follows a safety-first, layered embedded IoT architecture where **all critical safety and irrigation decisions execute locally on the ESP32** (edge autonomy) and physical safety overrides software at all times.

```mermaid
flowchart TB
    subgraph L1["Physical, Indication & Safety Layer"]
        SOIL["Capacitive Soil Moisture<br/>(AOUT → GPIO34 / ADC1)"]
        DHT["DHT22 Temp & Humidity<br/>(DATA → GPIO4)"]
        ESTOP["Two-Pole NC Push-Button (2NC)<br/>(NC1: 12V Power Cut + NC2: GPIO25 Sense)"]
        RELAY["Relay Module<br/>(GPIO26 → 12V Switching)"]
        PUMP["12V DC Mini Water Pump<br/>(Water Container → Tubing)"]
        JUG["Graduated Measuring Jug<br/>(Manual Water Measurement)"]
        LCD["16x2 I2C LCD<br/>(GPIO21 SDA / GPIO22 SCL)"]
        LEDS["3 Status LEDs (Proposed)<br/>Red: GPIO18 | Green: GPIO19 | Yellow: GPIO23"]
    end

    subgraph L2["ESP32 DevKit V1 — Edge Firmware Layer (Arduino IDE 2.x)"]
        DRV["Sensor & I/O Drivers<br/>(Filtering, Validation, Fault Flags)"]
        SAFE["Safety Interlock Manager<br/>(E-STOP Latch, Fault Lockout,<br/>Max Runtime)"]
        CTRL["Irrigation State Machine<br/>(AUTO / MANUAL / Hysteresis 30%–45%)"]
        IND["Status Indication Manager<br/>(LED Priority + 16x2 LCD Pages)"]
        STORE["Non-Volatile Storage<br/>(NVS Config + LittleFS History/Logs)"]
        API["Embedded Web & API Server<br/>(AP + STA Wi-Fi, HTTP REST)"]
    end

    subgraph L3["Presentation & Analytics Layer"]
        UI["ESP32-Hosted Responsive Dashboard<br/>(Live View, Controls, Alerts, Charts,<br/>Manual Water Entry, Efficiency Calc)"]
    end

    SOIL --> DRV
    DHT --> DRV
    ESTOP -- "NC2 Sense (3.3V safe)" --> SAFE
    ESTOP -. "NC1 Hardware Cut<br/>(bypasses ESP32)" .-> PUMP

    DRV --> SAFE
    DRV --> CTRL
    SAFE --> CTRL
    CTRL --> RELAY
    RELAY --> PUMP
    CTRL --> IND
    SAFE --> IND
    IND --> LCD
    IND --> LEDS

    DRV --> STORE
    CTRL --> STORE
    STORE <--> API
    CTRL <--> API
    SAFE --> API
    API <--> UI
    JUG -. "Manual Operator Entry" .-> UI
```

---

## 2. Final Proposed Hardware Interface Mapping

> **Status:** `GPIO18`, `GPIO19`, and `GPIO23` LED assignments are **proposed** until physically verified on the actual ESP32 DevKit V1 board.

| Subsystem | Component | ESP32 Pin | Interface | Key Architectural Constraint |
|---|---|---|---|---|
| Sensing | Capacitive Soil Moisture (`AOUT`) | `GPIO34` | `ADC1_CH6` (Analog In) | Input-only, no internal pull-up; **ADC1 stays usable when Wi-Fi is active**. Must not exceed `3.3 V`. |
| Sensing | DHT22 Temp & Humidity (`DATA`) | `GPIO4` | Single-wire Digital | Poll no faster than every 2 seconds. Confirm `3.3 V` pull-up resistor. |
| Actuation | Relay Module (`IN`) | `GPIO26` | Digital Output | Initialize to safe OFF state early in `setup()`. Confirm active-LOW vs active-HIGH & boot behavior. |
| Safety | Two-Pole NC Push-Button (`NC2`) | `GPIO25` | Digital Input | External `10 kΩ` pull-up to `3.3 V` (never feed `12 V` to `GPIO25`). `LOW` = closed/OK; `HIGH` = pressed or broken wire → E-STOP latch. |
| Local UI | 16x2 I2C LCD | `GPIO21` / `GPIO22` | I2C (`SDA` / `SCL`) | Default ESP32 Wire pins. Verify pull-ups are safe for `3.3 V` ESP32 logic (use bidirectional level shifter if `5 V`). Confirm address (`0x27`/`0x3F`). |
| Indication | Red LED *(proposed)* | `GPIO18` | Digital Output | Individual `220–330 Ω` series resistor. Pump ON (solid) / E-STOP (fast blink) / Timeout (slow blink). |
| Indication | Green LED *(proposed)* | `GPIO19` | Digital Output | Individual `220–330 Ω` series resistor. System ready & normal operation ONLY (OFF during faults/E-STOP/pumping). |
| Indication | Yellow LED *(proposed)* | `GPIO23` | Digital Output | Individual `220–330 Ω` series resistor. Low soil moisture / attention (solid) / Sensor fault (fast blink). |

**GPIO Conflict Check:** `GPIO34`, `GPIO4`, `GPIO26`, `GPIO25`, `GPIO21`, `GPIO22`, `GPIO18`, `GPIO19`, and `GPIO23` have zero conflicts with each other, Wi-Fi, UART0 (`GPIO1`/`GPIO3`), or ESP32 strapping pins (`GPIO0`, `GPIO2`, `GPIO5`, `GPIO12`, `GPIO15`). `GPIO18`/`19`/`23` are default VSPI pins, which are unused in this project.

---

## 3. Fail-Safe Emergency STOP Architecture (Two-Pole NC Push-Button)

A true Emergency STOP must **not** depend solely on ESP32 firmware running properly.

- **Primary (Hardware) Path — Pole 1 (`NC1`):** Connected in series with the **fused `+12 V DC` pump supply before Relay `COM`**. Pressing the button physically interrupts pump power even if firmware freezes or relay contacts weld shut. *(If the button's DC contact rating is insufficient for pump startup/stall current, use an appropriately rated DC contactor or safety switching arrangement controlled by `NC1` — see `02_Hardware_Design/04_Emergency_STOP_Circuit.md`.)*
- **Secondary (Monitoring & Latch) Path — Pole 2 (`NC2`):** Electrically isolated from `12 V`. Connects `GPIO25` to `GND_LOGIC`, with an external `10 kΩ` pull-up to `3.3 V` (plus backup `INPUT_PULLUP` in firmware).
  - **Normal (closed):** `GPIO25 = LOW (0 V)`.
  - **Pressed OR broken wire (open):** `GPIO25 = HIGH (3.3 V)` → firmware immediately commands relay OFF, sets `ESTOP_LATCHED = true`, triggers Red fast-blink LED + LCD/dashboard alert, and cancels any running `AUTO` or `MANUAL` cycle.
- **Deliberate Rearm / Reset Rule:** Releasing the push-button **must never** automatically restart the pump. Recovery requires **both**:
  1. Physical push-button released (`NC1` & `NC2` closed; `GPIO25` stable `LOW` past debounce), AND
  2. Explicit operator rearm/reset action (via dashboard).

---

## 4. Irrigation Control & Safety State Machine

Priority order (highest to lowest):
1. **Emergency STOP (Latched)** — overrides everything
2. **Sensor Fault Lockout** — stops pump, disables `AUTO`
3. **Max Pump Runtime Timeout** — force-stops pump to prevent flooding/dry-run
4. **Mode Control (`AUTO` Hysteresis `< 30%` / `>= 45%` vs `MANUAL` Request)**

*(Initial moisture thresholds `< 30%` and `>= 45%` require calibration with actual soil in Stage 8.)*

```mermaid
stateDiagram-v2
    [*] --> BOOT_CHECK

    BOOT_CHECK --> ESTOP_LATCHED : NC2 open (GPIO25 HIGH)
    BOOT_CHECK --> FAULT_LOCKOUT : Sensor invalid
    BOOT_CHECK --> IDLE : All checks OK

    IDLE --> AUTO_IRRIGATING : Mode=AUTO & Moisture < 30%\n& No Fault & Cooldown OK
    IDLE --> MANUAL_IRRIGATING : Manual START requested\n(Safety checks permit)
    IDLE --> FAULT_LOCKOUT : Sensor fault
    IDLE --> ESTOP_LATCHED : E-STOP triggered

    AUTO_IRRIGATING --> IDLE : Moisture >= 45% or Mode changed\nor Manual STOP
    AUTO_IRRIGATING --> FAULT_LOCKOUT : Sensor fault
    AUTO_IRRIGATING --> RUNTIME_TIMEOUT : Runtime >= MAX_RUNTIME
    AUTO_IRRIGATING --> ESTOP_LATCHED : E-STOP triggered

    MANUAL_IRRIGATING --> IDLE : Manual STOP requested
    MANUAL_IRRIGATING --> RUNTIME_TIMEOUT : Runtime >= MAX_RUNTIME
    MANUAL_IRRIGATING --> ESTOP_LATCHED : E-STOP triggered

    FAULT_LOCKOUT --> IDLE : Sensors valid & fault cleared
    FAULT_LOCKOUT --> ESTOP_LATCHED : E-STOP triggered

    RUNTIME_TIMEOUT --> IDLE : Operator reset / cooldown policy
    RUNTIME_TIMEOUT --> ESTOP_LATCHED : E-STOP triggered

    ESTOP_LATCHED --> IDLE : Push-button released (GPIO25 LOW)\nAND deliberate operator rearm/reset
```

> **Hysteresis Rule (`30%` to `45%`):** While soil moisture is between `30%` and `45%`, the controller **maintains the previous pump state** (if `AUTO_IRRIGATING`, keep pumping until `>= 45%`; if `IDLE`, stay OFF until `< 30%`).  
> **Manual Mode Safety:** `MANUAL` pump control **must obey** Emergency STOP, max pump runtime protection, and all hardware safety interlocks. (Policy for soil-sensor fault warning vs. blocking in Manual Mode is tracked as Decision **OD-05**.)

---

## 5. Status LED Priority & Indication Strategy

To guarantee **Emergency STOP** and **sensor faults** are **never** confused with normal ready operation, **Green LED (`GPIO19`) is strictly OFF** during E-STOP, faults, timeout, low-moisture attention, and active pumping.

| Priority | System State | Red LED (`GPIO18`) | Green LED (`GPIO19`) | Yellow LED (`GPIO23`) | Meaning for Operator |
|---|---|---|---|---|---|
| **1 (Highest)** | `ESTOP_LATCHED` | **Fast Blink (4 Hz / 250 ms)** | OFF | OFF | Emergency STOP active or `NC2` wire broken — pump cut & latched; rearm required |
| **2** | `FAULT_LOCKOUT` (Sensor Fault) | OFF | OFF | **Fast Blink (2 Hz / 500 ms)** | Soil or DHT22 fault — pump stopped, `AUTO` disabled |
| **3** | `RUNTIME_TIMEOUT` | **Slow Blink (1 Hz / 1 s)** | OFF | **ON (solid)** | Max pump runtime exceeded — pump force-stopped, check setup/water source |
| **4** | `IRRIGATING` (`AUTO` / `MANUAL`, pump ON) | **ON (solid)** | OFF | ON *(if moisture `< 30%`)* / OFF *(if `>= 30%`)* | Pump active / irrigation running |
| **5** | `LOW_MOISTURE_ATTENTION` (moisture `< 30%`, pump OFF) | OFF | OFF | **ON (solid)** | Soil dry — waiting (e.g., cooldown or `MANUAL` mode) |
| **6 (Lowest)** | `IDLE / SYSTEM READY` | OFF | **ON (solid)** | OFF | Normal operation; no faults, moisture healthy |
| *Startup* | `BOOT_CHECK` | Brief safe init | Brief safe init | Brief safe init | Hardware initialization (relay held OFF) |

> Blink timing must be implemented non-blockingly using `millis()` in Stage 4 so LED patterns never delay E-STOP monitoring or web responses.

---

## 6. Planned Firmware Module Structure (Implemented in Stage 4 — Arduino IDE 2.x)

- `config.h` — Pin definitions (verified before upload), initial thresholds (`30%` / `45%`), timing & blink constants
- `sensors` — ADC multi-sampling (`GPIO34`), calibration mapping, DHT22 polling (`GPIO4`), fault validation
- `safety` — Two-pole NC E-STOP monitoring (`GPIO25`) + latch, runtime watchdog, fault aggregator
- `irrigation` — Hysteresis state machine (`AUTO` / `MANUAL`), cooldown timer, safe relay driver (`GPIO26`)
- `indicators` — Non-blocking 3-LED priority controller (`GPIO18`/`19`/`23`) & 16x2 I2C LCD page rotation (`GPIO21`/`22`)
- `storage` — NVS (`Preferences`) for persistent config/calibration; LittleFS for history & manual water logs
- `web_server` — Embedded HTTP server (`AP + STA` fallback) serving static dashboard (`04_Website/`) & JSON REST API (`05_API_Integration/`)

---

## 7. Data Flow & Storage Strategy (Preliminary)

1. **Live Telemetry:** Soil sampled every 1–2 s with filtering; DHT22 every `>= 2 s`; E-STOP (`GPIO25`) monitored continuously with fast debounce.
2. **Historical Logs:** Downsampled snapshots (e.g., every 1–5 min) stored in a bounded RAM ring buffer and/or rotated LittleFS file.
3. **Manual Water Consumption Logs:** Stored persistently in LittleFS JSON/CSV format with timestamp (or session number + uptime when offline), regime tag (`SMART` vs `BASELINE`), measured volume (`mL`), and notes.
4. **Configuration & Calibration:** Persisted in ESP32 NVS (`Preferences`).
5. **Web Assets:** Self-contained static HTML/CSS/JS stored in LittleFS with zero external CDN dependency.

---

## 8. Key Design Risks & Architectural Mitigations

| Risk | Mitigation Built into Architecture |
|---|---|
| ESP32 ADC2 fails when Wi-Fi is active | Soil (`GPIO34`) is assigned to **ADC1**. |
| ESP32 crashes/hangs while pump is ON | Two-pole NC push-button (`NC1`) interrupts pump power independently (or via rated DC contactor if needed); relay uses `COM`/`NO`. |
| Push-button DC rating insufficient for pump startup/stall current | Mandatory physical DC rating check before wiring; DC contactor fallback defined in `02_Hardware_Design/04_Emergency_STOP_Circuit.md`. |
| 5V sensor/LCD output damages 3.3V ESP32 pins | Voltage-level audit + bidirectional I2C level shifter documented in Stage 2/2A. |
| Relay flyback spikes reset ESP32 | Separate `12 V` / `5 V` supplies, direct pump return, and reverse-biased flyback diode. |
| Sensor noise triggers rapid pump chatter | ADC multi-sampling, `30%`/`45%` hysteresis band, and optional post-irrigation cooldown. |
| No internet during community demo | Self-contained dashboard; `AP + STA` Wi-Fi fallback. |
| Fake data leaking into live readings | Strict separation between Hardware Mode and any optional dev-only Simulation Mode. |
