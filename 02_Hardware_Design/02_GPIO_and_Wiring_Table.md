# 02 — GPIO Allocation & Complete Wiring Table

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Proposed Configuration (Physical Board & Wiring Verification Pending)  
**Last Updated:** 2026-12-28

> **Revision Note (Stage 2A):** The rain sensor (`GPIO35`) has been **completely removed** and is unassigned. Three status LEDs have been added on **proposed** pins `GPIO18` (Red), `GPIO19` (Green), and `GPIO23` (Yellow). Treat these LED assignments as proposed until physically verified on your actual ESP32 DevKit V1 board.

---

## 1. Final Proposed ESP32 GPIO Allocation Table

| Component | Module Pin | ESP32 GPIO | Function / ADC | Direction | Expected Voltage Range | Status | Engineering Notes |
|---|---|---|---|---|---|---|---|
| **Capacitive Soil Moisture Sensor** | `AOUT` | **GPIO34** | `ADC1_CH6` | Analog Input | `0 – 3.3 V` (max `3.3 V`) | Confirmed | Input-only, no internal pull-up; **Wi-Fi safe (`ADC1`)**. Never feed `5 V` directly. |
| **DHT22 Sensor** | `DATA` | **GPIO4** | Digital I/O | Bidirectional | `0 – 3.3 V` | Confirmed | Power from `3.3 V` so pull-up stays `3.3 V`. Add `4.7 kΩ–10 kΩ` pull-up if bare 4-pin sensor. |
| **Relay Module** | `IN` | **GPIO26** | Digital Output | Output | `0 – 3.3 V` | Confirmed | Verify active-LOW/HIGH & idle `IN <= 3.3 V`. Drive safe OFF state first in `setup()`. |
| **Two-Pole NC Push-Button (`NC2`)** | `NC2 Term A` | **GPIO25** | Digital Input | Input | `0 V` (OK) / `3.3 V` (STOP/OPEN) | Confirmed | External `10 kΩ` pull-up to `3.3 V` (`NC2 Term B → GND_LOGIC`). Broken wire reads `HIGH` (unsafe). |
| **16x2 I2C LCD** | `SDA` | **GPIO21** | I2C Data | Bidirectional | `0 – 3.3 V` (ESP32 side) | Confirmed | **Check LCD pull-up voltage!** Use bidirectional level shifter if LCD runs at `5 V`. |
| **16x2 I2C LCD** | `SCL` | **GPIO22** | I2C Clock | Output / Open-Drain | `0 – 3.3 V` (ESP32 side) | Confirmed | **Check LCD pull-up voltage!** Use bidirectional level shifter if LCD runs at `5 V`. |
| **Red LED** *(Pump ON / E-STOP Blink)* | Anode (`+`) via `R_red` | **GPIO18** | Digital Output | Output | `0 – 3.3 V` | **Proposed** | Individual **`220–330 Ω`** series resistor; Cathode (`−`) → `GND_LOGIC`. Verify on board. |
| **Green LED** *(System Ready)* | Anode (`+`) via `R_grn` | **GPIO19** | Digital Output | Output | `0 – 3.3 V` | **Proposed** | Individual **`220–330 Ω`** series resistor; Cathode (`−`) → `GND_LOGIC`. Verify on board. |
| **Yellow LED** *(Low Moisture / Fault)* | Anode (`+`) via `R_yel` | **GPIO23** | Digital Output | Output | `0 – 3.3 V` | **Proposed** | Individual **`220–330 Ω`** series resistor; Cathode (`−`) → `GND_LOGIC`. Verify on board. |

### GPIO Conflict & Board-Specific Verification Check
- **No conflicts** among the 9 assigned GPIOs (`GPIO34`, `GPIO4`, `GPIO26`, `GPIO25`, `GPIO21`, `GPIO22`, `GPIO18`, `GPIO19`, `GPIO23`).
- **No strapping pins used** (`GPIO0`, `GPIO2`, `GPIO5`, `GPIO12`, `GPIO15` remain untouched).
- **No UART0 flashing pins used** (`GPIO1`, `GPIO3` untouched).
- **No ADC2 pins used** — `GPIO34` uses `ADC1_CH6`, fully compatible with Wi-Fi `AP + STA`.
- **Note on `GPIO18`/`GPIO19`/`GPIO23`:** These are default hardware VSPI pins (`CLK`, `MISO`, `MOSI`). Because this project uses no SPI peripherals, they are safe general-purpose outputs — **verify physical availability and silkscreen labels** on your specific 30-pin or 38-pin ESP32 DevKit V1 board before wiring.
- **Unassigned / Removed:** `GPIO35` is unused *(rain sensor removed in Stage 2A)*. Zero pins are allocated to tank-level, ultrasonic, drainage, flow, or YF-S201 sensors.

---

## 2. Wire-by-Wire Connection Table

### 2.1 Logic & Sensor Subsystem (`3.3 V` / `5 V` Logic Domain)

| Wire ID | From | To | Voltage / Signal | Recommended Color | Safety / Design Note |
|---|---|---|---|---|---|
| `W-L01` | Logic 5V Supply `+5V` | ESP32 `VIN` / `5V` *(or USB)* | `+5 V DC` | Red | Do **not** power `VIN` and USB `5 V` simultaneously unless diode protection is verified. |
| `W-L02` | Logic 5V Supply `GND` | `GND_LOGIC` Star Bus | `0 V` | Black | Low-current logic reference bus. |
| `W-L03` | ESP32 `GND` | `GND_LOGIC` Star Bus | `0 V` | Black | Keep short and secure. |
| `W-L04` | ESP32 `3V3` | `+3V3_LOGIC` Bus | `+3.3 V DC` | Orange | Powers soil sensor*, DHT22, `GPIO25` pull-up & level shifter `LV`. |
| `W-S01` | `+3V3_LOGIC` Bus | Soil Sensor `VCC` | `+3.3 V DC` | Orange | *Only if verified compatible at `3.3 V`!* Otherwise `5 V` + divider on `AOUT`. |
| `W-S02` | `GND_LOGIC` Bus | Soil Sensor `GND` | `0 V` | Black | Return path for soil sensor. |
| `W-S03` | Soil Sensor `AOUT` | ESP32 **GPIO34** | Analog `0–3.3 V` | Yellow | Verify `AOUT <= 3.3 V` with multimeter before connecting! |
| `W-D01` | `+3V3_LOGIC` Bus | DHT22 `VCC` | `+3.3 V DC` | Orange | Keeps DHT22 logic strictly `3.3 V`. |
| `W-D02` | `GND_LOGIC` Bus | DHT22 `GND` | `0 V` | Black | Verify pin order on actual module! |
| `W-D03` | DHT22 `DATA` | ESP32 **GPIO4** | Digital `3.3 V` | Green | Confirm `4.7 kΩ–10 kΩ` pull-up to `+3V3_LOGIC`. |

### 2.2 Status LED Indicators *(Proposed Pins — Individual Resistors Mandatory)*

> Current formula for sizing resistor (`V_GPIO ≈ 3.3 V`, check actual LED `V_f`):  
> $$R = \frac{3.3\text{ V} - V_f}{I_{\text{LED}}}$$  
> Typical **`220–330 Ω`** keeps LED current comfortably low for ESP32 GPIOs (safe guideline: keep each pin well under `12 mA`).

| Wire ID | From | To | Signal | Safety / Design Note |
|---|---|---|---|---|
| `W-LED01` | ESP32 **GPIO18** *(proposed)* | `R_red` (`220–330 Ω`) Leg 1 → Leg 2 to **Red LED Anode (`+`)** | `3.3 V` Digital Out | Pump ON (solid) / E-STOP (fast blink) / Timeout (slow blink). |
| `W-LED02` | **Red LED Cathode (`−`, flat side)** | `GND_LOGIC` Bus | `0 V` | Never omit series resistor! |
| `W-LED03` | ESP32 **GPIO19** *(proposed)* | `R_grn` (`220–330 Ω`) Leg 1 → Leg 2 to **Green LED Anode (`+`)** | `3.3 V` Digital Out | System ready & normal operation ONLY. |
| `W-LED04` | **Green LED Cathode (`−`, flat side)** | `GND_LOGIC` Bus | `0 V` | Never omit series resistor! |
| `W-LED05` | ESP32 **GPIO23** *(proposed)* | `R_yel` (`220–330 Ω`) Leg 1 → Leg 2 to **Yellow LED Anode (`+`)** | `3.3 V` Digital Out | Low soil moisture / attention (solid) / Sensor fault (fast blink). |
| `W-LED06` | **Yellow LED Cathode (`−`, flat side)** | `GND_LOGIC` Bus | `0 V` | Never omit series resistor! |

### 2.3 Local Display — 16x2 I2C LCD (With Recommended Level Shifter)

| Wire ID | From | To | Voltage / Signal | Safety / Design Note |
|---|---|---|---|---|
| `W-I01` | `+5V_LOGIC` Bus | LCD Backpack `VCC` | `+5 V DC` | Confirm LCD supply requirement. |
| `W-I02` | `GND_LOGIC` Bus | LCD Backpack `GND` | `0 V` | Shared logic ground. |
| `W-I03` | ESP32 **GPIO21** (`SDA`) | Level Shifter `LV1` | `3.3 V` I2C Data | ESP32-safe side (`LV` = `+3V3_LOGIC`). |
| `W-I04` | ESP32 **GPIO22** (`SCL`) | Level Shifter `LV2` | `3.3 V` I2C Clock | ESP32-safe side (`LV` = `+3V3_LOGIC`). |
| `W-I05` | `+3V3_LOGIC` Bus | Level Shifter `LV` | `+3.3 V DC` | Low-voltage reference. |
| `W-I06` | `+5V_LOGIC` Bus | Level Shifter `HV` | `+5 V DC` | High-voltage reference. |
| `W-I07` | `GND_LOGIC` Bus | Level Shifter `GND` | `0 V` | Ground reference. |
| `W-I08` | Level Shifter `HV1` | LCD Backpack `SDA` | `5 V` I2C Data | High-voltage LCD side. |
| `W-I09` | Level Shifter `HV2` | LCD Backpack `SCL` | `5 V` I2C Clock | High-voltage LCD side. |

*(Direct LCD wiring without a level shifter is permitted **only** if multimeter tests prove `SDA`/`SCL` idle voltage never exceeds `3.3 V`.)*

### 2.4 Two-Pole NC Push-Button — Pole 2 (`NC2`, Low-Voltage Sense Only)

| Wire ID | From | To | Voltage / Signal | Safety / Design Note |
|---|---|---|---|---|
| `W-E01` | `+3V3_LOGIC` Bus | `R1` (`10 kΩ`) Leg 1 | `+3.3 V DC` | External pull-up for noise immunity & wire-break detection. |
| `W-E02` | `R1` (`10 kΩ`) Leg 2 | Junction → ESP32 **GPIO25** & Push-Button `NC2 Term A` | `0 V` (closed/OK) / `3.3 V` (open/fault) | Optional `100 nF` ceramic cap from junction to `GND_LOGIC`. |
| `W-E03` | Push-Button `NC2 Term B` | `GND_LOGIC` Bus | `0 V` | **Electrically isolated from Pole 1 (`12 V`)!** |

### 2.5 Relay Control Input (ESP32 → Relay Module)

| Wire ID | From | To | Voltage / Signal | Safety / Design Note |
|---|---|---|---|---|
| `W-K01` | ESP32 **GPIO26** | Relay Module `IN` *(or NPN driver if needed)* | `0–3.3 V` Digital Out | Verify `IN <= 3.3 V` safe before connecting! |
| `W-K02` | `+5V_LOGIC` *(or `+3V3` if 3.3V coil)* | Relay `VCC` / `JD-VCC` | Per verified module spec | **Do NOT power a 5V coil from ESP32 `3V3`.** |
| `W-K03` | `GND_LOGIC` Bus | Relay `GND` | `0 V` | See [05_Relay_and_Pump_Connection.md](05_Relay_and_Pump_Connection.md) for `JD-VCC` optocoupled mode. |

### 2.6 High-Current `12 V` Pump Power Circuit (`12 V DC` Domain)

> **Critical:** `W-P02`–`W-P03` assumes `NC1` DC contact rating is verified **>= pump startup/stall current**. If insufficient, `NC1` must instead interrupt the coil power of a **suitably rated DC contactor** placed in this exact series cutoff position (see [04_Emergency_STOP_Circuit.md](04_Emergency_STOP_Circuit.md)).

| Wire ID | From | To | Voltage / Current | Safety / Design Note |
|---|---|---|---|---|
| `W-P01` | 12V Pump PSU `+12V` | Inline **DC Fuse Holder** Input | `+12 V DC` | Mount fuse close to PSU `+12V`. Size after measuring pump current. |
| `W-P02` | Inline **DC Fuse Holder** Output | Push-Button **Pole 1 (`NC1`)** Term A *(or Contactor Input)* | `+12 V DC` fused | Physically cuts power **before** Relay `COM`. |
| `W-P03` | Push-Button **Pole 1 (`NC1`)** Term B *(or Contactor Output)* | Relay **`COM`** terminal | `+12 V DC` fused, E-STOP switched | Confirm contact DC rating >= pump startup/stall current! |
| `W-P04` | Relay **`NO`** terminal | Pump **`+`** terminal | `+12 V DC` switched | **Use `NO`, NOT `NC`**, so pump stays OFF when relay is de-energized. |
| `W-P05` | Pump **`−`** terminal | 12V Pump PSU **`GND` (`−`)** | `0 V` (`GND_12V` return) | Direct twisted-pair return — **never** through breadboard or ESP32 `GND`! |
| `W-P06` | **Flyback Diode** Cathode (band end) | Pump **`+`** terminal | Reverse-biased clamp | Mount at dry junction outside water container. |
| `W-P07` | **Flyback Diode** Anode | Pump **`−`** terminal | Reverse-biased clamp | Reversed diode creates a direct short across `12 V`! |

---

## 3. COMPONENT SPECIFICATIONS TO VERIFY

- [ ] Confirm actual ESP32 DevKit V1 silkscreen includes accessible `GPIO34`, `GPIO4`, `GPIO26`, `GPIO25`, `GPIO21`, `GPIO22`, **`GPIO18`, `GPIO19`, `GPIO23`**, `3V3`, `VIN`, `GND`.
- [ ] Confirm measured `AOUT` voltage of capacitive soil sensor (`3.3 V` vs `5 V` + divider).
- [ ] Confirm DHT22 pin order and pull-up resistor value.
- [ ] Confirm LCD backpack `SDA`/`SCL` pull-up voltage (decide direct vs level shifter).
- [ ] Confirm Relay `IN` idle voltage (`<= 3.3 V`) and trigger polarity.
- [ ] Confirm LED forward voltages (`V_f`) and exact resistors used (`220–330 Ω`).
- [ ] Confirm two-pole NC push-button terminal markings, inter-pole isolation (`OL`), and DC contact rating (direct `NC1` vs rated DC contactor).
