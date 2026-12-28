/*
 * AGRI SMART — Stage 3, Test 02: Capacitive Soil Moisture Sensor
 * File: 03_ESP32_Firmware/Component_Tests/02_Soil_Moisture_Test/02_Soil_Moisture_Test.ino
 *
 * WIRING (LOW-VOLTAGE LOGIC ONLY — NO 12V PUMP CONNECTED):
 *   - Sensor AOUT -> ESP32 GPIO34 (ADC1_CH6, input-only, Wi-Fi safe)
 *   - Sensor VCC  -> Verified suitable supply (3.3V recommended; if 5V MUST be used,
 *                    insert 10k / 15k voltage divider so AOUT <= 3.0V!)
 *   - Sensor GND  -> ESP32 GND
 *
 * SAFETY CHECK BEFORE POWERING:
 *   Measure AOUT with a multimeter BEFORE connecting GPIO34.
 *   Maximum voltage MUST NEVER exceed 3.3V!
 *
 * CALIBRATION PROCEDURE (DO NOT GUESS 0% OR 100%!):
 *   1. Leave IS_CALIBRATED = false for initial data collection.
 *   2. Hold sensor in dry air (record steady average raw ADC over 10+ readings).
 *      (For actual-soil calibration in Stage 8, repeat in dry sample soil.)
 *   3. Place sensing blade (ONLY up to white line!) into representative wet soil
 *      (or damp cloth for rough Stage 3 responsiveness check). Record steady average.
 *   4. Enter YOUR measured values into RAW_DRY_ENDPOINT and RAW_WET_ENDPOINT below.
 *   5. Set IS_CALIBRATED = true, re-upload, and verify ~0% dry / ~100% wet!
 *
 * ARDUINO IDE 2.x SETUP:
 *   - Board         : DOIT ESP32 DEVKIT V1 (or ESP32 Dev Module)
 *   - Serial Monitor: 115200 baud
 *   - External libs : NONE required
 *
 * EXAMPLE SERIAL OUTPUT (EXAMPLE ONLY — NOT ACTUAL TEST RESULTS):
 *   [RAW] Avg ADC: 2850 | Min: 2841 | Max: 2859 | Spread: 18 | Est: ~2.30 V | Status: UNCALIBRATED
 */

#include <Arduino.h>

const uint8_t SOIL_PIN = 34;          // ADC1_CH6 (input-only)
const uint8_t NUM_SAMPLES = 16;       // Multi-sample averaging reduces ADC noise
const unsigned long READ_INTERVAL_MS = 1000;

// ---- CALIBRATION SETTINGS (Replace with YOUR measured endpoints!) ----
// Leave false until you have recorded actual dry and wet reference readings.
const bool IS_CALIBRATED = false;
const int RAW_DRY_ENDPOINT = 0;       // PLACEHOLDER: replace with measured dry ADC
const int RAW_WET_ENDPOINT = 0;       // PLACEHOLDER: replace with measured wet ADC

unsigned long lastReadMs = 0;

void setup() {
  Serial.begin(115200);
  delay(1000);

  // Configure ESP32 12-bit ADC (0..4095) with full ~0-3.3V attenuation range.
  // Note: ADC_11db may show a deprecation note on newer ESP32 core 3.x releases
  // but remains supported; analogReadMilliVolts() provides factory calibration.
  analogReadResolution(12);
  analogSetPinAttenuation(SOIL_PIN, ADC_11db);

  Serial.println();
  Serial.println("==================================================");
  Serial.println("AGRI SMART - Stage 3 Test 02: Soil Moisture Sensor");
  Serial.println("==================================================");
  Serial.printf("Reading AOUT on GPIO%u (ADC1_CH6)\n", SOIL_PIN);
  Serial.println("Confirm sensor AOUT <= 3.3V BEFORE connecting!");
  if (!IS_CALIBRATED) {
    Serial.println("MODE: UNCALIBRATED (collecting raw endpoints only)");
  } else if (RAW_DRY_ENDPOINT == RAW_WET_ENDPOINT) {
    Serial.println("ERROR: RAW_DRY_ENDPOINT equals RAW_WET_ENDPOINT!");
  } else {
    Serial.printf("MODE: CALIBRATED (Dry=%d, Wet=%d)\n",
                  RAW_DRY_ENDPOINT, RAW_WET_ENDPOINT);
  }
  Serial.println("--------------------------------------------------");
}

void loop() {
  unsigned long now = millis();
  if (now - lastReadMs < READ_INTERVAL_MS) {
    return;
  }
  lastReadMs = now;

  long sumRaw = 0;
  long sumMv = 0;
  int minRaw = 4095;
  int maxRaw = 0;

  for (uint8_t i = 0; i < NUM_SAMPLES; i++) {
    int raw = analogRead(SOIL_PIN);
    int mv = analogReadMilliVolts(SOIL_PIN);
    sumRaw += raw;
    sumMv += mv;
    if (raw < minRaw) minRaw = raw;
    if (raw > maxRaw) maxRaw = raw;
    delay(5); // Small settle between samples
  }

  float avgRaw = (float)sumRaw / NUM_SAMPLES;
  float avgMv = (float)sumMv / NUM_SAMPLES;
  int spread = maxRaw - minRaw;

  // Basic wiring / rail-stuck diagnostic flags (NOT final fault thresholds)
  const char* diag = "OK";
  if (avgRaw < 10.0f) {
    diag = "CHECK_WIRING_STUCK_LOW";
  } else if (avgRaw > 4085.0f) {
    diag = "CHECK_WIRING_STUCK_HIGH";
  } else if (spread > 200) {
    diag = "NOISY_CHECK_CONN";
  }

  Serial.printf("[SOIL] Avg ADC: %6.1f | Min: %4d | Max: %4d | Spread: %3d | Est: %4.0f mV | %s",
                avgRaw, minRaw, maxRaw, spread, avgMv, diag);

  if (IS_CALIBRATED && (RAW_DRY_ENDPOINT != RAW_WET_ENDPOINT)) {
    // Supports either polarity (capacitive sensors are typically Dry > Wet)
    float pct = (avgRaw - RAW_DRY_ENDPOINT) * 100.0f / (float)(RAW_WET_ENDPOINT - RAW_DRY_ENDPOINT);
    if (pct < 0.0f) pct = 0.0f;
    if (pct > 100.0f) pct = 100.0f;
    Serial.printf(" | Moisture: %5.1f%%", pct);
  } else {
    Serial.print(" | Moisture: N/A (uncalibrated)");
  }

  Serial.println();
}
