# 03 — Stage 3 Individual Component Test Results Record

**Project:** AGRI SMART  
**Stage:** Stage 3 — Individual Component Testing  
**Allowed Statuses:** `NOT TESTED` | `PASS` | `FAIL` | `NEEDS ATTENTION`  
**Last Updated:** 2026-12-28

> **Honesty Rule:** All tests start as **`NOT TESTED`**. Update statuses, readings, and remarks **only** after physically executing each test. Never fabricate readings.

---

## 1. Master Test Results Table

| Test ID | Component | Test performed | Expected result | Actual result | Status | Remarks |
|---|---|---|---|---|---|---|
| **T1.1** | ESP32 DevKit V1 | USB serial upload & startup banner (`01_ESP32_Board_Test.ino`) | Uploads cleanly; chip info & 5 s heartbeat printed at `115200` baud | *(record here)* | NOT TESTED | |
| **T1.2** | ESP32 DevKit V1 | Physical silkscreen verification of 9 proposed GPIOs (`34`, `4`, `26`, `25`, `21`, `22`, `18`, `19`, `23`) | All 9 pins present, accessible & unobstructed | *(record here)* | NOT TESTED | |
| **T2.1** | Capacitive Soil Moisture | Pre-connection multimeter `AOUT` voltage check (dry & wet) | `0 V <= AOUT <= 3.3 V` at all times | *(record V dry / V wet)* | NOT TESTED | |
| **T2.2** | Capacitive Soil Moisture | Raw ADC collection in dry air reference (`02_Soil_Moisture_Test.ino`) | Stable raw ADC values; low spread | *(record avg ADC / mV / spread)* | NOT TESTED | |
| **T2.3** | Capacitive Soil Moisture | Raw ADC collection in representative wet soil (up to white line only) | Distinct, stable shift from dry reading | *(record avg ADC / mV / spread)* | NOT TESTED | |
| **T2.4** | Capacitive Soil Moisture | Calibrated `%` verification using actual dry/wet endpoints | ~`0%` dry, ~`100%` wet, sensible midpoint | *(record here)* | NOT TESTED | |
| **T3.1** | DHT22 Sensor | Pin order & `3.3 V` pull-up resistor check | Confirmed pinout; `4.7–10 kΩ` pull-up present | *(record module type & pull-up)* | NOT TESTED | |
| **T3.2** | DHT22 Sensor | Temp (°C) & humidity (%) reading stability (`>= 10` reads) | Plausible steady values; minimal/zero failures | *(record °C / %RH / fail count)* | NOT TESTED | |
| **T3.3** | DHT22 Sensor | Breath responsiveness & disconnect fault detection | Humidity rises on breath; `DATA` unplug prints `INVALID (NaN/TIMEOUT)` | *(record here)* | NOT TESTED | |
| **T4.1** | 16x2 I2C LCD | Pre-connection `SDA`/`SCL` voltage check at `5 V` | Voltage measured; level shifter used if `~5 V` | *(record SDA V / SCL V / LS used)* | NOT TESTED | |
| **T4.2** | 16x2 I2C LCD | I2C scanner address discovery (`04_I2C_Scanner.ino`) | Single valid hex address found (e.g., `0x27` / `0x3F`) | *(record hex address)* | NOT TESTED | |
| **T4.3** | 16x2 I2C LCD | Backlight toggle & 2-line display test (`04_LCD_Display_Test.ino`) | Crisp text visible; backlight toggles every `4 s` | *(record contrast/text notes)* | NOT TESTED | |
| **T5.1** | Status LEDs (Red/Green/Yellow) | Individual resistor check (`220–330 Ω` each) & polarity | 3 separate resistors installed; correct orientation | *(record Ω values used)* | NOT TESTED | |
| **T5.2** | Status LEDs (`GPIO18`/`19`/`23`) | Individual ON, all ON, sync blink & alert blink previews (`05_LED_Test.ino`) | Each LED responds on its assigned pin with no conflict | *(record here)* | NOT TESTED | |
| **T6.1** | Relay Module (`GPIO26`) | Module inspection, coil voltage, DC rating & idle `IN` voltage check | `IN <= 3.3 V` safe; polarity & `JD-VCC` documented | *(record model / V / DC rating)* | NOT TESTED | |
| **T6.2** | Relay Module (`GPIO26`) | Boot/reset default OFF check (no pump connected) | Zero relay click ON during boot or reset | *(record here)* | NOT TESTED | |
| **T6.3** | Relay Module (`GPIO26`) | Interactive ON/OFF & `COM`↔`NO` continuity (`06_Relay_Test.ino`) | `0`: `OL` (open); `1`: `< 1 Ω` (closed) | *(record active-LOW/HIGH)* | NOT TESTED | |
| **T7.1** | 2NC Push-Button (Unpowered) | Continuity on `NC1` & `NC2` (released & pressed) | Both `< 1 Ω` released, `OL` pressed | *(record latching/momentary)* | NOT TESTED | |
| **T7.2** | 2NC Push-Button (Unpowered) | Inter-pole isolation check (`NC1` ↔ `NC2`) | `OL` in both released and pressed states | *(record resistance)* | NOT TESTED | |
| **T7.3** | 2NC Push-Button (Unpowered) | `NC1` DC contact rating vs. pump startup/stall current | Verified rating (or Topology B DC contactor selected) | *(record A @ V DC)* | NOT TESTED | |
| **T7.4** | 2NC Push-Button (`GPIO25`) | `NC2` monitoring, latch, refused reset while pressed & deliberate `RESET` | `LOW` OK, `HIGH` pressed; stays latched on release; resets only when `LOW` + `RESET` | *(record here)* | NOT TESTED | |
| **T7.5** | 2NC Push-Button (`GPIO25`) | Simulated broken `NC2` wire test | Reads `HIGH` and latches immediately | *(record here)* | NOT TESTED | |
| **T8.1** | 12V DC Mini Water Pump | Label/datasheet inspection (voltage, type, polarity, rated current) | Specs documented; submersible vs. inline confirmed | *(record model / type / A)* | NOT TESTED | |
| **T8.2** | 12V DC Mini Water Pump | Isolated fused `12 V` run test, flyback diode & leak check | Starts smoothly, no leaks, dry connections, no overheating | *(record V / running A / surge)* | NOT TESTED | |
| **T8.3** | 12V DC Mini Water Pump | Timed flow check with graduated measuring jug | Volume & elapsed time logged to calculate `mL/s` | *(record mL / s = mL/s)* | NOT TESTED | |

> **Important Note on `T7.4`/`T7.5`:** Passing `GPIO25` monitoring tests does **NOT** verify physical `NC1` `12 V` pump power cutoff! Physical cutoff under live pump load is verified only after `T7.3`, `T6.1`, and `T8.2` confirm safe DC switching ratings.

---

## 2. Recorded Component Specifications Sheet (Fill During Testing)

| Item | Field to Record | Actual Measured / Label Value |
|---|---|---|
| **ESP32 DevKit V1** | 30-pin / 38-pin, USB chip (`CP2102`/`CH340`), Chip Model | `__________________` |
| **Soil Moisture Sensor** | PCB rev, supply `V`, `RAW_DRY_ENDPOINT`, `RAW_WET_ENDPOINT` | `__________________` |
| **DHT22** | Bare 4-pin / 3-pin PCB, pull-up value (`kΩ`) | `__________________` |
| **16x2 I2C LCD** | `SDA`/`SCL` idle `V`, level shifter used (`Y/N`), hex address | `__________________` |
| **Status LEDs** | Actual `R_red`/`R_grn`/`R_yel` (`Ω`), proposed GPIOs confirmed (`Y/N`) | `__________________` |
| **Relay Module** | Model, coil `V`, DC contact rating, `Active-LOW`/`HIGH`, `JD-VCC` | `__________________` |
| **2NC Push-Button** | Part #, latching/momentary, `NC1` DC rating, Topology (`A`/`B`) | `__________________` |
| **12V DC Pump** | Model, submersible/inline, running `A`, startup `A`, `mL/s` | `__________________` |
| **12V / 5V PSUs** | Exact voltages (`V`), rated currents (`A`), fuse rating (`A` DC) | `__________________` |
| **Graduated Jug** | Max capacity (`mL`/`L`), smallest graduation (`mL`) | `__________________` |

---

## 3. Session Sign-Off
- **Tester Name:** `__________________`
- **Test Date(s):** `__________________`
- **Overall Stage 3 Status:** `IN PROGRESS (Awaiting Physical Test Results)`
