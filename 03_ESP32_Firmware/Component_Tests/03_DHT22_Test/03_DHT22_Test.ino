/*
 * AGRI SMART — Stage 3, Test 03: DHT22 Temperature & Humidity Sensor
 * File: 03_ESP32_Firmware/Component_Tests/03_DHT22_Test/03_DHT22_Test.ino
 *
 * WIRING (VERIFY ACTUAL PIN ORDER FIRST — DO NOT GUESS!):
 *   Bare 4-pin AM2302 (front grid facing you, left to right):
 *     Pin 1: VCC  -> 3.3V
 *     Pin 2: DATA -> ESP32 GPIO4  (*** REQUIRES 4.7k–10k pull-up resistor to 3.3V! ***)
 *     Pin 3: NC   -> Not connected
 *     Pin 4: GND  -> ESP32 GND
 *   3-pin PCB module:
 *     Check silkscreen markings (+ / VCC, OUT / DATA, - / GND) — pin order VARIES!
 *     Most PCB modules include an onboard pull-up resistor; confirm visually.
 *
 * REQUIRED ARDUINO LIBRARIES (Install via Arduino IDE Library Manager):
 *   1. "DHT sensor library" by Adafruit
 *   2. "Adafruit Unified Sensor" by Adafruit (dependency)
 *
 * ARDUINO IDE 2.x SETUP:
 *   - Board         : DOIT ESP32 DEVKIT V1 (or ESP32 Dev Module)
 *   - Serial Monitor: 115200 baud
 *
 * EXAMPLE SERIAL OUTPUT (EXAMPLE ONLY — NOT ACTUAL TEST RESULTS):
 *   [DHT22] Read #1 | Temp: 26.4 C | Humidity: 61.2 % | Status: VALID
 *   [DHT22] Read #2 | Temp: NaN    | Humidity: NaN    | Status: FAILED (Check wiring/pull-up!)
 */

#include <Arduino.h>
#include <DHT.h>

const uint8_t DHT_PIN = 4;
#define DHT_TYPE DHT22

// DHT22 must NOT be polled faster than every 2 seconds!
const unsigned long READ_INTERVAL_MS = 2500;

DHT dht(DHT_PIN, DHT_TYPE);

unsigned long lastReadMs = 0;
unsigned long totalReads = 0;
unsigned long failedReads = 0;

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("==========================================");
  Serial.println("AGRI SMART - Stage 3 Test 03: DHT22 Sensor");
  Serial.println("==========================================");
  Serial.printf("DATA pin: GPIO%u | Poll interval: %lu ms\n", DHT_PIN, READ_INTERVAL_MS);
  Serial.println("Power sensor at 3.3V. Verify pin order & pull-up!");
  Serial.println("------------------------------------------");

  dht.begin();
}

void loop() {
  unsigned long now = millis();
  if (now - lastReadMs < READ_INTERVAL_MS) {
    return;
  }
  lastReadMs = now;
  totalReads++;

  float humidity = dht.readHumidity();
  float tempC = dht.readTemperature(); // Celsius

  bool isNan = isnan(humidity) || isnan(tempC);
  bool outOfRange = (!isNan) && (tempC < -40.0f || tempC > 80.0f || humidity < 0.0f || humidity > 100.0f);

  if (isNan || outOfRange) {
    failedReads++;
    Serial.printf("[DHT22] Read #%lu | INVALID (%s) | Fail count: %lu / %lu\n",
                  totalReads,
                  isNan ? "NaN/TIMEOUT" : "OUT_OF_RANGE",
                  failedReads,
                  totalReads);
    Serial.println("        Check: pin order, 3.3V power, GND, and 4.7k-10k pull-up resistor.");
  } else {
    Serial.printf("[DHT22] Read #%lu | Temp: %5.1f C | Humidity: %5.1f %% | Status: VALID (Fails: %lu)\n",
                  totalReads, tempC, humidity, failedReads);
  }
}
