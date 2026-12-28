# 01 — Stage 3 Individual Component Test Plan

**Project:** AGRI SMART  
**Stage:** Stage 3 — Individual Component Testing (`IN PROGRESS` — Tests Not Yet Executed)  
**Environment:** Arduino IDE 2.x | Serial Monitor: `115200` baud  
**Last Updated:** 2026-12-28

> **Important:** Do **not** assume any component works out of the box. Every test must be performed individually, with real readings and observations recorded in [03_Results_Record.md](03_Results_Record.md).

---

## 1. Objectives & Exit Criteria

**Objectives:**
1. Verify each sensor, indicator, display, safety switch, relay, and pump **independently** before building the complete system.
2. Collect actual hardware data required to finalize Stage 4 firmware parameters (soil dry/wet endpoints, I2C address, relay trigger polarity, 2NC push-button action & DC rating, pump running current & flow rate).
3. Validate `3.3 V` ESP32 safety boundaries before connecting all components together.

**Stage 3 Exit Criteria (Before Proceeding to Stage 4):**
- All mandatory tests in [03_Results_Record.md](03_Results_Record.md) physically executed and logged.
- Zero unresolved `FAIL` items on safety-critical components (ESP32, E-STOP `NC1`/`NC2`, relay boot-OFF, `3.3 V` GPIO limits, `12 V` pump fuse/diode).
- Unknown electrical specifications (`COMPONENT SPECIFICATIONS TO VERIFY`) filled in with actual measurements or datasheet labels.

---

## 2. Recommended Test Order (Low-Voltage First, `12 V` Pump Last!)

Perform tests strictly in this order so each step builds confidence safely:

| Order | Test ID Group | Component | Power Domain | Why This Order? |
|---|---|---|---|---|
| **1** | `T1` | **ESP32 DevKit V1** | USB `5 V` only | Confirms PC driver, Arduino IDE 2.x upload, serial monitor & board pins before wiring anything. |
| **2** | `T5` | **Three Status LEDs** *(proposed `GPIO18`/`19`/`23`)* | USB `5 V` / `3.3 V` logic | Lowest-risk output test; immediately confirms LED polarity, resistors & GPIO availability. |
| **3** | `T7A` | **2NC Push-Button (Unpowered Continuity & Rating)** | **Unpowered** | Multimeter checks `NC1`/`NC2`, isolation (`OL`), latching/momentary action & DC rating first! |
| **4** | `T7B` | **2NC Push-Button (`NC2` on `GPIO25`)** | USB `5 V` / `3.3 V` logic | Validates fail-safe `LOW`/`HIGH`, wire-break detection & software latch independently of `12 V`. |
| **5** | `T2` | **Capacitive Soil Moisture (`GPIO34`)** | USB `5 V` / `3.3 V` logic | Multimeter checks `AOUT <= 3.3 V` first, then collects real dry/wet raw ADC endpoints. |
| **6** | `T3` | **DHT22 (`GPIO4`)** | USB `5 V` / `3.3 V` logic | Validates temperature/humidity readings & fault detection (`NaN` on disconnect). |
| **7** | `T4A` → `T4B` | **16x2 I2C LCD (`GPIO21`/`GPIO22`)** | Logic `5 V` + verified `3.3 V` I2C | Checks pull-up voltage first (level shifter if `5 V`!), scans address, tests display & backlight. |
| **8** | `T6` | **Relay Module (`GPIO26`, NO PUMP!)** | Logic `5 V` *(no `12 V`!)* | Checks idle `IN <= 3.3 V`, active-LOW/HIGH polarity, boot-OFF behavior & `COM`↔`NO` continuity. |
| **9** | `T8` | **12V DC Water Pump (Isolated PSU)** | **Separate fused `12 V DC`** | Verifies label/rating, polarity, startup/running current, leaks & jug flow rate **without ESP32**. |

*(Note: After `T8`, do **NOT** wire the pump into the relay/`NC1` safety circuit until **both** relay DC rating and push-button DC rating [or DC contactor] are confirmed safe!)*

---

## 3. Required Arduino IDE 2.x Libraries

| Sketch | Library Name (Arduino Library Manager) | Author | Notes |
|---|---|---|---|
| `01_ESP32_Board_Test` | None (built-in) | — | Requires `esp32` board package by Espressif Systems |
| `02_Soil_Moisture_Test` | None (built-in) | — | Uses `analogRead` / `analogReadMilliVolts` |
| `03_DHT22_Test` | `DHT sensor library` + `Adafruit Unified Sensor` | Adafruit | Install both when prompted by Library Manager |
| `04_I2C_Scanner` | None (built-in `Wire`) | — | Run **before** `04_LCD_Display_Test` |
| `04_LCD_Display_Test` | `LiquidCrystal I2C` | Frank de Brabander | If using a fork with no `init()`, switch to `lcd.begin()` |
| `05_LED_Test` | None (built-in) | — | Uses `GPIO18`/`19`/`23` *(proposed)* |
| `06_Relay_Test` | None (built-in) | — | Interactive Serial commands (`1`/`0`/`s`) |
| `07_ESTOP_Test` | None (built-in) | — | Interactive Serial `RESET` command |

---

## 4. Scope Compliance Confirmation
- No rain sensor / `GPIO35` tests exist.
- No water tank-level, ultrasonic, drainage, flow, or YF-S201 sensor tests exist.
- No mushroom-head E-STOP is specified — all E-STOP tests target the **two-pole NC (`2NC`) push-button**.
- No full AGRI SMART firmware, web dashboard, or API integration code is included in Stage 3.
