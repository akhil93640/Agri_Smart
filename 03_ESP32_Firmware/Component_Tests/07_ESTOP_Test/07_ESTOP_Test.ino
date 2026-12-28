/*
 * AGRI SMART — Stage 3, Test 07: Two-Pole NC Emergency Push-Button (NC2 Monitoring)
 * File: 03_ESP32_Firmware/Component_Tests/07_ESTOP_Test/07_ESTOP_Test.ino
 *
 * SCOPE WARNING — READ CAREFULLY:
 *   - This sketch tests ONLY Pole 2 (NC2) low-voltage monitoring on GPIO25 + software latching!
 *   - A passing GPIO25 test does NOT verify physical Pole 1 (NC1) 12V pump interruption!
 *   - NEVER connect 12V to NC2 or GPIO25!
 *   - DO NOT wire NC1 into the 12V pump path until its DC contact rating is verified
 *     against pump startup/stall current (use a rated DC contactor if insufficient!).
 *
 * WIRING (LOW-VOLTAGE LOGIC ONLY):
 *   - External 10 kOhm pull-up resistor: +3.3V -> GPIO25 junction
 *   - Push-button NC2 Term A -> GPIO25 junction
 *   - Push-button NC2 Term B -> GND_LOGIC
 *   - Expected logic:
 *       Released (NC2 closed)              -> GPIO25 LOW  (0V)   [HEALTHY]
 *       Pressed  (NC2 open) OR wire broken -> GPIO25 HIGH (3.3V) [UNSAFE / E-STOP!]
 *
 * ARDUINO IDE 2.x SETUP:
 *   - Board         : DOIT ESP32 DEVKIT V1 (or ESP32 Dev Module)
 *   - Serial Monitor: 115200 baud (Line ending: "Newline")
 *   - External libs : NONE required
 *
 * TEST ACTIONS:
 *   1. Confirm steady LOW when released.
 *   2. Press button -> confirm HIGH + ESTOP LATCHED immediately.
 *   3. Release button -> confirm GPIO25 returns LOW, BUT latch STAYS ACTIVE (NO auto-reset!).
 *   4. Type RESET while button is STILL pressed -> confirm sketch REFUSES reset.
 *   5. Release button, then type RESET -> confirm latch clears ONLY on deliberate command.
 *   6. Carefully unplug one NC2 wire -> confirm simulated wire break reads HIGH & latches!
 */

#include <Arduino.h>

const uint8_t ESTOP_PIN = 25;
const unsigned long DEBOUNCE_MS = 50;

bool stableUnsafe = false;        // Debounced live state: true = HIGH (open/pressed/wire-break)
bool lastRawUnsafe = false;
unsigned long lastEdgeMs = 0;

bool estopLatched = false;        // Software latch — NEVER auto-clears on release!
unsigned long lastStatusPrintMs = 0;
String serialCmd = "";

void printState(const char* eventLabel) {
  Serial.printf("[%s] GPIO%u = %s | Live=%s | LATCH=%s\n",
                eventLabel,
                ESTOP_PIN,
                stableUnsafe ? "HIGH (3.3V)" : "LOW (0V)",
                stableUnsafe ? "UNSAFE/OPEN" : "OK/CLOSED",
                estopLatched ? "LATCHED (BLOCKED)" : "ARMED (READY)");
}

void setup() {
  // Enable internal INPUT_PULLUP as backup to the mandatory external 10 kOhm pull-up to 3.3V
  pinMode(ESTOP_PIN, INPUT_PULLUP);

  Serial.begin(115200);
  delay(1000);

  Serial.println();
  Serial.println("============================================================");
  Serial.println("AGRI SMART - Stage 3 Test 07: 2NC Push-Button NC2 Monitor");
  Serial.println("============================================================");
  Serial.printf("Monitoring NC2 on GPIO%u (external 10k pull-up to 3.3V).\n", ESTOP_PIN);
  Serial.println("NOTE: Tests GPIO25 sense & latch ONLY — NOT NC1 12V cutoff!");
  Serial.println("Type 'RESET' + Enter to deliberately clear latch (only when LOW).");
  Serial.println("------------------------------------------------------------");

  // Capture initial boot state safely
  lastRawUnsafe = (digitalRead(ESTOP_PIN) == HIGH);
  stableUnsafe = lastRawUnsafe;
  if (stableUnsafe) {
    estopLatched = true;
    printState("BOOT_TRIP");
  } else {
    printState("BOOT_OK");
  }
}

void loop() {
  unsigned long now = millis();
  bool rawUnsafe = (digitalRead(ESTOP_PIN) == HIGH);

  if (rawUnsafe != lastRawUnsafe) {
    lastRawUnsafe = rawUnsafe;
    lastEdgeMs = now;
  }

  if ((now - lastEdgeMs >= DEBOUNCE_MS) && (rawUnsafe != stableUnsafe)) {
    stableUnsafe = rawUnsafe;
    if (stableUnsafe) {
      estopLatched = true; // Latch immediately on press OR broken monitoring wire!
      printState("E-STOP_TRIGGERED");
    } else {
      // DO NOT clear estopLatched here — releasing MUST NOT auto-restart!
      printState("RELEASED_STILL_LATCHED");
      Serial.println("   -> Button released / wire restored. Latch remains ACTIVE!");
      Serial.println("   -> Send 'RESET' to deliberately rearm.");
    }
  }

  // Handle deliberate operator reset command via Serial Monitor
  while (Serial.available() > 0) {
    char c = Serial.read();
    if (c == '\n' || c == '\r') {
      serialCmd.trim();
      if (serialCmd.length() > 0) {
        if (serialCmd.equalsIgnoreCase("RESET")) {
          if (stableUnsafe) {
            Serial.println("[RESET_REFUSED] GPIO25 is STILL HIGH (pressed/open/broken wire)!");
          } else if (!estopLatched) {
            Serial.println("[RESET_INFO] Already ARMED (not latched).");
          } else {
            estopLatched = false;
            printState("MANUAL_REARM_OK");
          }
        } else {
          Serial.printf("[CMD_UNKNOWN] '%s' — send 'RESET' to rearm.\n", serialCmd.c_str());
        }
        serialCmd = "";
      }
    } else {
      serialCmd += c;
    }
  }

  // Periodic heartbeat reminder every 5 s
  if (now - lastStatusPrintMs >= 5000) {
    lastStatusPrintMs = now;
    printState("HEARTBEAT");
  }
}
