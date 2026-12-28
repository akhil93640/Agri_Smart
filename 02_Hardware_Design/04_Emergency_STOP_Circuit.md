# 04 — Emergency STOP Circuit Design (Two-Pole NC Push-Button)

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Revised Design Baseline (**DC Contact Rating & Physical Verification Pending**)  
**Last Updated:** 2026-12-28

> **Revision Note (Stage 2A):** Replaces any earlier mushroom-head wording with a **two-pole, normally closed (`2NC`) push-button**. Adds mandatory DC contact-rating verification and a **rated DC contactor fallback** so independent physical cutoff is never compromised.

---

## 1. Safety Principles Enforced

1. **Hardware Independence:** Pressing the two-pole NC push-button physically interrupts `+12 V DC` pump power **independently of ESP32 software** (even if firmware freezes or relay contacts weld shut).
2. **Dual-Pole Isolation:**
   - **Pole 1 (`NC1`):** Interrupts the fused `+12 V DC` pump power path **before Relay `COM`** *(directly if rated, or via a suitably rated DC contactor coil)*.
   - **Pole 2 (`NC2`):** Electrically isolated from `12 V`! Connected to ESP32 **`GPIO25`** via a `3.3 V`-safe pull-up circuit. **`12 V` can never reach `GPIO25`.**
3. **Fail-Safe Wire-Break Detection:** Both poles are **Normally Closed (`NC`)**. Pressing the button **or** breaking/disconnecting a wire opens the circuit — Pole 1 cuts power; Pole 2 drives `GPIO25 HIGH (3.3 V)` (unsafe state).
4. **3.3V-Safe Monitoring:** External **`10 kΩ` pull-up to `+3.3 V`** (`LOW` = normal closed; `HIGH` = pressed/open/broken wire).
5. **No Automatic Restart:** Emergency condition **latches in firmware**. Releasing the push-button **must never** restart the pump; a deliberate rearm/reset procedure is required after `GPIO25` returns stably `LOW`.

---

## 2. CRITICAL ELECTRICAL SAFETY CHECK — DC Contact Rating!

> **DO NOT assume the two-pole NC push-button can directly interrupt `12 V DC` pump startup/stall current!**  
> Many small panel push-buttons carry low **DC** ratings (or state **AC** ratings only — DC arcs do not self-extinguish at zero crossing like AC!).

Before wiring `NC1` directly in series with the pump:
1. Read the **DC** voltage and current rating printed on the push-button contact block / datasheet.
2. Measure/confirm the `12 V` pump's **steady-state** and **startup/stall** current.
3. Choose the matching topology below:
   - **Topology A (Direct `NC1` Cutoff):** Allowed **ONLY IF** `NC1` DC contact rating `>=` pump startup/stall current (with appropriate inductive-load margin).
   - **Topology B (Rated DC Contactor Cutoff — Required if `NC1` is underrated!):** `NC1` carries only the small **coil current** of an appropriately rated **`12 V DC` contactor** (fitted with its own flyback diode!). The contactor's heavy-duty `NO` power contacts sit in series with the fused `+12 V` supply before Relay `COM`, preserving **100% ESP32-independent physical cutoff**!

Also confirm whether the `2NC` push-button is **latching (push-lock / maintained)** or **momentary**:
- **Latching `2NC` (strongly preferred):** Holds both poles physically open until deliberately released.
- **Momentary `2NC`:** Cuts power while pressed and immediately latches `ESTOP_LATCHED` in firmware; however, releasing it lets `NC1` re-close mechanically (relying on the relay staying open in software). *Verify and document button action physically!*

---

## 3. Circuit Diagrams

### 3.1 Topology A — Direct `NC1` Interruption *(Only If `NC1` DC Rating Is Sufficient!)*

```mermaid
flowchart TB
    subgraph POLE1["POLE 1 (NC1) — Direct 12V DC Pump Cutoff (Isolated from ESP32)"]
        P1_IN["+12V PSU → Inline DC Fuse"]
        P1_SW["2NC Push-Button Block 1: NC1<br/>(Closed = Normal | Open = STOP)"]
        P1_OUT["Relay COM Terminal<br/>(NO → Pump +)"]
        P1_IN --> P1_SW --> P1_OUT
    end

    subgraph MECH["Mechanical Coupling (Single Two-Pole NC Push-Button)"]
        BTN["PRESS = Open BOTH NC1 + NC2<br/>RELEASE = Close BOTH (Firmware Stays Latched!)"]
    end

    subgraph POLE2["POLE 2 (NC2) — 3.3V Logic Monitoring (Isolated from 12V)"]
        V33["ESP32 +3.3V Rail"]
        R1["External Pull-Up Resistor<br/>R1 = 10 kΩ"]
        NODE["Sense Node<br/>(→ ESP32 GPIO25)"]
        C1["Optional EMI Cap<br/>C1 = 100 nF"]
        P2_SW["2NC Push-Button Block 2: NC2<br/>(Closed = LOW/OK | Open = HIGH/STOP)"]
        GND["GND_LOGIC"]

        V33 --> R1 --> NODE
        NODE --> P2_SW --> GND
        NODE -. "optional" .- C1 -.-> GND
    end

    BTN -. "mechanically operates" .- P1_SW
    BTN -. "mechanically operates" .- P2_SW
```

### 3.2 Topology B — DC Contactor Fallback *(Mandatory If `NC1` Rating < Pump Startup/Stall Current!)*

```mermaid
flowchart LR
    subgraph CONTROL["Low-Current 12V Contactor Coil Path"]
        F12["Fused +12V"] --> NC1B["2NC Push-Button NC1"]
        NC1B --> COIL["DC Contactor Coil (+)<br/>+ Flyback Diode"]
        COIL --> G12A["GND_12V"]
    end

    subgraph POWER["High-Current 12V Pump Path (Before Relay COM)"]
        F12P["Fused +12V"] --> C_NO["Contactor Power Contacts (NO)<br/>(Closed ONLY while NC1 closed!)"]
        C_NO --> RCOM["Relay COM → NO → Pump (+)"]
    end

    COIL -. "opens immediately<br/>when NC1 opens!" .- C_NO
```

*(Pole 2 `NC2` wiring to `GPIO25` with `10 kΩ` pull-up to `3.3 V` remains identical to Topology A!)*

---

## 4. Logic Truth Table & Failure-Mode Analysis

| Physical / Fault Condition | `NC1` (`12 V` Cutoff) | `NC2` (`GPIO25` Path) | `GPIO25` Logic | Hardware Pump Power | Firmware Action (Stage 4) |
|---|---|---|---|---|---|
| **Normal (Released, Wiring OK)** | Closed | Closed | `~0 V` (`LOW`) | Available to Relay `COM` (pump OFF unless relay energized) | Normal operation allowed (if not latched) |
| **Push-Button Pressed** | **Open** | **Open** | **`3.3 V` (`HIGH`)** | **IMMEDIATELY CUT** *(direct or via contactor drop-out)* | Relay OFF, `ESTOP_LATCHED = true`, Red LED **fast blink (4 Hz)**, Green/Yellow OFF, LCD + Web alert |
| **Push-Button Released (Before Rearm)** | Closed | Closed | `~0 V` (`LOW`) | Available to Relay `COM`, **Relay stays OFF** | **Stays in `ESTOP_LATCHED`** until deliberate rearm/reset! |
| **Broken Wire on Pole 1 (`NC1`)** | **Open** | Closed | `~0 V` (`LOW`) | **CUT (fail-safe!)** | Pump cannot run even if commanded |
| **Broken Wire on Pole 2 (`NC2`)** | Closed | **Open** | **`3.3 V` (`HIGH`)** | Relay commanded OFF | **Immediate `ESTOP_LATCHED` fault!** Red fast-blink LED + alert |
| **Broken External `10 kΩ` Resistor (`R1`)** | Closed | Closed | `0 V` | Normal | *Mitigation:* Enable backup internal `INPUT_PULLUP` on `GPIO25` in firmware so opening `NC2` still pulls `HIGH`! |
| **ESP32 Crashed / Unpowered** | Closed/Open | Closed/Open | Floating/Unpowered | Pump OFF (relay `NO` open) **AND** `NC1` still cuts power | Complete hardware fail-safe |
| **Relay Contacts Welded Closed** | Closed → **Open on press** | Closed → **Open on press** | `3.3 V` (`HIGH`) | **Pressing button still cuts pump power!** | Hardware override beats welded relay |

---

## 5. Deliberate Rearm / Reset Procedure

Clearing `ESTOP_LATCHED` requires **ALL** of the following:
1. Two-pole NC push-button is released (`NC1` and `NC2` physically closed).
2. `GPIO25` reads stable `LOW` continuously past debounce (`e.g. >= 100–250 ms`).
3. Operator performs a **deliberate rearm/reset** action (via web dashboard reset control).
4. After rearm, pump remains OFF in `MANUAL` mode (until a fresh START command) and in `AUTO` mode only starts if soil moisture & safety checks genuinely require irrigation.

---

## 6. Critical Wiring Warnings

- **NEVER connect `12 V` or `5 V` to Pole 2 (`NC2`) or `GPIO25`!**
- Confirm `NC1` and `NC2` are **electrically isolated (`OL`)** with a multimeter before applying any power.
- Verify both blocks are **Normally Closed (`NC`)**: `< 1 Ω` released, `OL` pressed. *(Do not accidentally buy/wire `1 NO + 1 NC`!)*
- If using Topology B (DC contactor), fit a **flyback diode** across the contactor coil too, and fuse the contactor coil branch appropriately.

---

## 7. COMPONENT SPECIFICATIONS TO VERIFY

- [ ] Two-pole NC push-button exact part number & confirmation of **2 independent NC blocks** (not `1 NO + 1 NC`).
- [ ] Push-button mechanical action: `[ ] Latching (maintained)` / `[ ] Momentary`.
- [ ] Inter-pole isolation check (`NC1` to `NC2` = `OL` pressed & released).
- [ ] **`NC1` DC contact voltage & current rating** vs. measured pump startup/stall current → decide **`Topology A (Direct)`** vs. **`Topology B (DC Contactor)`**.
- [ ] If Topology B selected: DC contactor model, coil voltage/current (`12 V DC`), contact rating (`>=` pump startup/stall current), and contactor flyback diode.
