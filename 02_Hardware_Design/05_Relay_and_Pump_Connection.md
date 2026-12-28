# 05 — Relay Module & 12V DC Pump Connection

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Revised Design Baseline (Physical Relay, Push-Button & Pump Inspection Pending)  
**Last Updated:** 2026-12-28

---

## 1. High-Current Switching Topology

```mermaid
flowchart LR
    PSU12["12V DC PSU (+)"] --> FUSE["Inline DC Fuse<br/>(Rating: TO VERIFY)"]
    FUSE --> NC1["2NC Push-Button NC1<br/>(or Rated DC Contactor NO*)"]
    NC1 --> COM["Relay COM"]
    COM -. "Closes ONLY when<br/>Relay Energized" .- NO["Relay NO<br/>(Normally Open)"]
    NO --> PP["Pump (+) Terminal"]
    PP --> PN["Pump (−) Terminal"]
    PN --> PSU12N["12V DC PSU (− / GND_12V)"]

    DIODE["Flyback Diode (e.g., 1N4007)<br/>Cathode band → Pump (+)<br/>Anode → Pump (−)"]
    DIODE --- PP
    DIODE --- PN
```

*\*If the two-pole NC push-button `NC1` DC contact rating is insufficient for pump startup/stall current, use `NC1` to control a **suitably rated DC contactor** whose `NO` power contacts sit in this exact position before Relay `COM` (see [04_Emergency_STOP_Circuit.md](04_Emergency_STOP_Circuit.md)).*

### Key Safety Decisions
1. **Use `COM` and `NO` (Normally Open):** Leave `NC` empty and insulated. If the ESP32 loses power, resets, or crashes, the relay relaxes open and the pump **stops**.
2. **Physical E-STOP Interruption sits BEFORE `COM`:** Independent power break even if relay contacts stick/weld closed.
3. **Inline DC Fuse sits BEFORE the E-STOP interruption:** Protects wiring, button/contactor contacts, relay contacts, and the `12 V` PSU against short circuits.
4. **Reverse-biased Flyback Diode across Pump:** Suppresses inductive kickback when the pump turns off.

---

## 2. Verifying Your Relay Module Type (Critical for ESP32 `3.3 V`!)

Identify which relay type you physically have **before** connecting `GPIO26`:

| Relay Module Type | Coil Supply | Trigger Polarity | Direct ESP32 `GPIO26` Safe? | Recommended Wiring |
|---|---|---|---|---|
| **Type A: 3.3V-coil / 3.3V-logic module** | `5 V` or `3.3 V` (per spec; don't overload ESP32 `3V3`!) | Check board (`LOW` or `HIGH`) | Usually Yes (verify idle `IN <= 3.3 V`) | Direct `GPIO26 → IN` once measured `<= 3.3 V`. |
| **Type B: 5V optocoupled (`JD-VCC` jumper)** | Remove jumper: `JD-VCC = +5V` (coil), `VCC = +3.3V` (opto LED) | Usually **Active-LOW** | **YES when `VCC = 3.3 V`!** *(Beware: if `VCC = 5 V`, `IN` can pull `GPIO26 > 3.3 V` and may fail to turn OFF!)* | Remove `JD-VCC` jumper → `+5V_LOGIC` to `JD-VCC`, `GND_LOGIC` to `GND` (coil side); ESP32 `+3V3_LOGIC` to `VCC`, `GPIO26` to `IN`. Verify opto triggers cleanly at `3.3 V` in Stage 3. |
| **Type C: Standard 5V transistor-triggered (`Active-HIGH`, non-optocoupled)** | `+5 V` | **Active-HIGH** | Verify threshold! Some boards need `> 3.3 V` to switch cleanly. | Test in Stage 3; if `3.3 V` is unreliable, add NPN driver (`2N2222`/`BC547` + `1 kΩ` base resistor). |
| **Type D: Standard 5V transistor-triggered (`Active-LOW`, no `JD-VCC`)** | `+5 V` | **Active-LOW** | **CAUTION — Risk of `> 3.3 V` on `GPIO26`!** | Measure idle `IN` voltage powered at `5 V`. If `IN > 3.3 V`, use an NPN transistor/buffer between `GPIO26` and `IN`! |

### Boot-Time Glitch & Safe Initialization Rule
- On ESP32 reset, `GPIO26` briefly floats before `setup()` runs.
- **In firmware (Stage 4):** Write the **safe OFF level** before/immediately with `pinMode(RELAY_PIN, OUTPUT)`.
- **In hardware:** Confirm during Stage 3 bench testing (with pump **disconnected**) that resetting/powering the ESP32 does **not** click the relay ON.

---

## 3. Contact Rating vs. Inductive DC Pump Load

> **Critical Warning:**  
> Many hobbyist relays state **`10A 250VAC / 10A 30VDC`** (resistive rating). A **12V DC water pump is an inductive motor load** with high startup inrush surge and DC turn-off arcing (DC arcs do not self-extinguish at zero-crossing like AC!).

Check **both** switching elements in series with the pump:
1. **Relay DC contact rating** vs. pump steady-state and startup/stall current.
2. **Two-pole NC push-button (`NC1`) DC contact rating** vs. pump steady-state and startup/stall current (**use a rated DC contactor if insufficient**).
3. Always install the **reverse-biased flyback diode** across pump terminals to suppress arcing and EMI resets.

---

## 4. Flyback Diode Installation

```text
   Relay NO ─────┬───────────────► Pump (+) [Verify Polarity]
                 │
               ┌─┴─┐
               │ ▲ │   Flyback Diode (e.g., 1N4007 or rated Schottky)
               │─┬─│   *** CATHODE BAND (stripe) points to Pump (+) ***
                 │
   PSU 12V (−) ──┴───────────────► Pump (−) [Verify Polarity]
```

- **Warning:** Reversing the diode shorts `+12 V` directly to `GND_12V` and blows the fuse (or damages diode/PSU!).
- **Placement:** As close to the pump terminals as practical without exposing unsealed joints to water (for a submersible pump, mount inside the dry junction box outside the container).

---

## 5. Pump & Plumbing Safety Notes

- Never run a submersible pump dry; never submerge a non-submersible inline pump.
- Because water tank-level/ultrasonic sensors are explicitly excluded, **maximum pump runtime protection** in firmware + visual water checks are the primary dry-run safeguards.
- **Anti-siphon positioning:** Keep irrigation tubing outlet above max container water level (or include an air gap) so water cannot siphon by gravity after the pump stops.
- Keep all `12 V` terminals, relay board, contactor (if used), flyback diode, and PSUs elevated and splash-protected.

---

## 6. COMPONENT SPECIFICATIONS TO VERIFY

- [ ] Relay cube part number & stamped **DC** contact rating (`V DC`, `A`).
- [ ] Relay board coil voltage (`5 V` vs `3.3 V`) & energized coil current (`mA`).
- [ ] Relay trigger polarity (`Active-LOW` vs `Active-HIGH`) & `JD-VCC` jumper presence.
- [ ] Measured idle voltage at relay `IN` pin (unconnected to ESP32) to verify `<= 3.3 V` safety.
- [ ] Two-pole NC push-button `NC1` DC contact rating vs. pump startup/stall current (confirm Topology A direct vs. Topology B DC contactor).
- [ ] Pump type (submersible vs inline), operating current (`A`), **startup/stall current (`A`)**, and wire polarity.
- [ ] Flyback diode part number & current/voltage rating (`V_R >= 40 V`, `I_F` matched to pump).
- [ ] Confirm submersible pump splice & flyback diode stay completely dry outside the water container.
