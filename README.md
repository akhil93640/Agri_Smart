# AGRI SMART

**Project Title:** IoT-Based Smart Irrigation, Crop Monitoring and Water Efficiency Management System  
**Tagline:** *Smart Irrigation. Better Agriculture. Efficient Water Usage.*  
**Project Type:** Community Engineering Project (Built from Scratch)  
**Current Phase:** Stage 6 — ESP32 and website API integration (live status verified over Wi-Fi; physical sensor/actuator wiring and tests remain pending)

---

## 1. Project Overview

**AGRI SMART** is a safety-first, ESP32-based smart irrigation and environmental monitoring system designed to help small-scale farmers, home growers, and community gardens optimize water usage while protecting crops from under- and over-watering.

The system continuously monitors soil moisture, ambient temperature, and relative humidity. It automates a 12V DC mini water pump using configurable, soil-calibrated hysteresis thresholds (`< 30%` start, `>= 45%` stop initial values) while enforcing strict hardware and software safety interlocks (two-pole NC emergency STOP push-button, sensor fault detection, and maximum pump runtime protection). Three status LEDs and a 16x2 I2C LCD provide instant local visibility, while a responsive web dashboard hosted directly on the ESP32 provides live monitoring, manual override controls, alerts, historical trends, manual water-consumption logging (measured with a graduated measuring jug), and water-saving efficiency calculations.

> **Data Integrity Commitment:** Actual hardware mode never generates or injects fake sensor readings. If simulation mode is ever used during UI/API development, it will be strictly isolated and unmistakably labeled as `SIMULATION`.

For full background, requirements, and methodology, see [`01_Project_Documentation/01_Project_Overview.md`](01_Project_Documentation/01_Project_Overview.md).

---

## 2. Explicit Scope Restrictions

To keep the hardware reliable, cost-effective, and aligned with community project requirements, the following components and features are **explicitly excluded** from AGRI SMART:

- No water tank-level monitoring
- No ultrasonic sensors
- No drainage monitoring
- No water-flow sensors
- No YF-S201 flow sensor
- No rain sensor or rain detection functionality *(removed in Stage 2A)*

Water consumption is measured **manually using a graduated measuring jug** and logged by the operator on the web dashboard for water-efficiency analysis.

---

## 3. Hardware Summary & Proposed GPIO Allocation

### Essential Hardware Summary
*(Full 23-item BOM separating Essential vs. Optional/Recommended parts is in [`02_Hardware_Design/01_Complete_Component_List.md`](02_Hardware_Design/01_Complete_Component_List.md). Component ownership is not assumed until physically confirmed.)*

- ESP32 DevKit V1 (main microcontroller & embedded web server)
- Capacitive soil moisture sensor (analog)
- DHT22 temperature and humidity sensor
- 16x2 I2C LCD display
- Relay module
- 12V DC mini water pump
- Two-pole NC (2NC) emergency STOP push-button
- Three status LEDs (Red, Green, Yellow) + individual `220–330 Ω` current-limiting resistors
- Separate 12V pump power supply & 5V logic/relay supply (ratings pending physical verification)
- Inline DC fuse + fuse holder, flyback diode, `10 kΩ` resistors, wiring accessories
- Bidirectional I2C level shifter (if required after LCD pull-up voltage check)
- Water container, water tubing, graduated measuring jug, and project enclosure

### Final Proposed GPIO Allocation

> **Note:** LED GPIO assignments (`GPIO18`, `GPIO19`, `GPIO23`) are **proposed** until the actual ESP32 board and wiring are physically verified.

| Component | Signal | ESP32 GPIO | Direction / Type | Status / Notes |
|---|---|---|---|---|
| Capacitive Soil Moisture Sensor | `AOUT` | **GPIO34** | Input (`ADC1_CH6`) | Input-only; Wi-Fi safe (`ADC1`). Verify `<= 3.3 V`. |
| DHT22 Sensor | `DATA` | **GPIO4** | Digital I/O | Verify `3.3 V` pull-up resistor. |
| Relay Module | `IN` | **GPIO26** | Digital Output | Verify active-LOW/HIGH, trigger voltage & safe boot state. |
| Two-Pole Push-Button (`NC2`) | Monitor Sense | **GPIO25** | Digital Input | External `10 kΩ` pull-up to `3.3 V`; `LOW`=OK, `HIGH`=STOP/wire break. |
| 16x2 I2C LCD | `SDA` | **GPIO21** | I2C Data | Verify `3.3 V`-safe pull-up levels / use level shifter. |
| 16x2 I2C LCD | `SCL` | **GPIO22** | I2C Clock | Verify `3.3 V`-safe pull-up levels / use level shifter. |
| Red LED | Pump ON / Alert | **GPIO18** | Digital Output | **Proposed** — via `220–330 Ω` resistor. |
| Green LED | System Ready | **GPIO19** | Digital Output | **Proposed** — via `220–330 Ω` resistor. |
| Yellow LED | Low Moisture / Attention | **GPIO23** | Digital Output | **Proposed** — via `220–330 Ω` resistor. |

---

## 4. Initial Automatic Irrigation Logic

All moisture thresholds are **initial values** and **must be calibrated with actual soil** in Stage 8 before deployment.

| Condition | Initial Rule | System Action |
|---|---|---|
| Low soil moisture | Soil moisture `< 30%` | Start irrigation in `AUTO` mode **only if** all safety conditions are satisfied |
| Target moisture reached | Soil moisture `>= 45%` | Stop irrigation |
| Hysteresis band | `30% <= moisture < 45%` | Maintain previous pump state (prevents rapid cycling) |
| Sensor fault | Invalid/NaN/out-of-range/stale reading | Stop pump, disable `AUTO` irrigation, show fault alert & Yellow fast-blink LED |
| Emergency STOP | Two-pole NC push-button pressed / `NC2` open | Physically interrupt pump power **and** latch emergency state in firmware (Red fast-blink LED; no auto-restart) |
| Maximum pump runtime | Continuous run `>= Max Runtime` | Force-stop pump and raise timeout alert |
| Manual pump control | Operator START/STOP via website | **Must obey** Emergency STOP and all hardware safety protections |

---

## 5. Folder Structure

```text
AGRI_SMART/
├── 01_Project_Documentation/     # Overview, architecture, roadmap, assumptions & open decisions
├── 02_Hardware_Design/           # Schematics, wiring diagrams, BOM, power budget, safety checks
├── 03_ESP32_Firmware/            # Stage 3 test sketches and Stage 4 production ESP32 firmware
├── 04_Website/                   # ESP32-hosted responsive dashboard (HTML/CSS/JS assets)
├── 05_API_Integration/           # REST/JSON API contract, payload schemas, integration notes
├── 06_Testing_and_Calibration/   # Unit, sensor, actuator, safety tests & soil calibration logs
├── 07_Experimental_Results/      # Real-world irrigation trials, manual jug logs, efficiency analysis
├── 08_Final_Report/              # Final report, presentation slides, demo checklist & photos
└── README.md                     # This file — master project index and progress tracker
```

---

## 6. Development Progress & Roadmap

| Stage | Title | Primary Folder | Status |
|---|---|---|---|
| **Stage 1** | Project architecture and documentation | `01_Project_Documentation/` | Completed (Revised in Stage 2A) |
| **Stage 2 / 2A** | Hardware design, wiring diagrams, revision & component verification | `02_Hardware_Design/` | Design Revision Complete (Components confirmed available; electrical specs pending Stage 3 measurement) |
| **Stage 3** | Individual sensor, indicator and actuator testing | `03_ESP32_Firmware/Component_Tests/`, `06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/` | **IN PROGRESS** *(Sketches & docs ready — physical tests `NOT TESTED`)* |
| **Stage 4** | Complete ESP32 firmware | `03_ESP32_Firmware/` | Pending |
| **Stage 5** | Website dashboard development | `04_Website/` | **Implemented and browser-verified** — live dashboard UI, alerts and browser water log |
| **Stage 6** | ESP32 and website API integration | `05_API_Integration/` | **Implemented; Wi-Fi status verified** — `GET /api/status` returned HTTP 200 with all seven fields from `http://10.155.122.243`; CORS `*`. Pump commands were not activated during verification. |
| **Stage 7** | Hardware and software integration testing | `06_Testing_and_Calibration/` | **Pending** — physical sensor/actuator wiring and end-to-end hardware tests remain to be completed |
| **Stage 8** | Calibration and real-world irrigation experiments | `06_Testing_and_Calibration/`, `07_Experimental_Results/` | Pending |
| **Stage 9** | Water efficiency analysis | `07_Experimental_Results/` | Pending |
| **Stage 10** | Final documentation, presentation and demonstration preparation | `08_Final_Report/` | Pending |

Detailed stage gates, deliverables, and exit criteria are maintained in [`01_Project_Documentation/03_Development_Roadmap.md`](01_Project_Documentation/03_Development_Roadmap.md).

---

## 7. Key Documentation Links

- [Project Overview & Requirements](01_Project_Documentation/01_Project_Overview.md)
- [System Architecture, LED Priority & Control Logic](01_Project_Documentation/02_System_Architecture.md)
- [10-Stage Development Roadmap](01_Project_Documentation/03_Development_Roadmap.md)
- [Assumptions, Risks & Open Technical Decisions](01_Project_Documentation/04_Assumptions_and_Open_Decisions.md)
- [Hardware Design & Wiring Documentation (Stage 2 / 2A)](02_Hardware_Design/README.md)
- [Stage 3 Component Test Sketches](03_ESP32_Firmware/Component_Tests/README.md)
- [Stage 3 Testing Plan, Procedures & Results Record](06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/README.md)
- [Live ESP32 REST/JSON API Contract](05_API_Integration/API_Contract.md)

---

## 8. Working Principles & Safety Guidelines

1. **No rushed development:** Complete and verify each stage before advancing to the next.
2. **Hardware safety first:** Two-pole NC push-button must interrupt pump power independently of software (or drive an appropriately rated DC contactor if button contacts are insufficient). Never expose ESP32 GPIOs (`3.3 V` max) to `5 V` or `12 V` signals.
3. **Real data integrity:** Never substitute mock/fake readings in hardware mode.
4. **Traceable changes:** Preserve working code and document every hardware verification, calibration point, and test result.
5. **Single workspace discipline:** All project artifacts stay organized inside `AGRI_SMART/`.
