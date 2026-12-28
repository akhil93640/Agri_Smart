# 08 — Hardware Safety & Pre-Power-On Checklist

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Checklist Template (**Physical Tests NOT Yet Executed**)  
**Last Updated:** 2026-12-28

> **Instructions:** Verify every applicable item physically with a multimeter **before** applying power and after any wiring change. Mark `[x]` with real measurements only — **never** mark passed on assumptions.

---

## A. Scope & Exclusion Check
- [ ] No water tank-level sensor wired or planned
- [ ] No ultrasonic sensor wired or planned
- [ ] No drainage monitoring sensor wired or planned
- [ ] No water-flow / YF-S201 sensor wired or planned
- [ ] **No rain sensor / rain detection wired or planned** (`GPIO35` unassigned)
- [ ] Graduated measuring jug available for manual water measurement

## B. GPIO Pinout, Status LEDs & 3.3V Safety Verification
- [ ] Soil moisture `AOUT` → **`GPIO34`** (measured max `<= 3.3 V`: `_____ V`)
- [ ] DHT22 `DATA` → **`GPIO4`** (powered at `3.3 V`; pull-up confirmed: `_____ kΩ`)
- [ ] Relay `IN` → **`GPIO26`** (measured idle voltage `<= 3.3 V`: `_____ V`)
- [ ] Two-pole NC push-button `NC2` → **`GPIO25`** (external `10 kΩ` pull-up to `3.3 V`; max voltage `<= 3.3 V`)
- [ ] LCD `SDA` → **`GPIO21`** (verified `<= 3.3 V` ESP32 side via direct check or bidirectional level shifter)
- [ ] LCD `SCL` → **`GPIO22`** (verified `<= 3.3 V` ESP32 side via direct check or bidirectional level shifter)
- [ ] **Red LED** → **`GPIO18` *(proposed)*** with individual resistor (`_____ Ω`, polarity verified)
- [ ] **Green LED** → **`GPIO19` *(proposed)*** with individual resistor (`_____ Ω`, polarity verified)
- [ ] **Yellow LED** → **`GPIO23` *(proposed)*** with individual resistor (`_____ Ω`, polarity verified)
- [ ] Proposed LED GPIOs (`18`/`19`/`23`) confirmed accessible & unobstructed on actual ESP32 board
- [ ] **Zero** ESP32 pins exposed to `5 V` or `12 V` signals

## C. Power Supply & Short-Circuit Checks (Power OFF First!)
- [ ] Continuity: `+5V_LOGIC` to `GND_LOGIC` is **NOT shorted**
- [ ] Continuity: `+3V3_LOGIC` to `GND_LOGIC` is **NOT shorted**
- [ ] Continuity: `+12V_PUMP` harness (pump disconnected) to `GND_12V` is **NOT shorted**
- [ ] Continuity: **`12 V` domain isolated from ESP32 pins** (`OL` between `+12V_PUMP` and `+3V3_LOGIC` / `GPIO25` / `GPIO26` / LEDs)
- [ ] Unloaded `5 V` PSU measured: `_____ V DC` (correct polarity)
- [ ] Unloaded `12 V` PSU measured: `_____ V DC` (correct polarity)
- [ ] ESP32 USB `5 V` vs external `VIN` backfeed risk checked (do not double-feed unless diode-protected)
- [ ] Pump negative return wired **directly** to `12V PSU (−)`, NOT through breadboard or ESP32 `GND`

## D. Two-Pole NC Push-Button Emergency STOP Verification
- [ ] Confirmed **two independent NC blocks** (NOT `1 NO + 1 NC`)
- [ ] Mechanical action recorded: `[ ] Latching (preferred)` / `[ ] Momentary`
- [ ] **Pole 1 (`NC1`)** continuity: `< 1 Ω` released, `OL` pressed
- [ ] **Pole 2 (`NC2`)** continuity: `< 1 Ω` released, `OL` pressed
- [ ] **Inter-pole isolation:** `NC1` to `NC2` reads **`OL`** in both pressed and released states
- [ ] **DC contact rating check:** `NC1` rated `_____ A @ _____ V DC` vs. pump startup/stall `_____ A`
  - `[ ] Topology A (Direct NC1)` — ONLY if rating is sufficient!
  - `[ ] Topology B (Rated DC Contactor)` — contactor rating: `_____ A @ _____ V DC`, coil flyback diode fitted
- [ ] Cutoff element sits **inline on fused `+12 V` BEFORE Relay `COM`**
- [ ] `NC2` wired between **`GPIO25` (`10 kΩ` pull-up to `3.3 V`)** and **`GND_LOGIC`**
- [ ] Unplugging/breaking either `NC2` wire makes `GPIO25` read **`3.3 V` (`HIGH` = UNSAFE)**
- [ ] Unplugging/breaking `NC1` physically cuts pump power path

## E. Relay, Fuse & 12V Pump Protection Checks
- [ ] Pump load connected to **`COM` and `NO`** (Relay `NC` empty & insulated)
- [ ] Inline **DC-rated fuse** installed immediately after `12V PSU (+)` (rating: `_____ A`, type: `_______`)
- [ ] Relay **DC** contact rating verified against pump current: `_____ A @ _____ V DC`
- [ ] Relay trigger polarity recorded: `[ ] Active-LOW` / `[ ] Active-HIGH`
- [ ] Flyback diode installed across pump terminals (**cathode band → `Pump (+)`**, part #: `__________`)
- [ ] Relay coil powered from dedicated `5 V` (or verified `3.3 V` coil supply), not overloading ESP32 `3V3`
- [ ] All screw terminals gently tug-tested; zero stray bare copper strands

## F. Water, Enclosure & Mechanical Safety
- [ ] Submersible pump never run dry; inline pump never submerged
- [ ] Flyback diode, splices, relay, optional contactor, LCD backpack & ESP32 kept dry / splash-protected in enclosure
- [ ] Drip loops formed on soil sensor & DHT22 cables
- [ ] Tubing outlet positioned to prevent gravity siphoning
- [ ] Water container stable & separated from PSUs/electronics
- [ ] Two-pole NC push-button & three labeled status LEDs clearly visible and accessible on enclosure

## G. First-Power-Up Sign-Off Protocol (Execute in Stage 3!)
- [ ] Power **logic (`5 V`) ONLY** first (`12 V` unplugged!) → zero heat/smoke; `+3V3` ≈ `3.3 V`; `GPIO25` ≈ `0 V` released / `3.3 V` pressed
- [ ] Flash & test each component individually in Arduino IDE 2.x (Soil, DHT22, LCD, 3 LEDs, Relay, `GPIO25`)
- [ ] Confirm relay stays **OFF** during ESP32 boot/reset
- [ ] Connect fused `12 V` pump path (pump submerged/primed) and test E-STOP physical cutoff under live load

---

## COMPONENT SPECIFICATIONS TO VERIFY

- [ ] Fill in all blank measured values (`_____`) during physical Stage 2A/3 inspection.

| Sign-Off Milestone | Date | Verified By | Notes |
|---|---|---|---|
| Dry Wiring, Rating & Multimeter Check | *(Pending)* | | |
| Logic-Only First Power-Up (Stage 3) | *(Pending)* | | |
| Live 12V Pump & E-STOP Cutoff Test (Stage 3) | *(Pending)* | | |
