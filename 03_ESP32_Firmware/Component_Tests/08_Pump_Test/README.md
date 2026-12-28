# Test 08 — 12V DC Water Pump (Isolated Bench Test)

**No ESP32 sketch is intentionally placed in this folder.**

> **CRITICAL SAFETY RULE:**  
> **NEVER connect the 12V DC water pump directly to an ESP32 GPIO pin**, and **DO NOT connect it to the relay module** until the relay's **DC** contact rating and the two-pole NC push-button's **DC** contact rating have been physically verified against the pump's startup/stall current!

## Purpose
Test the 12V DC mini water pump **independently** using a suitable, **fused** `12 V DC` bench power supply to:
1. Confirm label/datasheet voltage, polarity, and rated current (`A`).
2. Observe startup behavior and measure steady-state running current (if a safe meter setup is available).
3. Verify water flow, tubing fit, anti-siphon outlet height, and check for leaks.
4. Measure approximate delivery volume (`mL` over a timed interval, e.g., 10–15 seconds) using the **graduated measuring jug** to inform Stage 4 max-runtime protection!

## Quick Safety Checklist
- Submersible pump? **Submerge completely before applying power!** (Never run dry.)
- Inline pump? **Keep pump body dry** (never submerge) and prime tubing safely.
- **Inline DC fuse** fitted immediately after `12 V PSU (+)`.
- **Reverse-biased flyback diode** across pump terminals (**cathode band → `Pump (+)`**).
- Electrical connections, splices, fuse holder, and PSU kept **100% dry** and away from splashing water.

For full step-by-step instructions and recording tables, see:
- [`06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/02_Test_Procedures.md`](../../../06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/02_Test_Procedures.md)
- [`06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/03_Results_Record.md`](../../../06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/03_Results_Record.md)
