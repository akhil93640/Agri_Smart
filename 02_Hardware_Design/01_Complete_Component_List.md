# 01 — Complete Component List (BOM)

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Revised Design Baseline (Physical Ownership, Inspection & Datasheet Verification Pending)  
**Last Updated:** 2026-12-28

> **Scope Compliance:** This BOM explicitly **excludes** water tank-level monitoring, ultrasonic sensors, drainage monitoring, water-flow sensors, the YF-S201 flow sensor, and **rain sensors / rain detection** *(removed in Stage 2A)*. Water volume is measured manually using the graduated measuring jug.

> **Ownership & Honesty Rule:** This document does **not** assume that any component is already owned, and electrical specifications that have not been physically inspected or read from a datasheet are marked **`TO VERIFY`**.

---

## 1. Essential Core Components

| # | Component | Qty | Role in System | Interface / Connections | Key Constraints | Status |
|---|---|---|---|---|---|---|
| 1 | **ESP32 DevKit V1** | 1 | Main microcontroller, safety interlocks, Wi-Fi (`AP + STA`), embedded web server | `3.3 V` logic; `5 V` power via USB or `VIN` | GPIOs are **NOT 5V-tolerant** (`3.3 V` max). Confirm 30-pin vs 38-pin silkscreen. | TO VERIFY |
| 2 | **Capacitive Soil Moisture Sensor** | 1 | Analog soil moisture sensing | `VCC`, `GND`, `AOUT → GPIO34` (`ADC1`) | Keep `AOUT <= 3.3 V`. Check PCB revision (e.g., v1.2/v2.0 regulator behavior). | TO VERIFY |
| 3 | **DHT22 (AM2302) Temp & Humidity Sensor** | 1 | Ambient temperature & relative humidity | `VCC (3.3 V)`, `GND`, `DATA → GPIO4` | Confirm bare 4-pin vs 3-pin PCB module (integrated pull-up). Poll `>= 2 s`. | TO VERIFY |
| 4 | **16x2 I2C LCD Display** | 1 | Local status, telemetry & alert display | `VCC`, `GND`, `SDA → GPIO21`, `SCL → GPIO22` | Most `PCF8574` backpacks use `5 V` + pull-ups to `5 V` — verify pull-up voltage! Confirm I2C address (`0x27`/`0x3F`). | TO VERIFY |
| 5 | **Relay Module** | 1 | Switches `12 V DC` pump under ESP32 control | `IN ← GPIO26`, `COM`/`NO` on pump `+12 V` | Verify coil voltage (`5 V` vs `3.3 V`), active-LOW/HIGH, optocoupler/`JD-VCC`, and **DC** contact rating vs pump startup current. | TO VERIFY |
| 6 | **12V DC Mini Water Pump** | 1 | Delivers irrigation water from container through tubing | `+12 V` (via Fuse → E-STOP `NC1` [or contactor] → Relay `NO`), `GND_12V` | Confirm submersible vs inline, rated current, **startup/stall current**, max head, and dry-run warning. | TO VERIFY |
| 7 | **Two-Pole NC (2NC) Push-Button** | 1 | Fail-safe emergency STOP (physical power cut + software latch sense) | **Pole 1 (`NC1`):** `+12 V` pump cutoff path<br>**Pole 2 (`NC2`):** `GPIO25` to `GND_LOGIC` | **Do NOT assume direct pump switching is safe!** Verify 2 isolated NC blocks, latching vs momentary action, and **DC contact rating >= pump startup/stall current**. | TO VERIFY |
| 8 | **Red LED** | 1 | Pump ON / irrigation active (and E-STOP / timeout blink patterns) | `GPIO18` *(proposed)* → `R_red` → Anode; Cathode → `GND_LOGIC` | Verify forward voltage (`V_f`) & polarity. | TO VERIFY |
| 9 | **Green LED** | 1 | System ready & operating normally | `GPIO19` *(proposed)* → `R_grn` → Anode; Cathode → `GND_LOGIC` | Verify forward voltage (`V_f`) & polarity. | TO VERIFY |
| 10 | **Yellow LED** | 1 | Low soil moisture / attention required (and sensor fault blink pattern) | `GPIO23` *(proposed)* → `R_yel` → Anode; Cathode → `GND_LOGIC` | Verify forward voltage (`V_f`) & polarity. | TO VERIFY |
| 11 | **Suitable 12V Pump Power Supply** | 1 | Dedicated `12 V DC` regulated supply for pump | `+12 V` / `GND_12V` domain | Size current rating **only after** verifying pump steady & startup current. | TO VERIFY |
| 12 | **Suitable 5V Logic / Relay Power Supply** | 1 | Dedicated regulated `5 V DC` supply for ESP32, LCD & 5V relay coil | `+5 V` / `GND_LOGIC` domain | Do not double-feed `VIN` + USB `5 V` unless diode-protected. | TO VERIFY |
| 13 | **LED Current-Limiting Resistors** | 3 | Individual current limit for Red, Green, Yellow LEDs | Typically **`220–330 Ω`** (1 per LED) | Final resistance selected from measured LED `V_f` and safe ESP32 GPIO current limit. | TO VERIFY |
| 14 | **Suitable Flyback Diode** | 1 | Clamps inductive turn-off voltage spike across pump | Reverse-biased across `Pump (+)` / `Pump (−)` | Cathode band to `Pump (+)`; select rating (`e.g. 1N4007` or Schottky) from actual pump current & `V_R >= 40 V`. | TO VERIFY |
| 15 | **DC Fuse and Fuse Holder** | 1 set | Overcurrent / short-circuit protection on `+12 V` pump line | Inline on `+12 V` immediately after `12 V` PSU output | Select **DC-rated** fuse after measuring pump running & startup current. | TO VERIFY |
| 16 | **10 kΩ Resistors** | 1+ | External fail-safe pull-up for `GPIO25` (`NC2`); optional divider/DHT22 pull-up | `GPIO25 → +3V3_LOGIC` (`10 kΩ`); keep spares | `4.7 kΩ–10 kΩ` also needed on DHT22 `DATA` if using bare 4-pin AM2302. | TO VERIFY |
| 17 | **Breadboard & Jumper Wires** | 1 set | Bench prototyping, Stage 3 testing & low-current logic wiring | Logic domain only (`3.3 V` / `5 V`) | **Never** route `12 V` pump current through breadboards or thin Dupont jumpers! | TO VERIFY |
| 18 | **Water Container** | 1 | Reservoir for irrigation pump | Mechanical only (**no sensors inside tank**) | Ensure stable base and splash separation from electronics. | TO VERIFY |
| 19 | **Suitable Water Tubing** | 1 set | Delivers water from pump outlet to target pot/soil bed | Pump outlet → irrigation delivery point | Confirm ID/OD fit to pump nozzle, kink resistance & anti-siphon outlet height. | TO VERIFY |
| 20 | **Graduated Measuring Jug** | 1 | Manual water volume measurement (`mL` / `L`) for efficiency trials | Manual operator reading → logged on website | Record total capacity & smallest graduation mark (e.g., `10 mL` / `20 mL`). | TO VERIFY |

---

## 2. Conditional, Optional & Recommended Components

*(Required only when physical inspection shows they are needed, or recommended for safe/durable construction.)*

| # | Component | Category | When Required / Purpose | Status |
|---|---|---|---|---|
| 21 | **Bidirectional I2C Logic Level Shifter** (4-ch, e.g., `BSS138`) | Conditional (Likely Required) | **Required** if 16x2 I2C LCD runs at `5 V` with pull-ups to `5 V` (protects `GPIO21`/`GPIO22` & meets `PCF8574` VIH = `3.5 V` at `5 V`). | TO VERIFY |
| 22 | **Project Enclosure** (splash-resistant + cable glands) | Recommended (Required before outdoor trials) | Shields ESP32, relay, LCD, LEDs, terminal blocks & splices from water spray, humidity, and accidental contact. | TO VERIFY |
| 23 | **Other Necessary Electrical Accessories** | Essential / Conditional (Spec-dependent) | See detailed breakdown below. | TO VERIFY |

### Breakdown of Item 23 (Electrical Accessories Based on Actual Specs)

| Sub-ID | Accessory | Condition / Purpose |
|---|---|---|
| A1 | **Appropriately Rated DC Contactor** *(or safety switching relay)* | **MANDATORY if** two-pole NC push-button `NC1` DC contact rating is insufficient for the 12V pump's startup/stall current (see [04_Emergency_STOP_Circuit.md](04_Emergency_STOP_Circuit.md)). |
| A2 | **Properly Gauge Insulated Wire (`12 V` pump run)** | Sized for actual pump current & run length; twisted pair to cut EMI. |
| A3 | **Screw Terminal Blocks, Ferrules, Heat-Shrink & Cable Ties** | Safe, strain-relieved joints on `12 V` pump, fuse, push-button, and diode wiring (no bare stray strands). |
| A4 | **Small Ceramic Capacitor (`100 nF`)** | Recommended on `GPIO25` to `GND_LOGIC` near ESP32 for EMI filtering on E-STOP sense wire. |
| A5 | **Precision Resistor Voltage Divider** (e.g., `10 kΩ / 15 kΩ`) | **Only if** capacitive soil sensor must be powered at `5 V` instead of `3.3 V` (scales `5.0 V → 3.0 V` for `GPIO34`). |
| A6 | **NPN Transistor Driver (`2N2222`/`BC547`) + `1 kΩ` Base Resistor** | **Only if** relay module trigger input is incompatible with direct `3.3 V` `GPIO26` control. |
| A7 | **Bulk Decoupling Capacitor** (`100–470 µF`, `>= 25 V`) | Optional on `12 V` rail if pump startup causes brief voltage sag. |
| A8 | **Digital Multimeter** *(tool)* | Required for Stages 2A & 3 continuity, pull-up voltage, sensor output & pump current checks. |

---

## 3. Software Development Tools (Confirmed Decision OD-01)

| Tool | Purpose |
|---|---|
| **Arduino IDE 2.x** | Initial firmware development, library management, serial monitor & flashing (Stages 3–4) |
| **ESP32 Board Package (Espressif)** | Core board support for ESP32 DevKit V1 (pin exact version in Stage 3/4) |

---

## 4. COMPONENT SPECIFICATIONS TO VERIFY

- [ ] **ESP32 DevKit V1:** 30-pin vs 38-pin variant, USB-UART IC (`CP2102` vs `CH340`), silkscreen verification of `GPIO34`, `GPIO4`, `GPIO26`, `GPIO25`, `GPIO21`, `GPIO22`, `GPIO18`, `GPIO19`, `GPIO23`, and `VIN`-vs-USB diode protection.
- [ ] **Capacitive Soil Moisture Sensor:** PCB revision (`v1.2`, `v2.0`, etc.), onboard regulator marking, edge sealing, and measured `AOUT` voltage at `3.3 V` (dry air vs damp reference).
- [ ] **DHT22 Sensor:** Bare 4-pin vs 3-pin PCB module, pin order, and onboard pull-up resistor value.
- [ ] **16x2 I2C LCD:** Backpack IC (`PCF8574` vs `PCF8574A`), `VCC` requirement, measured `SDA`/`SCL` pull-up voltage at `5 V` (unconnected to ESP32), and I2C address (`0x27`/`0x3F` via Stage 3 scanner).
- [ ] **Relay Module:** Model/marking, coil voltage (`5 V` vs `3.3 V`), **DC** contact rating, active-LOW vs active-HIGH trigger, `JD-VCC` jumper presence, and idle `IN` voltage.
- [ ] **12V DC Mini Water Pump:** Submersible vs inline, rated voltage, **running current (`A`)**, **startup/stall current (`A`)**, polarity, tubing ID/OD, and continuous-duty rating.
- [ ] **Two-Pole NC Push-Button:** Exact part number, confirmation of **2 independent NC blocks** (not `1 NO + 1 NC`), **latching vs. momentary** action, **DC contact voltage/current rating**, and inter-pole isolation (`OL`). *(Decide direct `NC1` vs. rated DC contactor!)*
- [ ] **Red, Green & Yellow LEDs:** Forward voltage (`V_f`), max rated current (`mA`), polarity, and final resistor selection (`220–330 Ω` typical).
- [ ] **Power Supplies (`12 V` & `5 V`):** Exact models, regulated output voltages, max currents (`A`), and safety labels.
- [ ] **Fuse & Holder:** DC voltage rating (`>= 24–32 V DC`), fuse type (fast vs slow-blow), and current rating (`A`) selected from actual pump data.
- [ ] **Graduated Measuring Jug & Container:** Capacity (`mL`/`L`), smallest graduation (`mL`), and tubing fit.
