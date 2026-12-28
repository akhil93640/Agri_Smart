# 06 — Sensor, Display & Status LED Installation Guide

**Project:** AGRI SMART  
**Stage:** Stage 2A — Hardware Design Revision  
**Status:** Revised Design Baseline (Physical Mounting & Voltage Checks Pending)  
**Last Updated:** 2026-12-28

> **Scope Reminder:** Confirmed hardware covers **Capacitive Soil Moisture Sensor**, **DHT22**, **16x2 I2C LCD**, and **three status LEDs** (Red, Green, Yellow). Rain sensor/detection has been **completely removed**. No tank-level, ultrasonic, drainage, or flow/YF-S201 sensors are installed.

---

## 1. Capacitive Soil Moisture Sensor (`GPIO34` / `ADC1_CH6`)

### Electrical Verification Before Connecting
- Power at **`3.3 V`** first and measure `AOUT` with a multimeter (dry air vs. damp paper towel / wet soil cup).
- **Safe condition:** `0 V <= AOUT <= 3.3 V` in all conditions.
- **If module requires `5 V`:** **DO NOT connect `AOUT` directly to `GPIO34`!** Add a resistor voltage divider (e.g., `10 kΩ` top / `15 kΩ` bottom → `5.0 V` scales to `3.0 V` max).

### Physical Installation & Waterproofing
- Insert sensing blade into soil **up to the printed white line only** — never bury upper PCB components or connector pins.
- Seal exposed cut PCB edges and top electronics area with clear nail polish / silicone conformal coating / neutral-cure silicone sealant (avoid coating unevenly after calibration; re-calibrate after sealing!).
- Place in the **active root zone**, away from the pot wall and **not** directly beneath the drip stream (prevents premature `>= 45%` stop before surrounding soil wets). Do not move the sensor after Stage 8 calibration.
- Form a **drip loop** below the sensor plug so water running along the wire drips off safely.

---

## 2. DHT22 Temperature & Humidity Sensor (`GPIO4`)

### Electrical Verification Before Connecting
- Double-check pin order (`+`/`VCC`, `OUT`/`DATA`, `−`/`GND` vary by PCB vendor; bare 4-pin AM2302 is `VCC`, `DATA`, `NC`, `GND`).
- Power from **`3.3 V`** so `DATA` pull-up never exceeds `3.3 V`.
- Confirm onboard `4.7 kΩ–10 kΩ` pull-up resistor on PCB modules; add an external resistor between `DATA` (`GPIO4`) and `+3V3_LOGIC` if using a bare 4-pin sensor.
- Poll no faster than every **2 seconds** (Stage 4 firmware).

### Physical Installation
- Mount at approximate crop/canopy height, shaded from **direct sunlight** (prevents false heat spikes) and protected from **water spray/drips** (prevents `99.9%` saturation and sensor damage).
- Keep clear of ESP32, power supply, and LCD backlight heat.

---

## 3. 16x2 I2C LCD Display (`GPIO21` SDA / `GPIO22` SCL)

### Mandatory Pull-Up Voltage Check (BEFORE Connecting ESP32!)
1. Connect **only** `5 V` and `GND` to the LCD backpack (**keep `SDA`/`SCL` disconnected from ESP32**).
2. Measure DC voltage from `SDA` to `GND` and `SCL` to `GND`.
   - Both `<= 3.3 V`: direct wiring is electrically safe (check logic HIGH reliability).
   - Either `~5 V` (most common on `PCF8574` backpacks): **MUST use a 4-channel bidirectional I2C level shifter** (`LV = 3.3 V`, `HV = 5 V`) as shown in [02_GPIO_and_Wiring_Table.md](02_GPIO_and_Wiring_Table.md).

### Physical Installation
- Mount on the enclosure front face for at-a-glance reading of live moisture, temp/humidity, pump state, and alerts.
- Keep contrast trimpot accessible (tune in Stage 3) and shield bezel edges from water spray.

---

## 4. Three Status LEDs *(Proposed: Red `GPIO18`, Green `GPIO19`, Yellow `GPIO23`)*

### Electrical Notes
- **Every LED must have its own individual series current-limiting resistor** (`220–330 Ω` typical — verify final value from actual LED forward voltage `V_f` and ESP32 GPIO safe current limits).
- Never wire LEDs directly across ESP32 GPIOs without resistors!
- Check polarity:
  - **Anode (`+`, longer leg / smaller internal cup)** → resistor → ESP32 GPIO.
  - **Cathode (`−`, shorter leg / flat rim edge)** → `GND_LOGIC`.

### Physical Panel Placement & Labeling
- Mount all three LEDs clearly visible beside the 16x2 LCD on the front panel of the enclosure using LED bezels/holders.
- Print crisp permanent labels underneath each LED:
  - **RED — `PUMP ON / E-STOP BLINK`**
  - **GREEN — `SYSTEM READY`**
  - **YELLOW — `LOW MOISTURE / FAULT`**
- Add a tiny legend card on the enclosure listing blink meanings (exact priority table in [02_System_Architecture.md](../01_Project_Documentation/02_System_Architecture.md)).

---

## 5. Water Container, Tubing & Graduated Measuring Jug Setup

- Keep the water container on a stable, level surface physically separated from electronics.
- Route water tubing cleanly without kinks; secure hose clamp/fit to pump nozzle; keep outlet positioned to prevent gravity siphoning.
- Keep the **graduated measuring jug** nearby for Stage 3 flow check and Stage 8–9 manual volume logs (read at eye level on a flat surface at bottom of meniscus).

---

## 6. COMPONENT SPECIFICATIONS TO VERIFY

- [ ] Soil sensor `AOUT` voltage measured at `3.3 V` supply (dry air vs. damp reference).
- [ ] DHT22 pinout verified & pull-up resistor confirmed (`4.7–10 kΩ`).
- [ ] 16x2 I2C LCD `SDA`/`SCL` idle voltage measured at `5 V` (direct vs. mandatory level shifter).
- [ ] I2C LCD backpack address discovered via Stage 3 scanner (`0x27` or `0x3F`).
- [ ] LED forward voltages (`V_f`), polarities, and chosen resistor values (`220–330 Ω` typical).
- [ ] Confirmation that proposed pins `GPIO18`, `GPIO19`, `GPIO23` are accessible and unobstructed on actual ESP32 board.
- [ ] Graduated measuring jug capacity and smallest graduation (`mL`).
