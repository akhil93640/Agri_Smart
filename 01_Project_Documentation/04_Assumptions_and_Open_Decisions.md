# 04 — Assumptions, Technical Risks & Open Decisions

**Project:** AGRI SMART  
**Document Stage:** Stage 2A Revision (Living Document — Update as physical hardware is verified)  
**Last Updated:** 2026-12-28

---

## 1. Current Working Assumptions

These assumptions underpin the revised Stage 2A design and **must be physically verified** before powering hardware in Stage 3:

1. **ESP32 DevKit V1 (30-pin or 38-pin):** Runs at `3.3 V` logic; GPIOs are **not** 5V-tolerant. ADC1 channel (`GPIO34`) operates reliably with Wi-Fi enabled.
2. **Analog Sensor Supply:** Capacitive soil moisture sensor is assumed to be powered at `3.3 V` (or level-divided) so `AOUT` never exceeds `3.3 V`.
3. **Soil Moisture Behavior:** Capacitive soil moisture sensors generally output *higher* voltage/ADC counts when dry and *lower* when wet (to be confirmed during Stage 3 testing).
4. **Status LEDs (`GPIO18`, `GPIO19`, `GPIO23`):** Assigned as **proposed** outputs pending physical board/wiring verification; each LED uses an individual `220–330 Ω` current-limiting resistor (final value checked against actual LED forward voltage & desired brightness).
5. **Pump Supply Isolation:** The 12V DC mini water pump is powered from an external `12 V DC` supply (never from ESP32 `5 V`/`3.3 V` pins) with a reverse-biased flyback diode across its terminals.
6. **Two-Pole NC Push-Button E-STOP:** Uses two electrically isolated NC contact blocks (`NC1` cuts fused `+12 V` before Relay `COM`; `NC2` feeds isolated `3.3 V` `GPIO25` sense with `10 kΩ` pull-up). **DC contact rating is NOT assumed sufficient** — must be verified against pump startup/stall current (use a rated DC contactor if insufficient).
7. **Component Ownership:** Documentation does **not** assume the user already owns any specific component until physically confirmed.
8. **Manual Water Logging:** All water volume metrics rely on manual operator entry measured using a graduated measuring jug; no automated flow sensor is used.
9. **Offline-Capable Dashboard:** Because community field sites may lack internet access, the ESP32-hosted dashboard will be fully self-contained (zero external CDN scripts/fonts).

---

## 2. Unresolved Technical Decisions & Verification Register

| ID | Decision Topic | Options / Current Choice | Impact / Why It Matters | Recommended Default | Needed By | Status |
|---|---|---|---|---|---|---|
| **OD-01** | **Firmware Toolchain / Framework** | **Arduino IDE 2.x** *(Selected)* | Determines folder layout, library pinning, and flashing workflow. | **Arduino IDE 2.x** | Stage 3/4 | **Decided** |
| **OD-02** | **E-STOP Switch Topology** | **Two-pole NC (2NC) push-button** *(Selected — replaces superseded mushroom-head concept)* | Pole 1 (`NC1`) cuts fused `+12 V` before Relay `COM` *(or energizes rated DC contactor coil if button DC rating is insufficient)*; Pole 2 (`NC2`) senses `GPIO25` (`10 kΩ` pull-up to `3.3 V`). | **Verify latching vs. momentary action & DC contact rating** physically | Before Stage 3 | **Decided (Physical Check Pending)** |
| **OD-03** | **Relay Module Specs & Trigger Polarity** | Active-LOW vs Active-HIGH; `5 V` vs `3.3 V` coil; optocoupled (`JD-VCC`) vs direct; DC contact rating | Determines safe boot output level on `GPIO26` and whether a driver/buffer is needed. | Verify exact module (`Type A–D`) on bench | Stage 2A / 3 | **Open (Physical Check)** |
| **OD-04** | **Power Supply Architecture** | **Separate `12 V DC` (pump) + `5 V DC` (logic/relay)** *(Recommended)* | Maximizes ESP32 brownout immunity and isolates pump switching noise. | **Separate `12 V` & `5 V` supplies** — final amp & fuse ratings pending measured pump current | Stage 2A / 3 | **Architecture Decided (Ratings Pending)** |
| **OD-05** | **Manual Mode Safety Overrides** | Should **soil sensor fault** *block* Manual Mode or only *warn*?<br>*(E-STOP, max runtime & hardware cutoffs always block.)* | Balances operator testing flexibility against unmonitored watering. | **Warn on soil fault in Manual Mode; strictly block on E-STOP & max runtime** | Stage 4 | Open |
| **OD-06** | **Max Pump Runtime & Cooldown Values** | Depends on pump flow rate (L/min), pot/bed size, and soil percolation time | Too short prevents reaching `45%`; too long risks flooding or burning out the pump if dry. | Measure flow with jug in Stage 3; start conservative (e.g., 30–60 s max runtime, 5–15 min cooldown) | Stage 3/4 (tune Stage 8) | Open |
| **OD-07** | **Wi-Fi Operating Mode & Timekeeping** | **AP + STA hybrid** *(Recommended)* | Local STA enables NTP timestamps when router exists; AP fallback keeps field demos working offline. | **AP + STA hybrid** | Stage 4/6 | **Recommended** |
| **OD-08** | **Soil Type, Container & Baseline Trial Design** | Crop/plant type, pot/plot soil volume, baseline schedule, trial duration | Defines realistic moisture calibration and valid water-efficiency comparisons. | Define matched pots/plots & fixed baseline volume/schedule before Stage 8 | Stage 8 | Open |
| **OD-09** | **I2C LCD Voltage & Backlight Pull-Ups** | Direct connection (ONLY if pull-ups `<= 3.3 V`) vs **bidirectional I2C level shifter** *(Recommended for 5V backpacks)* | Many 5V `PCF8574` backpacks pull `SDA`/`SCL` up to `5 V`, stressing ESP32 `GPIO21`/`GPIO22`. | **Use bidirectional level shifter** unless multimeter verifies pull-ups `<= 3.3 V` | Stage 2A / 3 | **Open (Physical Check)** |
| **OD-10** | **Data History Retention & Export** | Ring-buffer size, sampling interval (1 min vs 5 min), LittleFS CSV download | Balances ESP32 RAM/flash limits against chart usefulness for multi-day trials. | 5-min snapshots + CSV download + bounded manual-log JSON in LittleFS | Stage 4/6 | Open |
| **OD-11** | **Status LED GPIO & Resistor Verification** | Proposed: Red `GPIO18`, Green `GPIO19`, Yellow `GPIO23` with `220–330 Ω` resistors | Confirms board silkscreen availability, LED polarity, forward voltage, and safe GPIO sink/source current (`< 12 mA` per pin). | Verify on physical board & breadboard in Stage 3 | Stage 2A / 3 | **Open (Physical Check)** |
| **OD-12** | **2NC Push-Button DC Rating vs. Pump Startup Current** | Direct `NC1` switching (ONLY if DC rating >= pump startup/stall current) vs **rated DC contactor** | Undersized push-button contacts can weld closed or arc dangerously on DC inductive load. | **Verify datasheet; add rated DC contactor if insufficient** | Before Stage 3 live pump test | **Open (Critical Safety Check)** |

---

## 3. Additional Technical Notes to Verify Physically (Before Energizing Stage 3)

- **Exact sensor model revisions:** Confirm capacitive soil moisture sensor version (e.g., `v1.2` / `v2.0`) and DHT22 bare vs PCB module (integrated pull-up resistor).
- **Pump specs:** Rated voltage (`12 V DC`), operating & **startup/stall current (`A`)**, submersible vs inline/self-priming, and minimum water height requirement.
- **2NC push-button action & rating:** Confirm two independent NC blocks, **latching vs. momentary** behavior, and DC voltage/current rating (decide direct `NC1` vs. DC contactor).
- **Status LEDs:** Confirm LED forward voltages (`V_f`), polarity (long leg anode / flat side cathode), and final resistor values (`220–330 Ω` typical) keeping current safe per ESP32 GPIO.
- **Fuse & flyback diode selection:** Size inline DC-rated fuse and flyback diode strictly from measured pump current and relay/button/contactor ratings.
- **Graduated measuring jug resolution:** Record total capacity and smallest graduation (`mL`).
- **Enclosure & moisture protection:** Splash/moisture protection plan for ESP32, relay, LCD, LEDs, terminal blocks, and power supplies.

---

## 4. Decision Log

| Date | Decision ID | Chosen Option | Rationale / Notes |
|---|---|---|---|
| 2026-12-28 | Scope | Confirmed core exclusions | No tank-level, ultrasonic, drainage, flow, or YF-S201 sensors. Manual jug logging only. |
| 2026-12-28 | Thresholds | Initial defaults confirmed | Start `< 30%`, stop `>= 45%`, hold `30%–45%`; configurable & calibrated on real soil in Stage 8. |
| 2026-12-28 | OD-01 | **Arduino IDE 2.x** | Selected for initial Stage 3/4 firmware development. |
| 2026-12-28 | OD-04 | **Separate `12 V` & `5 V` supplies (recommended)** | Best noise & brownout isolation; final amp & fuse ratings pending measured pump current. |
| 2026-12-28 | OD-07 | **AP + STA hybrid Wi-Fi (recommended)** | Local router access/NTP with guaranteed offline AP fallback during demos. |
| 2026-12-28 | **Stage 2A Rev — Scope** | **Rain sensor & detection removed** *(Supersedes Stage 1/2 rain design)* | Rain sensor removed completely; `GPIO35` unassigned; no replacement sensor added. |
| 2026-12-28 | **Stage 2A Rev — LEDs** | **Three status LEDs added** (`OD-11`) | Proposed: Red `GPIO18` (Pump ON / E-STOP/Timeout patterns), Green `GPIO19` (System Ready), Yellow `GPIO23` (Low Moisture / Sensor Fault patterns) with `220–330 Ω` resistors. Pending physical verification. |
| 2026-12-28 | **Stage 2A Rev — E-STOP** | **Two-pole NC push-button selected** *(Supersedes earlier mushroom-type wording in `OD-02`)* | Two isolated NC blocks (`NC1` pump power cut, `NC2` `GPIO25` `3.3 V` sense). DC contact rating pending verification (`OD-12`); DC contactor required if insufficient. |
