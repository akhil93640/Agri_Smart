/*
 * AGRI SMART — Stage 3, Test 04B: 16x2 I2C LCD Display & Backlight Test
 * File: 03_ESP32_Firmware/Component_Tests/04_LCD_Test/04_LCD_Display_Test/04_LCD_Display_Test.ino
 *
 * PREREQUISITE:
 *   1. Verify SDA/SCL voltage safety (use bidirectional level shifter if LCD pull-ups are 5V!).
 *   2. Run 04_I2C_Scanner FIRST and replace LCD_I2C_ADDR below with YOUR discovered address
 *      (commonly 0x27 or 0x3F — do NOT guess!).
 *
 * WIRING (ESP32 SIDE):
 *   - SDA -> GPIO21 (via level shifter LV1/HV1 if LCD runs at 5V with 5V pull-ups)
 *   - SCL -> GPIO22 (via level shifter LV2/HV2 if LCD runs at 5V with 5V pull-ups)
 *   - LCD VCC -> Verified supply (typically 5V)
 *   - LCD GND -> Shared GND_LOGIC
 *
 * REQUIRED ARDUINO LIBRARY (Install via Arduino IDE Library Manager):
 *   - "LiquidCrystal I2C" by Frank de Brabander
 *     (Note: Some similarly named forks use lcd.begin() instead of lcd.init().)
 *
 * ARDUINO IDE 2.x SETUP:
 *   - Board         : DOIT ESP32 DEVKIT V1 (or ESP32 Dev Module)
 *   - Serial Monitor: 115200 baud
 */

#include <Arduino.h>
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const uint8_t I2C_SDA_PIN = 21;
const uint8_t I2C_SCL_PIN = 22;

// Replace with the ACTUAL address reported by 04_I2C_Scanner!
const uint8_t LCD_I2C_ADDR = 0x27;
const uint8_t LCD_COLS = 16;
const uint8_t LCD_ROWS = 2;

LiquidCrystal_I2C lcd(LCD_I2C_ADDR, LCD_COLS, LCD_ROWS);

unsigned long lastToggleMs = 0;
bool backlightOn = true;
unsigned long counter = 0;

void setup() {
  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("======================================================");
  Serial.println("AGRI SMART - Stage 3 Test 04B: 16x2 I2C LCD Test");
  Serial.println("======================================================");
  Serial.printf("SDA=GPIO%u | SCL=GPIO%u | Configured Addr=0x%02X\n",
                I2C_SDA_PIN, I2C_SCL_PIN, LCD_I2C_ADDR);

  Wire.begin(I2C_SDA_PIN, I2C_SCL_PIN);

  // Initialize LCD (if using a fork that fails on init(), try lcd.begin() instead)
  lcd.init();
  lcd.backlight();
  lcd.clear();

  lcd.setCursor(0, 0);
  lcd.print("AGRI SMART LCD");
  lcd.setCursor(0, 1);
  lcd.print("I2C TEST READY");

  Serial.println("Check screen: Line 1 = 'AGRI SMART LCD', Line 2 = 'I2C TEST READY'");
  Serial.println("If screen looks blank or solid blocks, adjust the blue contrast pot!");
  Serial.println("Backlight will toggle every 4 seconds to verify backlight control.");
  Serial.println("------------------------------------------------------");

  lastToggleMs = millis();
}

void loop() {
  unsigned long now = millis();
  if (now - lastToggleMs >= 4000) {
    lastToggleMs = now;
    counter++;
    backlightOn = !backlightOn;

    if (backlightOn) {
      lcd.backlight();
    } else {
      lcd.noBacklight();
    }

    lcd.setCursor(0, 1);
    lcd.print("BL:");
    lcd.print(backlightOn ? "ON " : "OFF");
    lcd.print(" CNT:");
    lcd.print(counter);
    lcd.print("   ");

    Serial.printf("[LCD] Backlight: %s | Counter: %lu\n",
                  backlightOn ? "ON" : "OFF", counter);
  }
}
