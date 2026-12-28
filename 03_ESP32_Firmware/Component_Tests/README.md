# Component_Tests — Stage 3 Individual Test Sketches

**Project:** AGRI SMART  
**IDE:** Arduino IDE 2.x  
**Serial Monitor Baud Rate:** `115200` (all sketches)  
**Status:** Prepared — **NOT compiled, uploaded, or physically tested yet** *(no Arduino CLI available in this workspace)*

> These are **standalone component tests only** — do **not** wire everything together or flash full AGRI SMART firmware during Stage 3.

| # | Folder / Sketch | Target Component | GPIO(s) | External Libraries |
|---|---|---|---|---|
| 01 | `01_ESP32_Board_Test/01_ESP32_Board_Test.ino` | ESP32 DevKit V1 & Serial | List check only | None |
| 02 | `02_Soil_Moisture_Test/02_Soil_Moisture_Test.ino` | Capacitive Soil Moisture Sensor | `GPIO34` (`ADC1`) | None |
| 03 | `03_DHT22_Test/03_DHT22_Test.ino` | DHT22 Temp & Humidity | `GPIO4` | `DHT sensor library`, `Adafruit Unified Sensor` |
| 04A | `04_LCD_Test/04_I2C_Scanner/04_I2C_Scanner.ino` | I2C Address Scanner | `GPIO21` / `GPIO22` | None (`Wire`) |
| 04B | `04_LCD_Test/04_LCD_Display_Test/04_LCD_Display_Test.ino` | 16x2 I2C LCD Display & Backlight | `GPIO21` / `GPIO22` | `LiquidCrystal I2C` (Frank de Brabander) |
| 05 | `05_LED_Test/05_LED_Test.ino` | Red / Green / Yellow Status LEDs | `GPIO18`/`19`/`23` *(proposed)* | None |
| 06 | `06_Relay_Test/06_Relay_Test.ino` | Relay Module (**no pump!**) | `GPIO26` | None |
| 07 | `07_ESTOP_Test/07_ESTOP_Test.ino` | 2NC Push-Button (`NC2` sense + latch) | `GPIO25` | None |
| 08 | `08_Pump_Test/README.md` | 12V DC Pump (**isolated PSU — no ESP32!**) | N/A | N/A |

Follow the detailed procedures, safety checks, and results sheet in [`06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/`](../../06_Testing_and_Calibration/Stage_3_Individual_Component_Tests/README.md).
