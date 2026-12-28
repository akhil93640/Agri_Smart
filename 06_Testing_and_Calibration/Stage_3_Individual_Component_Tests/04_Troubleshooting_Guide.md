# 04 — Stage 3 Troubleshooting Guide

**Project:** AGRI SMART  
**Stage:** Stage 3 — Individual Component Testing  
**Last Updated:** 2026-12-28

---

## 1. ESP32 Upload & Serial Issues (`T1`)
| Symptom | Likely Cause | Fix |
|---|---|---|
| No COM port appears in Arduino IDE 2.x | Charge-only USB cable or missing USB-UART driver | Swap to a known **data** USB cable; install `CP2102` or `CH340` driver matching your board chip. |
| Upload stuck on `Connecting........_____` | Board not entering bootloader mode | Hold **BOOT** button for 1–2 s when `Connecting...` appears; release once flashing starts. |
| Garbage symbols in Serial Monitor | Baud rate mismatch | Set Serial Monitor strictly to **`115200` baud** (matches all Stage 3 sketches). |
| `Board brownout detector was triggered` | Weak USB cable/port or short on breadboard | Disconnect external loads, swap cable/port; test ESP32 bare first. |

## 2. Capacitive Soil Moisture Sensor (`T2`)
| Symptom | Likely Cause | Fix |
|---|---|---|
| ADC stuck near `0` or `4095` | Loose wire, wrong pin, swapped `VCC`/`GND`, or dead sensor | Verify `AOUT → GPIO34`, check `VCC`/`GND` with multimeter, confirm `AOUT` moves between dry and wet. |
| Large noisy spread (`> 200` counts) | Loose jumper, poor ground, or unshielded wire near PSU | Re-seat breadboard pins, shorten leads, keep away from power bricks/motors. |
| Reading barely changes dry → wet | Sensor needs `5 V` (some v1.2 clone regulator quirk) | Test at `5 V` with `AOUT` **disconnected**; if it responds properly, add `10 kΩ / 15 kΩ` voltage divider before `GPIO34`! |

## 3. DHT22 Sensor (`T3`)
| Symptom | Likely Cause | Fix |
|---|---|---|
| Continuous `NaN` / `TIMEOUT` | Wrong pin order, missing pull-up resistor, or bad wire | Double-check pin labels (`VCC`/`DATA`/`GND`), confirm `4.7 kΩ–10 kΩ` pull-up from `GPIO4` to `3.3 V`. |
| Intermittent `NaN` | Loose breadboard contact or long noisy cable | Check continuity, keep cable short, ensure poll interval stays `>= 2 s`. |
| Humidity stuck at `99.9%` | Condensation / water spray on sensing element | Dry gently at room temp (no high heat!); keep shielded from water spray. |

## 4. 16x2 I2C LCD (`T4`)
| Symptom | Likely Cause | Fix |
|---|---|---|
| Scanner finds `0` devices | Swapped `SDA`/`SCL`, missing `GND`, missing `5 V`, or broken level shifter | Verify `SDA → GPIO21`, `SCL → GPIO22`, `LV=3.3V`, `HV=5V`, shared `GND`, and backlight jumper seated. |
| Backlight ON, screen completely blank or solid white squares | Contrast pot misadjusted or wrong I2C address | Slowly turn the blue potentiometer on backpack; confirm `LCD_I2C_ADDR` matches scanner output. |
| Compile error on `lcd.init()` | Different `LiquidCrystal_I2C` library fork installed | Replace `lcd.init();` with `lcd.begin();` or install **LiquidCrystal I2C** by Frank de Brabander. |

## 5. Three Status LEDs (`T5`)
| Symptom | Likely Cause | Fix |
|---|---|---|
| One LED does not light | Reversed polarity, wrong GPIO, or faulty breadboard row | Flip LED legs (long leg Anode `+` → resistor → GPIO; flat edge Cathode `−` → `GND`); verify row continuity. |
| LED very dim | Resistor too high (`kΩ` instead of `Ω`!) | Confirm color bands are **`220–330 Ω`**, not `220 kΩ` or `10 kΩ`! |
| Wrong color lights up | Wires swapped on `GPIO18`/`19`/`23` | Match Red=`18`, Green=`19`, Yellow=`23` carefully. |

## 6. Relay Module (`T6`)
| Symptom | Likely Cause | Fix |
|---|---|---|
| Relay clicks ON for `1` s during ESP32 boot/reset | Wrong `RELAY_ACTIVE_LOW` setting or floating `GPIO26` glitch | Flip `RELAY_ACTIVE_LOW` if inverted; confirm `digitalWrite(RELAY_PIN, RELAY_OFF_LEVEL)` executes before `pinMode`. Add external pull-up/down matching OFF state if needed. |
| LED on relay turns ON, but **no mechanical click** | Insufficient coil power (e.g., 5V coil fed from `3.3 V` or weak supply) | Feed coil (`JD-VCC` / `VCC`) from regulated `5 V` — never draw 5V coil current from ESP32 `3V3`. |
| Relay stays stuck ON or heats ESP32 pin | `5 V` active-LOW `IN` sourcing `> 3.3 V` into `GPIO26` | **Unplug immediately!** Switch to `JD-VCC` split (`VCC = 3.3 V`, `JD-VCC = 5 V`) or add NPN transistor buffer. |

## 7. Two-Pole NC Push-Button (`T7`)
| Symptom | Likely Cause | Fix |
|---|---|---|
| `GPIO25` reads `HIGH` even when button is released | Accidentally wired to `NO` block instead of `NC`, or open wire | Re-test with multimeter (`< 1 Ω` released = `NC`). Re-wire to true `NC` terminals. |
| `GPIO25` reads `LOW` when pressed | Missing `10 kΩ` pull-up? No — shorted to `GND` or stuck contact | Unplug `NC2 Term A` from button: should jump to `3.3 V (HIGH)`. Check button continuity. |
| `RESET` prints `[RESET_REFUSED]` | Button still pressed/latched, or broken `NC2` wire | Release button and confirm `NC2` continuity before sending `RESET`. |

## 8. 12V DC Mini Water Pump (`T8`)
| Symptom | Likely Cause | Fix |
|---|---|---|
| Fuse blows instantly on power-up | **Reversed flyback diode** or shorted pump wires | Unplug immediately! Check diode stripe faces **`Pump (+)`**. Test harness continuity without pump. |
| Pump hums / no water flow | Dry/air-locked pump, reversed polarity, or weak `12 V` PSU | Ensure submersible pump is fully underwater (tilt gently to bleed air); check polarity & PSU current rating. |
| Water keeps dripping after pump stops | Gravity siphon effect | Raise tubing outlet above max water surface level inside container. |
