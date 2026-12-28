/*
 * AGRI SMART — Stage 3, Test 01: ESP32 Board & Serial Verification
 * File: 03_ESP32_Firmware/Component_Tests/01_ESP32_Board_Test/01_ESP32_Board_Test.ino
 *
 * PURPOSE:
 *   - Confirm ESP32 DevKit V1 identification & USB serial communication.
 *   - Print startup banner, chip details, memory/flash info, and SDK version.
 *   - List final proposed AGRI SMART GPIO allocation and check basic availability.
 *
 * HARDWARE CONNECTED:
 *   - ESP32 DevKit V1 connected to PC via USB data cable ONLY.
 *   - DO NOT connect sensors, relay, 5V external PSU, or 12V pump load.
 *
 * ARDUINO IDE 2.x SETUP:
 *   - Board package : "esp32" by Espressif Systems
 *   - Board         : "DOIT ESP32 DEVKIT V1" (or "ESP32 Dev Module")
 *   - Upload speed  : 115200 (default 921600 usually works; lower if upload fails)
 *   - Serial Monitor: 115200 baud
 *   - External libs : NONE required
 *
 * EXAMPLE SERIAL OUTPUT (EXAMPLE ONLY — NOT ACTUAL TEST RESULTS):
 *   ============================================
 *   AGRI SMART - Stage 3 Test 01: ESP32 Board
 *   ============================================
 *   Chip Model     : ESP32-D0WD-V3
 *   Chip Revision  : 3
 *   CPU Cores      : 2
 *   CPU Frequency  : 240 MHz
 *   Flash Size     : 4 MB
 *   Free Heap      : 320144 bytes
 *   SDK Version    : v4.4.x / v5.x
 *   ...
 *   [Heartbeat] Uptime: 5 s | Free Heap: 320144 bytes
 */

#include <Arduino.h>

// Final proposed AGRI SMART GPIO allocation (Stage 2A baseline)
// NOTE: GPIO18, GPIO19, GPIO23 are PROPOSED for status LEDs until physically verified.
struct PinInfo {
  const char* name;
  uint8_t gpio;
  const char* role;
};

const PinInfo PROJECT_PINS[] = {
  { "Soil Moisture AOUT",         34, "Input-only (ADC1_CH6)" },
  { "DHT22 DATA",                  4, "Digital I/O" },
  { "Relay IN",                   26, "Digital Output (Boot safe OFF)" },
  { "2NC Push-Button NC2 Sense",  25, "Digital Input (10k pull-up to 3.3V)" },
  { "LCD I2C SDA",                21, "I2C Data (3.3V safe)" },
  { "LCD I2C SCL",                22, "I2C Clock (3.3V safe)" },
  { "Red LED (PROPOSED)",         18, "Digital Output (220-330 ohm)" },
  { "Green LED (PROPOSED)",       19, "Digital Output (220-330 ohm)" },
  { "Yellow LED (PROPOSED)",      23, "Digital Output (220-330 ohm)" }
};

const size_t NUM_PROJECT_PINS = sizeof(PROJECT_PINS) / sizeof(PROJECT_PINS[0]);

unsigned long lastHeartbeatMs = 0;
const unsigned long HEARTBEAT_INTERVAL_MS = 5000;

void setup() {
  Serial.begin(115200);
  delay(1000); // Allow USB-UART serial monitor time to attach

  Serial.println();
  Serial.println("============================================");
  Serial.println("AGRI SMART - Stage 3 Test 01: ESP32 Board");
  Serial.println("============================================");
  Serial.println("Startup status: USB serial communication active.");
  Serial.println();

  // Print ESP32 chip identification (where supported by ESP32 Arduino core)
  Serial.printf("Chip Model     : %s\n", ESP.getChipModel());
  Serial.printf("Chip Revision  : %d\n", ESP.getChipRevision());
  Serial.printf("CPU Cores      : %d\n", ESP.getChipCores());
  Serial.printf("CPU Frequency  : %u MHz\n", ESP.getCpuFreqMHz());
  Serial.printf("Flash Size     : %u MB\n", ESP.getFlashChipSize() / (1024 * 1024));
  Serial.printf("Free Heap      : %u bytes\n", ESP.getFreeHeap());
  Serial.printf("SDK Version    : %s\n", ESP.getSdkVersion());
  Serial.println();

  // Confirm proposed project pins against Arduino ESP32 pin-capability macros
  Serial.println("Proposed AGRI SMART GPIO Allocation Check:");
  Serial.println("--------------------------------------------");
  for (size_t i = 0; i < NUM_PROJECT_PINS; i++) {
    uint8_t p = PROJECT_PINS[i].gpio;
    bool validPin = digitalPinIsValid(p);
    bool canOutput = digitalPinCanOutput(p);
    Serial.printf("  GPIO%-2u | %-26s | valid=%s | out=%s | %s\n",
                  p,
                  PROJECT_PINS[i].name,
                  validPin ? "YES" : "NO",
                  canOutput ? "YES" : "NO(in-only)",
                  PROJECT_PINS[i].role);
  }

  Serial.println();
  Serial.println("REMINDER: Visually verify all silkscreen labels above");
  Serial.println("on your physical ESP32 DevKit V1 (30-pin vs 38-pin).");
  Serial.println("No sensors, relay, or pump should be connected yet.");
  Serial.println("--------------------------------------------");
}

void loop() {
  unsigned long now = millis();
  if (now - lastHeartbeatMs >= HEARTBEAT_INTERVAL_MS) {
    lastHeartbeatMs = now;
    Serial.printf("[Heartbeat] Uptime: %lu s | Free Heap: %u bytes\n",
                  now / 1000, ESP.getFreeHeap());
  }
}
