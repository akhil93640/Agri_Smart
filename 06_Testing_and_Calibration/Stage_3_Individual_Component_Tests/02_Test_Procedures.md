# 02 — Stage 3 Step-by-Step Test Procedures

**Project:** AGRI SMART  
**IDE:** Arduino IDE 2.x | **Board:** `DOIT ESP32 DEVKIT V1` (or `ESP32 Dev Module`) | **Baud Rate:** `115200`  
**Last Updated:** 2026-12-28

> **Before Starting:** Review [05_Safety_Verification.md](05_Safety_Verification.md). Record all actual observations and measurements in [03_Results_Record.md](03_Results_Record.md). **Example outputs below are examples ONLY — not actual test results.**

---

## How to Upload Any Sketch in Arduino IDE 2.x
1. Open the `.ino` file inside its matching folder under `03_ESP32_Firmware/Component_Tests/`.
2. Select **Tools → Board → esp32 → DOIT ESP32 DEVKIT V1** (or `ESP32 Dev Module`).
3. Select the correct **COM port** under **Tools → Port**.
4. Click **Upload**. *(If stuck on `Connecting...`, hold the ESP32 **BOOT** button for 1–2 seconds until upload starts.)*
5. Open **Tools → Serial Monitor**, set baud rate to **`115200`**, and press the ESP32 **EN/RST** button if needed to catch the startup banner.

---

## Procedure 1 — ESP32 Board & Serial (`01_ESP32_Board_Test.ino`)
**Power Domain:** USB `5 V` ONLY (no external wiring attached).
1. Disconnect all external wires from the ESP32.
2. Connect ESP32 to PC with a **USB data cable** (not charge-only).
3. Upload `01_ESP32_Board_Test.ino` and open Serial Monitor (`115200`).
4. Confirm startup banner, chip model/revision, flash size, free heap, and heartbeat every `5 s`.
5. Visually check that every printed GPIO (`34`, `4`, `26`, `25`, `21`, `22`, proposed `18`, `19`, `23`) exists on your board silkscreen.
6. Record board variant (30-pin vs 38-pin) and USB chip (`CP2102` vs `CH340`) in `03_Results_Record.md`.

---

## Procedure 2 — Capacitive Soil Moisture Sensor (`02_Soil_Moisture_Test.ino`)
**Power Domain:** Low-voltage logic (`3.3 V` recommended) — **no `12 V` pump connected**.
1. **Multimeter voltage check FIRST:** Power sensor `VCC` at `3.3 V` (`GND` to `GND`), leaving `AOUT` **disconnected**. Measure `AOUT` to `GND` in dry air AND dipping blade (up to white line only!) in damp cloth/wet soil.
   - If `AOUT <= 3.3 V` everywhere: proceed directly to `GPIO34`.
   - If sensor fails to work at `3.3 V` and requires `5 V`: **STOP** — add a `10 kΩ / 15 kΩ` voltage divider before connecting `GPIO34`!
2. Connect `AOUT → GPIO34`. Upload `02_Soil_Moisture_Test.ino` (leave `IS_CALIBRATED = false`).
3. **Dry air reference:** Hold sensor dry in open air; wait ~15 s; record 10 steady readings (`avg ADC`, `spread`, `mV`).
4. **Dry soil check (optional preview):** Record in dry sample soil (full formal calibration happens in Stage 8).
5. **Representative wet soil check:** Insert blade **only up to the white line** into wet soil; wait ~15 s; record 10 steady readings (`avg ADC`, `spread`, `mV`).
6. **Deriving calibration endpoints (do NOT assume `0` or `4095`!):**
   - Set `RAW_DRY_ENDPOINT` = average steady reading in dry reference.
   - Set `RAW_WET_ENDPOINT` = average steady reading in saturated/wet reference.
   - Formula used by the sketch (works whether `Dry > Wet` or `Dry < Wet`):
     $$\text{Moisture (\%)} = \text{clamp}\!\left(\frac{\text{raw} - \text{RAW\_DRY}}{\text{RAW\_WET} - \text{RAW\_DRY}} \times 100,\ 0,\ 100\right)$$
7. Enter your measured values, set `IS_CALIBRATED = true`, re-upload, and verify dry reads `~0%` and wet reads `~100%` (and damp soil falls sensibly in between).

---

## Procedure 3 — DHT22 Temperature & Humidity (`03_DHT22_Test.ino`)
**Power Domain:** Low-voltage logic (`3.3 V`) — **no `12 V` pump connected**.
1. **Verify pin order BEFORE connecting!**
   - Bare 4-pin AM2302 (front grid facing you, L→R): `VCC`, `DATA`, `NC`, `GND` — **MUST add `4.7 kΩ–10 kΩ` pull-up between `DATA` and `3.3 V`**.
   - 3-pin PCB module: trust printed markings (`+`, `OUT`/`DATA`, `−`); check for onboard pull-up resistor.
2. Install **`DHT sensor library`** and **`Adafruit Unified Sensor`** via Library Manager.
3. Wire `VCC → 3.3 V`, `GND → GND`, `DATA → GPIO4`. Upload `03_DHT22_Test.ino`.
4. Observe `>= 10` consecutive readings at `115200` baud (spaced `2.5 s` apart). Verify plausible room temperature/humidity and `0` (or minimal) failures.
5. **Responsiveness check:** Gently breathe near the sensor (do not spray water!) — confirm humidity rises and then settles back down.
6. **Fault-detection check:** Temporarily unplug `DATA` wire — confirm sketch prints `INVALID (NaN/TIMEOUT)` rather than fake numbers. Reconnect and confirm recovery.

---

## Procedure 4 — 16x2 I2C LCD (`04_I2C_Scanner.ino` → `04_LCD_Display_Test.ino`)
**Power Domain:** Logic `5 V` (typically) + verified `3.3 V`-safe I2C lines.
1. **MANDATORY I2C Voltage Check (ESP32 disconnected!):**
   - Power LCD backpack `VCC = 5 V`, `GND = GND`.
   - Measure DC voltage `SDA ↔ GND` and `SCL ↔ GND`.
   - If either measures `~5 V` (common on `PCF8574` backpacks): **connect a 4-channel bidirectional I2C level shifter** (`LV = 3.3 V` ESP32 side, `HV = 5 V` LCD side) before attaching `GPIO21`/`GPIO22`!
2. Connect `SDA → GPIO21`, `SCL → GPIO22` (via level shifter if required).
3. Upload **`04_I2C_Scanner/04_I2C_Scanner.ino`**. Record the exact hex address printed (commonly `0x27` or `0x3F`).
4. Install **`LiquidCrystal I2C`** by Frank de Brabander.
5. Open **`04_LCD_Display_Test/04_LCD_Display_Test.ino`**, update `LCD_I2C_ADDR` to match your scanned address, and upload.
6. Confirm Line 1 reads `AGRI SMART LCD`, Line 2 updates with `BL:ON/OFF CNT:...`, and backlight toggles every `4 s`.
7. If screen is blank or shows solid blocks, slowly turn the blue contrast potentiometer on the backpack.

---

## Procedure 5 — Three Status LEDs (`05_LED_Test.ino`)
**Power Domain:** USB `5 V` / `3.3 V` logic.
1. Confirm **every LED has its own `220–330 Ω` resistor** and verify polarity (long leg Anode `+` → resistor → GPIO; short leg / flat edge Cathode `−` → `GND`).
2. Wire **proposed** pins: Red → `GPIO18`, Green → `GPIO19`, Yellow → `GPIO23`. Confirm no conflicts on your board.
3. Upload `05_LED_Test.ino` and open Serial Monitor (`115200`).
4. Verify in sync with Serial messages:
   - Red ONLY lights up cleanly.
   - Green ONLY lights up cleanly.
   - Yellow ONLY lights up cleanly.
   - All three ON together, then OFF, then synchronized blink.
   - Distinct blink previews (Red `4 Hz` E-STOP, Yellow `2 Hz` fault, Red `1 Hz` timeout).
5. Confirm LEDs are comfortably visible and resistors/ESP32 stay cool.

---

## Procedure 6 — Relay Module (`06_Relay_Test.ino` — **NO PUMP CONNECTED!**)
**Power Domain:** Logic `5 V` ONLY (`12 V` pump & `12 V` PSU **completely disconnected!**).
1. Inspect relay cube label and record: model, coil voltage, **DC** contact rating, trigger polarity guess, `JD-VCC` jumper presence.
2. Power relay board coil/logic **without** connecting `GPIO26` first. Measure idle `IN` pin voltage to `GND`:
   - **If `IN > 3.3 V`:** STOP! Do not connect `GPIO26` directly — use `JD-VCC` split (`VCC = 3.3 V`, `JD-VCC = 5 V`) or NPN buffer!
3. Connect `IN → GPIO26`. Upload `06_Relay_Test.ino`.
4. **Boot/reset safety check:** Watch/listen as ESP32 powers up and again when pressing `EN/RST` — **confirm relay stays OFF (no click ON!)** during the 5-second startup hold.
5. Set multimeter to **Continuity** across **`COM` ↔ `NO`** (leave `NC` empty).
6. In Serial Monitor (`115200`, Line ending: `Newline`):
   - Send `0` → confirm relay OFF, `COM ↔ NO` = `OL` (open).
   - Send `1` → confirm audible click ON, indicator LED lights, `COM ↔ NO` = `< 1 Ω` (closed).
   - If reversed (`1` turns it OFF and `0` turns it ON), flip `RELAY_ACTIVE_LOW` in the sketch and re-test!

---

## Procedure 7 — Two-Pole NC Emergency Push-Button (`07_ESTOP_Test.ino`)
**Power Domain:** **Part A = Completely Unpowered** | **Part B = Low-Voltage `3.3 V` Logic ONLY** (`12 V` disconnected!).

### Part A: Unpowered Multimeter Verification (MANDATORY FIRST)
1. Confirm button has **two independent NC blocks** (not `1 NO + 1 NC`). Record terminal markings & part number.
2. Measure `NC1` continuity: released (`< 1 Ω`), pressed (`OL`). Record whether **momentary** or **latching**.
3. Measure `NC2` continuity: released (`< 1 Ω`), pressed (`OL`).
4. **Inter-pole isolation:** Measure resistance between `NC1` and `NC2` terminals in **both** released and pressed states → **MUST read `OL`!**
5. Read stamped **DC** voltage/current rating on `NC1` and compare against pump startup/stall current (after `T8`). **Do NOT wire `NC1` directly into `12 V` pump power unless rating is verified sufficient (otherwise add a rated DC contactor!).**

### Part B: `GPIO25` Monitoring & Latch Verification (`07_ESTOP_Test.ino`)
1. Wire external **`10 kΩ` pull-up** from `+3.3 V` to `GPIO25` junction; `NC2 Term A → GPIO25` junction; `NC2 Term B → GND_LOGIC`. *(Verify NO `12 V` wires anywhere near `NC2`!)*
2. Upload `07_ESTOP_Test.ino` and open Serial Monitor (`115200`, Line ending: `Newline`).
3. Confirm startup shows `GPIO25 = LOW (0V) | Live=OK/CLOSED | LATCH=ARMED (READY)`.
4. Press push-button → confirm `GPIO25 = HIGH (3.3V)` and `LATCH=LATCHED (BLOCKED)`.
5. While button is STILL pressed, type `RESET` + Enter → confirm sketch prints `[RESET_REFUSED]`.
6. Release push-button → confirm `GPIO25` returns `LOW`, **AND latch STAYS `LATCHED (BLOCKED)` (NO auto-reset!)**.
7. Type `RESET` + Enter → confirm `[MANUAL_REARM_OK]`.
8. **Simulated wire-break test:** Safely unplug one `NC2` wire → confirm `HIGH` + `E-STOP_TRIGGERED` + `LATCH=LATCHED`. Reconnect wire and rearm with `RESET`.

> **CRITICAL:** Passing Part B proves **ONLY `GPIO25` monitoring & software latching**. Physical `NC1` `12 V` pump interruption can ONLY be claimed verified after confirming DC ratings and running the live integrated cutoff check (Stage 7 / gated post-`T8` test).

---

## Procedure 8 — 12V DC Mini Water Pump (Isolated Bench Test — NO ESP32!)
**Power Domain:** Separate, **fused** `12 V DC` supply ONLY (**ESP32, relay & E-STOP disconnected**).
1. Inspect pump label/datasheet: record exact model, type (**submersible vs. inline**), voltage (`12 V DC`), polarity (`+`/`−`), rated current (`A`), and nozzle size.
2. Fit an **inline DC fuse** immediately after `12 V PSU (+)`.
3. Fit a **reverse-biased flyback diode** across pump terminals (**cathode stripe → `Pump (+)`**), kept **completely dry** outside water!
4. Prepare water container & tubing securely; keep electronics/PSU elevated and dry.
   - **Submersible pump:** Immerse pump completely in water **before** turning ON.
   - **Inline pump:** Keep pump body dry; prime inlet line cleanly.
5. Apply `12 V` briefly (few seconds) to verify startup sound, polarity/flow direction, tubing leaks, and anti-siphon outlet height.
6. If a suitable DC ammeter / clamp meter and safe wiring are available, measure steady running current (`A`) while pumping into the container/jug (record any startup surge noted).
7. **Flow-rate check with graduated measuring jug:** Pump water into the empty jug for a measured time (e.g., `10 s` or `15 s`), stop pump, read volume at eye level (`mL`), and calculate `mL/s` (`volume / seconds`) to help size Stage 4 `MAX_RUNTIME`.
8. Inspect wiring/fuse/diode/PSU for any unexpected heat. Disconnect `12 V` PSU.
