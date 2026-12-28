/*
 * AGRI SMART — Stage 3, Test 05: Three Status LEDs Test
 * File: 03_ESP32_Firmware/Component_Tests/05_LED_Test/05_LED_Test.ino
 *
 * PROPOSED CONNECTIONS (VERIFY ON ACTUAL ESP32 BOARD BEFORE UPLOADING):
 *   - Red LED    : GPIO18 (PROPOSED) -> 220-330 ohm resistor -> Anode (+) | Cathode (-) -> GND
 *   - Green LED  : GPIO19 (PROPOSED) -> 220-330 ohm resistor -> Anode (+) | Cathode (-) -> GND
 *   - Yellow LED : GPIO23 (PROPOSED) -> 220-330 ohm resistor -> Anode (+) | Cathode (-) -> GND
 *
 * SAFETY:
 *   - EVERY LED MUST HAVE ITS OWN INDIVIDUAL CURRENT-LIMITING RESISTOR (220-330 ohm typical).
 *   - Do NOT share one resistor across LEDs and do NOT omit resistors!
 *   - Long leg = Anode (+), Short leg / flat edge = Cathode (-).
 *   - No pin conflicts with Soil (34), DHT22 (4), Relay (26), E-STOP (25), LCD (21/22).
 *
 * INITIAL INDICATION MEANINGS (FINAL PRIORITY ENFORCED IN STAGE 4 FIRMWARE):
 *   - Red    : Pump ON (solid) | E-STOP (fast blink 4 Hz) | Timeout (slow blink 1 Hz)
 *   - Green  : System Ready & Normal (solid; OFF during faults/E-STOP/pumping)
 *   - Yellow : Low Moisture / Attention (solid) | Sensor Fault (fast blink 2 Hz)
 *
 * ARDUINO IDE 2.x SETUP:
 *   - Board         : DOIT ESP32 DEVKIT V1 (or ESP32 Dev Module)
 *   - Serial Monitor: 115200 baud
 *   - External libs : NONE required
 */

#include <Arduino.h>

// PROPOSED status LED pins — confirm silkscreen availability on your board
const uint8_t LED_RED_PIN    = 18;
const uint8_t LED_GREEN_PIN  = 19;
const uint8_t LED_YELLOW_PIN = 23;

void setLeds(bool redOn, bool greenOn, bool yellowOn) {
  digitalWrite(LED_RED_PIN,    redOn    ? HIGH : LOW);
  digitalWrite(LED_GREEN_PIN,  greenOn  ? HIGH : LOW);
  digitalWrite(LED_YELLOW_PIN, yellowOn ? HIGH : LOW);
}

void blinkLed(uint8_t pin, const char* label, uint8_t cycles, unsigned long halfPeriodMs) {
  Serial.printf("  Blinking %s (%u cycles, %lu ms half-period)...\n", label, cycles, halfPeriodMs);
  for (uint8_t i = 0; i < cycles; i++) {
    digitalWrite(pin, HIGH);
    delay(halfPeriodMs);
    digitalWrite(pin, LOW);
    delay(halfPeriodMs);
  }
}

void setup() {
  // Safe initialization: drive LOW before/when setting OUTPUT
  digitalWrite(LED_RED_PIN,    LOW);
  digitalWrite(LED_GREEN_PIN,  LOW);
  digitalWrite(LED_YELLOW_PIN, LOW);

  pinMode(LED_RED_PIN,    OUTPUT);
  pinMode(LED_GREEN_PIN,  OUTPUT);
  pinMode(LED_YELLOW_PIN, OUTPUT);

  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("===================================================");
  Serial.println("AGRI SMART - Stage 3 Test 05: Three Status LEDs");
  Serial.println("===================================================");
  Serial.printf("PROPOSED Pins -> Red: GPIO%u | Green: GPIO%u | Yellow: GPIO%u\n",
                LED_RED_PIN, LED_GREEN_PIN, LED_YELLOW_PIN);
  Serial.println("Confirm individual 220-330 ohm resistors installed!");
  Serial.println("---------------------------------------------------");
}

void loop() {
  Serial.println("[Step 1] Red LED ONLY (GPIO18) ON for 2 s");
  setLeds(true, false, false);
  delay(2000);

  Serial.println("[Step 2] Green LED ONLY (GPIO19) ON for 2 s");
  setLeds(false, true, false);
  delay(2000);

  Serial.println("[Step 3] Yellow LED ONLY (GPIO23) ON for 2 s");
  setLeds(false, false, true);
  delay(2000);

  Serial.println("[Step 4] ALL THREE LEDs ON together for 2 s");
  setLeds(true, true, true);
  delay(2000);

  Serial.println("[Step 5] ALL THREE LEDs OFF for 1 s");
  setLeds(false, false, false);
  delay(1000);

  Serial.println("[Step 6] Synchronized Blink (3 cycles)");
  for (uint8_t i = 0; i < 3; i++) {
    setLeds(true, true, true);
    delay(400);
    setLeds(false, false, false);
    delay(400);
  }

  Serial.println("[Step 7] Preview DISTINCT alert blink patterns (visual test only):");
  blinkLed(LED_RED_PIN,    "RED - E-STOP pattern (4 Hz)",      8, 125);
  blinkLed(LED_YELLOW_PIN, "YELLOW - Sensor Fault (2 Hz)",       4, 250);
  blinkLed(LED_RED_PIN,    "RED - Runtime Timeout (1 Hz)",       2, 500);

  Serial.println("Cycle complete. Repeating in 2 s...");
  Serial.println("---------------------------------------------------");
  delay(2000);
}
