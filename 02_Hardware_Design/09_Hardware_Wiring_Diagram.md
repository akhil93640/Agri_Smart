# 09 — Complete Hardware Wiring Diagrams

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Revised Design Baseline (**Not Yet Physically Assembled or Tested**)  
**Last Updated:** 2026-12-28

> **Diagram Reading Guide:**
> - **Solid arrows** = electrical wire / power / signal connection.
> - **Dashed arrows** = mechanical coupling or manual human action.
> - **No rain sensor / `GPIO35`** — completely removed in Stage 2A.
> - **Status LED GPIOs (`18`, `19`, `23`)** are **proposed** pending physical board verification.
> - Detailed wire IDs are in [02_GPIO_and_Wiring_Table.md](02_GPIO_and_Wiring_Table.md).

---

## 1. Master System Wiring Diagram

```mermaid
flowchart TB
    subgraph LOGIC_PWR["5V / 3.3V Logic Supply Domain"]
        PSU5["Regulated 5V DC PSU<br/>(or USB 5V on bench)"]
        BUS5["+5V_LOGIC Bus"]
        GNDL["GND_LOGIC Star Bus"]
        ESP["ESP32 DevKit V1<br/>(3.3V Logic Max!)"]
        BUS3["+3V3_LOGIC Bus<br/>(from ESP32 3V3 pin)"]

        PSU5 -- "+5V" --> BUS5
        PSU5 -- "0V" --> GNDL
        BUS5 -- "VIN (or USB, not both)" --> ESP
        ESP -- "GND" --> GNDL
        ESP -- "3V3" --> BUS3
    end

    subgraph SENSORS["Sensors (3.3V Safe Domain)"]
        SOIL["Capacitive Soil Sensor<br/>(Verify 3.3V compat!)"]
        DHT["DHT22 Temp & Humidity<br/>(Pull-up 4.7k–10kΩ if bare)"]

        BUS3 --> SOIL
        GNDL --> SOIL
        SOIL -- "AOUT (0–3.3V) → GPIO34" --> ESP

        BUS3 --> DHT
        GNDL --> DHT
        DHT -- "DATA (3.3V) → GPIO4" --> ESP
    end

    subgraph LEDS["3 Status LEDs (Proposed Pins — 220–330Ω Each!)"]
        RLED["R_red (220–330Ω) → Red LED<br/>(Pump ON / E-STOP Blink)"]
        GLED["R_grn (220–330Ω) → Green LED<br/>(System Ready / Normal)"]
        YLED["R_yel (220–330Ω) → Yellow LED<br/>(Low Moisture / Fault Blink)"]

        ESP -- "GPIO18 (proposed)" --> RLED --> GNDL
        ESP -- "GPIO19 (proposed)" --> GLED --> GNDL
        ESP -- "GPIO23 (proposed)" --> YLED --> GNDL
    end

    subgraph DISPLAY["16x2 I2C LCD (With Recommended Level Shifter)"]
        LS["Bidirectional I2C Level Shifter<br/>(LV=3.3V | HV=5V)"]
        LCD["16x2 I2C LCD Backpack<br/>(Addr: 0x27 / 0x3F — Verify)"]

        BUS3 -- "LV" --> LS
        BUS5 -- "HV" --> LS
        GNDL -- "GND" --> LS
        BUS5 -- "VCC (5V)" --> LCD
        GNDL -- "GND" --> LCD

        ESP -- "GPIO21 (SDA) ↔ LV1" --> LS
        ESP -- "GPIO22 (SCL) ↔ LV2" --> LS
        LS -- "HV1 ↔ SDA" --> LCD
        LS -- "HV2 ↔ SCL" --> LCD
    end

    subgraph ESTOP_SENSE["2NC Push-Button Pole 2 (NC2 — 3.3V Sense Only!)"]
        R1["R1 Pull-Up: 10 kΩ"]
        C1["C1 Optional: 100 nF"]
        NC2["2NC Push-Button: NC2<br/>(Isolated from 12V!)"]

        BUS3 --> R1
        R1 -- "Sense Node → GPIO25" --> ESP
        R1 --> NC2 --> GNDL
        R1 -. "optional" .- C1 -.-> GNDL
    end

    subgraph RELAY_CTRL["Relay Control Side (Verify Type A–D!)"]
        REL_IN["Relay Module Control Side<br/>(IN, VCC/JD-VCC, GND)"]

        ESP -- "GPIO26 → IN (Verify ≤3.3V!)" --> REL_IN
        BUS5 -- "5V Coil Supply*" --> REL_IN
        GNDL -- "GND" --> REL_IN
    end

    subgraph PUMP_DOMAIN["12V DC Pump Power Domain (Isolated from ESP32!)"]
        PSU12["Regulated 12V DC PSU<br/>(Rating: TO VERIFY)"]
        FUSE["Inline DC Fuse<br/>(Rating: TO VERIFY)"]
        NC1["2NC Push-Button: NC1<br/>(or Rated DC Contactor NO**)"]
        REL_SW["Relay Contacts<br/>COM → NO (NC Empty!)"]
        PUMP["12V DC Mini Water Pump<br/>(Water Container → Tubing)"]
        DIODE["Flyback Diode (e.g. 1N4007)<br/>Cathode Band → Pump (+)"]

        PSU12 -- "+12V" --> FUSE --> NC1 --> REL_SW --> PUMP
        PUMP -- "Direct GND_12V Return" --> PSU12
        DIODE --- PUMP
    end

    NC1 -. "Mechanical Coupling<br/>(Single 2NC Push-Button)" .- NC2
    REL_IN -. "Magnetic Isolation<br/>(Coil → Contacts)" .- REL_SW
```

*\*If Relay Module is Type B (`JD-VCC` optocoupled): remove jumper, wire `+5V_LOGIC` to `JD-VCC` and `+3V3_LOGIC` to `VCC` — see [05_Relay_and_Pump_Connection.md](05_Relay_and_Pump_Connection.md).*  
*\*\*If `NC1` DC contact rating is insufficient for pump startup/stall current, use **Topology B** below (rated DC contactor).*

---

## 2. Topology B — Rated DC Contactor Safety Option (If `NC1` Rating Is Insufficient)

```mermaid
flowchart LR
    F1["Fused +12V"] --> NC1["2NC Push-Button NC1<br/>(Low Coil Current Only)"]
    NC1 --> COIL["12V DC Contactor Coil (+)<br/>+ Flyback Diode"]
    COIL --> G1["GND_12V"]

    F2["Fused +12V"] --> CNO["Contactor Power Contacts (NO)<br/>(Rated ≥ Pump Startup/Stall)"]
    CNO --> RCOM["Relay COM → NO → Pump (+)"]

    COIL -. "opens immediately<br/>when button pressed" .- CNO
```

---

## 3. Quick ESP32 Pinout Reference Sketch

```text
                       ┌─────────────────────────┐
   Soil AOUT (≤3.3V)  ─┤ GPIO34 (ADC1_CH6)       │
   E-STOP NC2 + 10kΩ  ─┤ GPIO25 (Input, Fail-Hi) │
   Relay IN  (≤3.3V)  ─┤ GPIO26 (Output, BootOFF)│
   Red LED + 220–330Ω ─┤ GPIO18 (Proposed Out)   │
   Green LED+220–330Ω ─┤ GPIO19 (Proposed Out)   │
                       │    ESP32 DevKit V1      │
   Yellow LED+220–330Ω─┤ GPIO23 (Proposed Out)   │
   DHT22 DATA (3.3V)  ─┤ GPIO4  (Digital I/O)    │
   LCD SDA (via LS)   ─┤ GPIO21 (I2C SDA)        │
   LCD SCL (via LS)   ─┤ GPIO22 (I2C SCL)        │
                       │   3V3   GND   VIN (5V)  │
                       └────┬─────┬───────┬──────┘
                            │     │       │
                      +3V3_LOGIC  │   +5V_LOGIC (or USB, not both)
                              GND_LOGIC
```

*(Note: Physical pin order varies between 30-pin and 38-pin DevKit V1 boards — always follow printed silkscreen labels!)*

---

## 4. Optional Voltage Divider (ONLY If Capacitive Soil Sensor Runs at `5 V`)

```text
   Soil Sensor AOUT (0–5.0 V max)
             │
           [10 kΩ]   (R_top)
             │
             ├──────────────► ESP32 GPIO34
             │                Max = 5.0 V × 15 / (10 + 15) = 3.0 V (SAFE!)
           [15 kΩ]   (R_bottom)
             │
         GND_LOGIC
```

*(Do **NOT** install if soil sensor is powered at `3.3 V`!)*

---

## 5. Physical Plumbing & Manual Measurement Layout

```mermaid
flowchart LR
    CONT["Water Container<br/>(NO tank-level / ultrasonic sensor)"]
    PUMP["12V DC Mini Pump"]
    PIPE["Water Tubing<br/>(Anti-siphon outlet height)"]
    POT["Crop / Soil Bed<br/>(Soil Sensor at Root Zone,<br/>Away from Direct Drip)"]
    JUG["Graduated Measuring Jug<br/>(Manual Water Reading → Web Dashboard)"]

    CONT --> PUMP --> PIPE --> POT
    JUG -. "Manual Pre/Post Volume Check<br/>(NO flow / YF-S201 sensor)" .-> CONT
```

---

## 6. COMPONENT SPECIFICATIONS TO VERIFY

- [ ] Confirm ESP32 DevKit V1 silkscreen includes `GPIO34`, `GPIO4`, `GPIO26`, `GPIO25`, `GPIO21`, `GPIO22`, and proposed `GPIO18`, `GPIO19`, `GPIO23`.
- [ ] Confirm capacitive soil sensor operates at `3.3 V` (or add the optional `10 kΩ / 15 kΩ` divider).
- [ ] Confirm 16x2 I2C LCD pull-up voltage (level shifter expected for `5 V` backpacks).
- [ ] Confirm Relay Module Type (`A`/`B`/`C`/`D`) and whether an NPN buffer is needed on `GPIO26`.
- [ ] Confirm two-pole NC push-button `NC1` DC contact rating (Topology A direct vs. Topology B DC contactor).
- [ ] Confirm LED forward voltages (`V_f`) and individual `220–330 Ω` resistors.
- [ ] Confirm `12 V` PSU rating, inline DC fuse rating, and flyback diode rating after verifying pump current.
