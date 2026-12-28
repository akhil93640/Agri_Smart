# 07 — Step-by-Step Hardware Assembly Guide

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Design Guide Only (**Physical Assembly NOT Yet Performed**)  
**Last Updated:** 2026-12-28

> **Golden Rule:** Assemble **subsystem by subsystem** with power **OFF**. Perform multimeter checks before energizing anything. Complete **Stage 3 individual component tests** before integrating everything together.

---

## Safety Prerequisites
- Review [01_Complete_Component_List.md](01_Complete_Component_List.md) and confirm physical specs of each part before wiring.
- Keep both power supplies (`5 V` and `12 V`) **unplugged** during all wiring steps.
- Keep a digital multimeter ready (DC Voltage + Continuity mode).
- Work on a dry, non-conductive bench surface away from the water container during initial assembly.

---

## Phase 1: Power Rails & Distribution Prep (Unpowered)
1. Visually inspect ESP32 DevKit V1, relay module, LCD backpack, LEDs, sensors, and push-button for bent pins, solder bridges, or damaged terminals.
2. Prepare two clearly labeled, physically separated distribution zones:
   - **Logic Domain:** `+5V_LOGIC`, `+3V3_LOGIC`, `GND_LOGIC`.
   - **Pump Domain:** `+12V_PUMP`, `GND_12V`.
3. **Power-supply dry check (disconnected from circuit):**
   - Measure `5 V` PSU output → confirm regulated `~4.9 – 5.2 V DC`, verify polarity.
   - Measure `12 V` PSU output → confirm regulated `~11.8 – 12.6 V DC`, verify polarity.
   - Unplug both supplies again before wiring.

---

## Phase 2: ESP32 Core & Two-Pole NC Push-Button Sense Circuit (`NC2`)
1. Seat ESP32 DevKit V1 securely (avoid loose Dupont wires for final deployment!). Confirm silkscreen matches `GPIO34`, `GPIO4`, `GPIO26`, `GPIO25`, `GPIO21`, `GPIO22`, and proposed `GPIO18`, `GPIO19`, `GPIO23`.
2. **Verify two-pole NC push-button BEFORE wiring:**
   - Confirm mechanical action (`latching` vs `momentary`).
   - Continuity test Pole 1 (`NC1`): `< 1 Ω` released, `OL` pressed.
   - Continuity test Pole 2 (`NC2`): `< 1 Ω` released, `OL` pressed.
   - Cross-check Pole 1 to Pole 2: **must be `OL` (completely isolated!)** in both states.
   - **Check `NC1` DC contact rating against pump startup/stall current** — decide Topology A (direct) vs. Topology B (rated DC contactor) per [04_Emergency_STOP_Circuit.md](04_Emergency_STOP_Circuit.md)!
3. Wire **Pole 2 (`NC2`) ONLY** to the low-voltage logic domain:
   - `+3V3_LOGIC` → `R1 (10 kΩ)` → junction → ESP32 **`GPIO25`** and push-button **`NC2 Term A`**.
   - Push-button **`NC2 Term B`** → `GND_LOGIC`.
   - *(Optional)* Fit `C1 (100 nF)` from the `GPIO25` junction to `GND_LOGIC`.
4. Confirm zero continuity between `GPIO25` and the `12 V` domain.

---

## Phase 3: Status LEDs *(Proposed `GPIO18`, `GPIO19`, `GPIO23`)*
1. Verify each LED's polarity (longer leg / Anode `+`, shorter leg / flat side / Cathode `−`).
2. Wire **one individual `220–330 Ω` resistor per LED**:
   - **`GPIO18` (proposed)** → `R_red` → **Red LED Anode (`+`)**; Cathode → `GND_LOGIC`.
   - **`GPIO19` (proposed)** → `R_grn` → **Green LED Anode (`+`)**; Cathode → `GND_LOGIC`.
   - **`GPIO23` (proposed)** → `R_yel` → **Yellow LED Anode (`+`)**; Cathode → `GND_LOGIC`.
3. Double-check no LED shares a single resistor and no bare leads can short together.

---

## Phase 4: Low-Voltage Sensors & 16x2 I2C LCD
*(Connect and test **one module at a time** during Stage 3!)*

1. **DHT22 (`GPIO4`):** Verify `+`, `DATA`, `−` labels; confirm `4.7 kΩ–10 kΩ` pull-up to `+3V3_LOGIC`; wire `VCC → +3V3_LOGIC`, `GND → GND_LOGIC`, `DATA → GPIO4`.
2. **Capacitive Soil Sensor (`GPIO34`):** Power temporarily at `3.3 V` with `AOUT` **disconnected**; verify `AOUT <= 3.3 V` dry & wet; only then wire `AOUT → GPIO34`. *(If `5 V` is required, build and verify the `10 kΩ / 15 kΩ` voltage divider first!)*
3. **16x2 I2C LCD (`GPIO21`/`GPIO22`):** Power backpack at `5 V` with `SDA`/`SCL` **disconnected**; measure `SDA`/`SCL` to `GND_LOGIC`.
   - If `~5 V` (common): install the **4-channel bidirectional level shifter** (`LV = +3V3_LOGIC`, `HV = +5V_LOGIC`, `LV1 = GPIO21`, `LV2 = GPIO22`, `HV1 = LCD SDA`, `HV2 = LCD SCL`).
   - Only omit level shifter if measured pull-ups are `<= 3.3 V`.

---

## Phase 5: Relay Module Control Side (`GPIO26`) — Pump STILL Disconnected!
1. Identify relay type (`A`, `B`, `C`, or `D`) using [05_Relay_and_Pump_Connection.md](05_Relay_and_Pump_Connection.md).
2. Power relay board coil/logic **without** connecting `GPIO26` first.
3. Measure idle voltage at relay `IN` pin relative to `GND_LOGIC` — confirm `<= 3.3 V` safe before connecting `GPIO26`!
4. Keep `12 V` pump terminals **empty** during Stage 3 relay click testing.

---

## Phase 6: High-Current `12 V` Pump Path (Unplugged!)
1. Route `12 V` wires cleanly separated from logic/sensor/LED wires:
   - `12V PSU (+)` → **Inline DC Fuse Holder** → **Push-Button `NC1`** *(Topology A, if rated)* **OR** **Rated DC Contactor `NO` Power Contacts** *(Topology B, with `NC1` driving the contactor coil + flyback diode)*.
   - Output of `NC1` / Contactor → Relay **`COM`**.
   - Relay **`NO`** → **Pump `(+)`** (leave Relay `NC` empty & insulated!).
   - **Pump `(−)`** → `12V PSU (−)` directly (twisted pair; **never** via breadboard or ESP32 `GND`!).
2. Install the **reverse-biased flyback diode** across `Pump (+)` and `Pump (−)` at the dry terminal junction (**cathode band → `Pump (+)`**). Verify polarity carefully!
3. Insert verified DC-rated fuse; gently tug-test all screw terminals.

---

## Phase 7: Mechanical & Enclosure Mounting
1. Mount ESP32, relay, optional contactor, level shifter, terminal blocks, and flyback diode inside the **project enclosure**, physically above/away from water containers and tubing outlets.
2. Mount **16x2 I2C LCD**, **three labeled status LEDs (Red/Green/Yellow)**, and the **two-pole NC push-button** clearly accessible and visible on the front panel.
3. Connect water tubing securely to pump nozzle; check anti-siphon outlet height; position water container stably; keep the **graduated measuring jug** nearby.

---

## Phase 8: Pre-Power Inspection Gate
Complete every check in [08_Hardware_Safety_Checklist.md](08_Hardware_Safety_Checklist.md) before applying power in Stage 3.

---

## COMPONENT SPECIFICATIONS TO VERIFY

- [ ] Project enclosure dimensions & mounting hole layout for LCD, 3 LEDs & 2NC push-button.
- [ ] Whether Topology A (direct `NC1`) or Topology B (rated DC contactor) is required.
- [ ] Cable glands / strain relief sizes for pump, sensor, and PSU cables.
- [ ] Final wire gauge for `12 V` pump run based on measured current & length.
