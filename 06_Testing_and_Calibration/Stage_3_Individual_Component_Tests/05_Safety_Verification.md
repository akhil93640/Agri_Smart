# 05 — Stage 3 Safety Verification Protocol

**Project:** AGRI SMART  
**Stage:** Stage 3 — Individual Component Testing  
**Status:** Mandatory Pre-Test Checklist (**Not Yet Signed Off**)  
**Last Updated:** 2026-12-28

> Keep **Low-Voltage Logic Testing (`T1`–`T7`)** strictly separated from **Isolated `12 V` Pump Testing (`T8`)**. Never energize an unverified pump safety circuit!

---

## Part 1: Before Low-Voltage Logic Testing (`T1`–`T7`)
*(12V PSU and 12V pump must remain **physically disconnected and off the bench**!)*

- [ ] **No `12 V` present** anywhere near breadboard, ESP32, sensors, LCD, LEDs, relay `COM`/`NO`, or `NC2`.
- [ ] **Supply voltage & polarity verified** with multimeter (USB `5 V` / external `5 V` PSU `~4.9–5.2 V DC`).
- [ ] **No double-powering** ESP32 `VIN` and USB `5 V` simultaneously unless diode protection is confirmed.
- [ ] **ESP32 `3.3 V` GPIO limits respected:**
  - Soil sensor `AOUT` measured `<= 3.3 V` before connecting `GPIO34`.
  - DHT22 powered from `3.3 V` (pull-up to `3.3 V` only).
  - LCD `SDA`/`SCL` measured; bidirectional level shifter installed if `~5 V`.
  - Relay `IN` idle voltage measured `<= 3.3 V` before connecting `GPIO26`.
  - `NC2` (`GPIO25`) wired to `3.3 V` via `10 kΩ` pull-up & `GND_LOGIC` ONLY.
- [ ] **LED protection:** Individual `220–330 Ω` resistor installed for Red, Green & Yellow LEDs.
- [ ] **Short-circuit check:** `+3V3` to `GND` and `+5V` to `GND` are NOT shorted.
- [ ] **Current-limited supply:** Use a current-limited bench supply if available during first bring-up.
- [ ] Work surface is dry and non-conductive.

---

## Part 2: Before Isolated `12 V` Pump Testing (`T8`)
*(ESP32, sensors, LCD, LEDs, and relay remain **disconnected from the pump**!)*

- [ ] Pump label/datasheet confirms **`12 V DC`** operation and polarity.
- [ ] Submersible vs. inline type confirmed (submersible fully underwater; inline body kept dry).
- [ ] **Inline DC-rated fuse** installed immediately after `12 V PSU (+)`.
- [ ] **Reverse-biased flyback diode** across pump terminals (**cathode stripe → `Pump (+)`**), located dry outside water.
- [ ] `12 V` PSU output voltage (`~11.8–12.6 V DC`) and polarity verified unloaded.
- [ ] All `12 V` wire joints insulated (heat-shrink / screw terminals), strain-relieved, and tug-tested.
- [ ] Wiring gauge appropriate for expected pump current (no thin Dupont jumpers!).
- [ ] PSU, meter, fuse holder & splices kept well away from water container and tubing splash zone.
- [ ] Switch/unplug method immediately reachable to cut `12 V` power during testing.

---

## Part 3: Gate Before EVER Connecting Pump to Relay + E-STOP (`NC1`)
*(Do NOT cross this gate during Stage 3 unless **every single box** is verified with real data!)*

- [ ] Relay **DC** contact rating verified `>=` pump startup/stall current (with margin).
- [ ] Two-pole NC push-button `NC1` **DC** contact rating verified `>=` pump startup/stall current **OR** appropriately rated **DC contactor** installed (Topology B).
- [ ] Inter-pole isolation (`NC1 ↔ NC2`) verified `OL` in both pressed and released states.
- [ ] Relay verified to default **OFF** on ESP32 boot/reset (`T6.2`).
- [ ] `GPIO25` verified to detect button press **and** broken `NC2` wire and stay latched (`T7.4`/`T7.5`).
- [ ] Never bypass the emergency stop or test relay with pump before verifying DC load ratings.

---

## Sign-Off
| Gate | Date | Verified By | Status |
|---|---|---|---|
| Part 1 — Low-Voltage Logic Safe | *(Pending)* | | NOT VERIFIED |
| Part 2 — Isolated `12 V` Pump Safe | *(Pending)* | | NOT VERIFIED |
| Part 3 — DC Switching Ratings Gate | *(Pending)* | | NOT VERIFIED |
