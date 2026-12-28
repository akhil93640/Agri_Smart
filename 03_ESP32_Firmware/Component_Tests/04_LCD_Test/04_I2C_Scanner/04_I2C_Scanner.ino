/*
 * AGRI SMART — Stage 3, Test 04A: I2C Bus Scanner (Run BEFORE LCD Display Test!)
 * File: 03_ESP32_Firmware/Component_Tests/04_LCD_Test/04_I2C_Scanner/04_I2C_Scanner.ino
 *
 * VOLTAGE SAFETY CHECK (MANDATORY BEFORE CONNECTING SDA/SCL!):
 *   1. Power ONLY the LCD backpack at 5V + GND (leave SDA/SCL disconnected from ESP32).
 *   2. Measure DC voltage from SDA to GND and SCL to GND.
 *   3. If either measures ~5V (common on PCF8574 backpacks), you MUST place a
 *      4-channel bidirectional I2C level shifter between ESP32 (LV=3.3V) and LCD (HV=5V)!
 *
 * WIRING (ESP32 SIDE):
 *   - SDA -> GPIO21 (via level shifter LV1/HV1 if LCD pull-ups are 5V)
 *   - SCL -> GPIO22 (via level shifter LV2/HV2 if LCD pull-ups are 5V)
 *   - GND -> Shared GND_LOGIC
 *
 * ARDUINO IDE 2.x SETUP:
 *   - Board         : DOIT ESP32 DEVKIT V1 (or ESP32 Dev Module)
 *   - Serial Monitor: 115200 baud
 *   - External libs : NONE required (uses built-in Wire library)
 *
 * EXAMPLE SERIAL OUTPUT (EXAMPLE ONLY — NOT ACTUAL TEST RESULTS):
 *   Scanning I2C bus (SDA=GPIO21, SCL=GPIO22)...
 *   -> Found I2C device at address 0x27
 *   Scan complete. Devices found: 1
 */

#include <Arduino.h>
#include <Wire.h>

const uint8_t I2C_SDA_PIN = 21;
const uint8_t I2C_SCL_PIN = 22;
const unsigned long SCAN_INTERVAL_MS = 5000;

unsigned long lastScanMs = 0;

void runScan() {
  Serial.printf("Scanning I2C bus (SDA=GPIO%u, SCL=GPIO%u)...\n", I2C_SDA_PIN, I2C_SCL_PIN);
  uint8_t foundCount = 0;

  for (uint8_t addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    uint8_t err = Wire.endTransmission();

    if (err == 0) {
      Serial.printf("  -> Found I2C device at address 0x%02X\n", addr);
      foundCount++;
    } else if (err == 4) {
      Serial.printf("  -> Unknown error at address 0x%02X\n", addr);
    }
  }

  if (foundCount == 0) {
    Serial.println("  -> NO I2C devices found! Check wiring, power, level shifter & GND.");
  } else {
    Serial.printf("Scan complete. Devices found: %u (Typical LCD: 0x27 or 0x3F)\n", foundCount);
  }
  Serial.println("--------------------------------------------------");
}

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("==================================================");
  Serial.println("AGRI SMART - Stage 3 Test 04A: I2C Address Scanner");
  Serial.println("==================================================");
  Serial.println("VERIFY SDA/SCL are 3.3V-safe on ESP32 side first!");
  Serial.println();

  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN);
  runScan();
  lastScanMs = millis();
}

void loop() {
  if (millis() - lastScanMs >= SCAN_INTERVAL_MS) {
    lastScanMs = millis();
    runScan();
  }
}
