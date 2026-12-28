/*
 * AGRI SMART — Stage 3, Test 06: Relay Module Test (NO PUMP CONNECTED!)
 * File: 03_ESP32_Firmware/Component_Tests/06_Relay_Test/06_Relay_Test.ino
 *
 * CRITICAL SAFETY WARNING:
 *   - DO NOT CONNECT THE 12V PUMP OR 12V PSU DURING THIS TEST!
 *   - Measure relay IN pin idle voltage (unconnected to ESP32) first.
 *     It MUST be <= 3.3V safe before connecting GPIO26!
 *   - Do NOT assume relay DC contact rating suits a 12V DC inductive pump!
 *   - If module is Type B (JD-VCC optocoupled): remove jumper, connect +5V to JD-VCC
 *     (coil) and +3.3V to VCC (opto LED) — see 02_Hardware_Design/05_Relay_and_Pump_Connection.md.
 *
 * CONNECTION:
 *   - Relay IN  -> ESP32 GPIO26 (verify <= 3.3V safe first!)
 *   - Relay VCC -> Verified coil/logic supply (do NOT overload ESP32 3V3 with a 5V coil!)
 *   - Relay GND -> GND_LOGIC
 *
 * ARDUINO IDE 2.x SETUP:
 *   - Board         : DOIT ESP32 DEVKIT V1 (or ESP32 Dev Module)
 *   - Serial Monitor: 115200 baud (Line ending: "Newline" or "Both NL & CR")
 *   - External libs : NONE required
 *
 * INTERACTIVE SERIAL COMMANDS:
 *   '0' -> Command Relay OFF (verify NO-to-COM reads OL / OPEN with multimeter!)
 *   '1' -> Command Relay ON  (verify audible click & NO-to-COM reads < 1 ohm!)
 *   's' -> Print current commanded state
 */

#include <Arduino.h>

const uint8_t RELAY_PIN = 26;

// *** SET THIS TO MATCH YOUR VERIFIED RELAY MODULE ***
//   true  = Active-LOW  (LOW energizes relay, HIGH turns it OFF) — very common!
//   false = Active-HIGH (HIGH energizes relay, LOW turns it OFF)
const bool RELAY_ACTIVE_LOW = true;

const int RELAY_ON_LEVEL  = RELAY_ACTIVE_LOW ? LOW  : HIGH;
const int RELAY_OFF_LEVEL = RELAY_ACTIVE_LOW ? HIGH : LOW;

bool relayCommandedOn = false;

void setRelay(bool turnOn) {
  relayCommandedOn = turnOn;
  digitalWrite(RELAY_PIN, turnOn ? RELAY_ON_LEVEL : RELAY_OFF_LEVEL);
  Serial.printf("[RELAY] Commanded: %s (GPIO%u = %s)\n",
                turnOn ? "ON (ENERGIZED)" : "OFF (SAFE)",
                RELAY_PIN,
                (digitalRead(RELAY_PIN) == HIGH) ? "HIGH" : "LOW");
}

void setup() {
  // CRITICAL: Pre-load SAFE OFF output latch BEFORE enabling OUTPUT direction
  // to minimize any boot-time relay click/glitch.
  digitalWrite(RELAY_PIN, RELAY_OFF_LEVEL);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, RELAY_OFF_LEVEL);

  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("=====================================================");
  Serial.println("AGRI SMART - Stage 3 Test 06: Relay Module (NO PUMP!)");
  Serial.println("=====================================================");
  Serial.printf("GPIO%u | Polarity config: %s\n",
                RELAY_PIN, RELAY_ACTIVE_LOW ? "ACTIVE-LOW" : "ACTIVE-HIGH");
  Serial.println("CONFIRM: 12V pump & 12V PSU are DISCONNECTED!");
  Serial.println("CHECK: Did relay click ON at boot/reset? (MUST be NO!)");
  Serial.println("Holding OFF for 5 seconds at startup...");
  delay(5000);
  Serial.println();
  Serial.println("Commands: '1' = ON | '0' = OFF | 's' = Status");
  Serial.println("Use multimeter continuity on COM <-> NO (leave NC empty).");
  Serial.println("-----------------------------------------------------");
}

void loop() {
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '1') {
      setRelay(true);
    } else if (c == '0') {
      setRelay(false);
    } else if (c == 's' || c == 'S') {
      Serial.printf("[STATUS] Relay commanded: %s | Polarity: %s\n",
                    relayCommandedOn ? "ON" : "OFF",
                    RELAY_ACTIVE_LOW ? "ACTIVE-LOW" : "ACTIVE-HIGH");
    }
  }
}
