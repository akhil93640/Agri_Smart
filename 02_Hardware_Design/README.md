# 02_Hardware_Design

**Status:** Stage 2A Hardware Design Revision **Complete** *(Physical Inspection, Component Confirmation & Assembly Pending — Not Yet Tested)*  
**Last Updated:** 2026-12-28

> **Important Notice:** All schematics, wiring tables, and safety checklists in this folder reflect the **Stage 2A revised design baseline** (no rain sensor, three status LEDs on proposed `GPIO18`/`19`/`23`, and two-pole NC push-button E-STOP with DC contactor safety option). Physical hardware has **not** been assembled, measured, or energized yet. Complete all **`COMPONENT SPECIFICATIONS TO VERIFY`** items and sign off [08_Hardware_Safety_Checklist.md](08_Hardware_Safety_Checklist.md) before proceeding to Stage 3.

---

## Documents in This Folder

| File | Description |
|---|---|
| [01_Complete_Component_List.md](01_Complete_Component_List.md) | Revised 23-item BOM clearly separating Essential vs. Optional/Recommended components, Arduino IDE 2.x tooling & verification items |
| [02_GPIO_and_Wiring_Table.md](02_GPIO_and_Wiring_Table.md) | Final proposed 9-GPIO allocation (`GPIO35` removed; `GPIO18`/`19`/`23` proposed for LEDs) and wire-by-wire table |
| [03_Power_Supply_Architecture.md](03_Power_Supply_Architecture.md) | Separate `12 V` / `5 V` vs. single+buck evaluation, updated current budget framework (with LEDs, no rain sensor), grounding & EMI strategy |
| [04_Emergency_STOP_Circuit.md](04_Emergency_STOP_Circuit.md) | Two-pole NC (`2NC`) push-button E-STOP circuit (`NC1` + `NC2`), DC contact rating check, rated **DC contactor fallback**, truth table & rearm rules |
| [05_Relay_and_Pump_Connection.md](05_Relay_and_Pump_Connection.md) | `COM`/`NO` switching, Relay Types A–D, DC inductive rating warning, flyback diode, contactor integration & anti-siphon safety |
| [06_Sensor_Installation_Guide.md](06_Sensor_Installation_Guide.md) | Electrical checks, waterproofing & placement for Soil, DHT22, 16x2 I2C LCD, 3 Status LEDs & plumbing/jug |
| [07_Hardware_Assembly_Guide.md](07_Hardware_Assembly_Guide.md) | Step-by-step unpowered phased assembly guide including status LEDs and two-pole NC push-button |
| [08_Hardware_Safety_Checklist.md](08_Hardware_Safety_Checklist.md) | Pre-power-on multimeter, DC contact rating, LED resistor, isolation & first-power-up sign-off checklist |
| [09_Hardware_Wiring_Diagram.md](09_Hardware_Wiring_Diagram.md) | Revised Mermaid wiring diagrams (3 LEDs, 2NC push-button, DC contactor option, optional `5 V → 3 V` divider & plumbing) |
