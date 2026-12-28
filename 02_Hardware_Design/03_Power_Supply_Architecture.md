# 03 — Power Supply Architecture & Grounding

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Revised Design Baseline (Current Ratings Pending Physical Measurement)  
**Last Updated:** 2026-12-28

> **No Invented Ratings Policy:** Exact supply current ratings (`A`) and inline DC fuse value (`A`) **must be finalized only after** verifying the actual `12 V` pump datasheet and measuring its steady-state and startup/stall current.

---

## 1. Power Architecture Evaluation (Decision OD-04)

| Criterion | Option A: Separate `12 V` Pump & `5 V` Logic Supplies *(Recommended)* | Option B: Single `12 V` Supply + Buck Converter (`12 V → 5 V`) |
|---|---|---|
| **ESP32 brownout immunity on pump start** | **Excellent** — pump inrush dip cannot pull down ESP32 supply | Moderate — depends heavily on `12 V` PSU headroom & buck transient response |
| **Conducted electrical noise / spikes** | **Low** — physically separated rails | Higher — pump switching noise travels on shared rail unless heavily filtered |
| **Stage 3 bench testing & safety** | **Simple** — test ESP32, sensors, LEDs & LCD safely with `12 V` completely unplugged | Coupled — harder to isolate branches |
| **Mains adapters / cabling** | Two adapters (or USB + `12 V` adapter during bench tests) | One adapter (single-plug enclosure) |
| **Recommended Use** | **Community prototype, bench tests, trials & live demos** | Optional future enclosed revision |

### Decision
**Use Option A (Separate `12 V DC` pump supply and regulated `5 V DC` logic/relay supply)** as the baseline architecture.

---

## 2. Power Distribution Overview

```mermaid
flowchart LR
    subgraph PUMP_DOM["12V DC Pump Power Domain (High Current / Inductive)"]
        PSU12["12V DC Regulated PSU<br/>(Rating: TO VERIFY)"]
        FUSE["Inline DC Fuse<br/>(Rating: TO VERIFY)"]
        NC1["2NC Push-Button Pole 1 (NC1)<br/>(or Rated DC Contactor if needed)"]
        REL_SW["Relay COM → NO<br/>(Switched Output)"]
        PUMP["12V DC Mini Pump<br/>+ Reverse Flyback Diode"]
    end

    subgraph LOGIC_DOM["5V / 3.3V Logic Power Domain (Low Current / Sensitive)"]
        PSU5["5V DC Regulated PSU<br/>(or USB 5V during bench)"]
        ESP["ESP32 DevKit V1<br/>(Onboard 3.3V Reg)"]
        LCD["16x2 I2C LCD<br/>(5V VCC + Level Shifter)"]
        REL_COIL["Relay Coil (5V)<br/>(If 5V module)"]
        SENS["3.3V Peripherals<br/>(Soil*, DHT22, 3 Status LEDs,<br/>NC2 10kΩ Pull-Up)"]
    end

    PSU12 -- "+12V" --> FUSE --> NC1 --> REL_SW --> PUMP
    PUMP -- "GND_12V direct return" --> PSU12

    PSU5 -- "+5V" --> ESP
    PSU5 -- "+5V" --> LCD
    PSU5 -- "+5V (if 5V coil)" --> REL_COIL
    ESP -- "3.3V Bus / GPIOs" --> SENS
    PSU5 -. "GND_LOGIC star bus" .- ESP
```

*\*Verify capacitive soil sensor operation at `3.3 V`; if it requires `5 V`, power it from `+5V_LOGIC` and add a voltage divider so `AOUT <= 3.3 V`.*  
*Note: If a **DC contactor** is required because the 2NC push-button cannot directly carry pump current (see [04_Emergency_STOP_Circuit.md](04_Emergency_STOP_Circuit.md)), include the contactor's **coil current** on its driving supply rail (`12 V` domain).*

---

## 3. Preliminary Current Budget Framework

Populate the **Actual Measured / Datasheet** column during physical inspection and Stage 3 testing:

| Load | Rail | Relative Load Class | Actual Measured / Datasheet | Notes |
|---|---|---|---|---|
| **ESP32 DevKit V1 (`AP + STA` Wi-Fi active)** | `5 V → 3.3 V` | Moderate transient peaks during Wi-Fi TX | `TO VERIFY` | Wi-Fi bursts draw brief peaks; use a stable, regulated `5 V` PSU. |
| **Capacitive Soil Moisture Sensor** | `3.3 V` | Very low | `TO VERIFY` | Confirm regulator behavior at `3.3 V`. |
| **DHT22 Sensor** | `3.3 V` | Very low | `TO VERIFY` | Negligible steady load. |
| **Three Status LEDs (Red, Green, Yellow)** | `3.3 V` GPIOs | Low (each resistor-limited via `220–330 Ω`) | `TO VERIFY` | Typically only 1–2 LEDs lit simultaneously; check safe GPIO current per pin & total. |
| **Two-Pole Push-Button `NC2` Pull-Up (`10 kΩ`)** | `3.3 V` | Negligible (`~0.33 mA` closed) | `~0.33 mA` (calculated at `3.3 V`) | Continuous small load when button released. |
| **16x2 I2C LCD + Backlight** | `5 V` | Low–moderate (mostly backlight LED) | `TO VERIFY` | Keep backlight jumper setting recorded. |
| **Relay Module Coil** | `5 V` *(or `3.3 V`)* | Moderate when energized | `TO VERIFY` | **Never draw 5V coil power from ESP32 `3V3` pin.** |
| **Optional DC Contactor Coil** *(if required)* | `12 V` | Low–moderate when energized | `TO VERIFY` | Add to `12 V` PSU budget **only if** contactor is needed. |
| **12V DC Mini Water Pump** | `12 V` | **Dominant load (especially startup/stall!)** | **`TO VERIFY` (steady & startup/stall!)** | Startup surge can be several times steady running current! |

### Sizing Rules (Apply Once Measured)

1. **`12 V` Pump PSU:** Regulated `12 V DC` supply with headroom above steady running current (plus optional contactor coil if used) and able to handle brief pump startup inrush without tripping/sagging.
2. **Inline DC Fuse:** DC-rated fuse (`>= 24–32 V DC` rating typical for low-voltage DC safety) placed immediately after `12 V` PSU `+`:
   - Rated **above** normal continuous current (time-delay / slow-blow helps avoid nuisance blows on DC motor startup).
   - Rated **below** safe current limit of wiring, switch/contactor contacts, relay DC rating, and PSU limit.
3. **`5 V` Logic / Relay PSU:** Stable regulated `5 V DC` supply covering ESP32 Wi-Fi TX peaks + LCD backlight + relay coil + sensors + LEDs with comfortable margin.
   - **Never feed external `5 V` to ESP32 `VIN` simultaneously with USB `5 V`** unless diode-protected.

---

## 4. Grounding & Noise-Isolation Strategy

- **Rule 1 (Direct Pump Return):** Route the pump's negative wire (`W-P05`) directly back to `12 V PSU (−)`. **Never** route pump current through a breadboard, thin jumper wire, or ESP32 `GND` pin.
- **Rule 2 (Galvanic Separation with Option A + Mechanical Relay):** Because mechanical relay contacts (`COM`/`NO`) isolate `12 V` from the coil/ESP32 side, **`GND_12V` does NOT need to connect to `GND_LOGIC`** under Option A! Keeping them isolated maximizes surge and ground-noise immunity.
- **Rule 3 (If Option B Is Ever Used):** Use a single-point star ground at the `12 V` PSU negative terminal with separate return conductors for pump vs. buck/logic.
- **Rule 4 (EMI & Wire Separation):**
  - Install the reverse-biased **flyback diode** across pump terminals.
  - Route `12 V` pump wires **away from** soil sensor (`GPIO34`), I2C (`GPIO21`/`GPIO22`), LED wires, and `GPIO25` E-STOP sense wire.
  - Twist pump `+` and `−` conductors together.
  - Optional `100 nF` ceramic cap from `GPIO25` to `GND_LOGIC` near the ESP32.

---

## 5. COMPONENT SPECIFICATIONS TO VERIFY

- [ ] Pump `12 V DC` steady-state running current (in water, at target pumping head).
- [ ] Pump `12 V DC` **startup / stall current**.
- [ ] Exact `12 V` PSU model, unloaded output voltage, max current (`A`), and short-circuit protection.
- [ ] Exact `5 V` PSU model, regulated voltage (`4.9–5.2 V`), and max current (`A`).
- [ ] Relay coil voltage & energized coil current (`mA`).
- [ ] LED forward voltages (`V_f`) & measured current per LED with `220–330 Ω` resistors.
- [ ] Whether ESP32 DevKit V1 `VIN` has a backfeed diode separating `VIN` from USB `5 V`.
- [ ] LCD backlight + logic current at `5 V`.
- [ ] DC contactor coil current (if contactor is required after checking 2NC push-button rating).
- [ ] Fuse holder & fuse DC voltage rating, type (fast vs slow-blow), and final amp rating.
