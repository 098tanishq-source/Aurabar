#include <Keyboard.h>

const uint8_t KEY_PINS[5] = {0, 1, 2, 3, 4}; // GP0-GP4
const uint8_t ENC_A = 5;                     // GP5 (CLK)
const uint8_t ENC_B = 6;                     // GP6 (DT)
const uint8_t ENC_SW = 7;                    // GP7 (Push)

const uint16_t MEDIA_KEYS[4] = {
  KEY_SCAN_PREVIOUS_TRACK,
  KEY_PLAY_PAUSE,
  KEY_SCAN_NEXT_TRACK,
  KEY_MUTE
};

bool keyState[5] = {HIGH, HIGH, HIGH, HIGH, HIGH};
uint32_t keyTimer[5] = {0};

int lastEncA = HIGH;
bool encSwState = HIGH;
uint32_t encSwTimer = 0;

void setup() {
  for (uint8_t i = 0; i < 5; i++) {
    pinMode(KEY_PINS[i], INPUT_PULLUP);
  }
  pinMode(ENC_A, INPUT_PULLUP);
  pinMode(ENC_B, INPUT_PULLUP);
  pinMode(ENC_SW, INPUT_PULLUP);

  lastEncA = digitalRead(ENC_A);
  Keyboard.begin();
}

void loop() {
  uint32_t now = millis();

  for (uint8_t i = 0; i < 5; i++) {
    bool raw = digitalRead(KEY_PINS[i]);
    if (raw != keyState[i] && (now - keyTimer[i]) > 20) {
      keyTimer[i] = now;
      keyState[i] = raw;

      if (raw == LOW) {
        if (i < 4) {
          Keyboard.consumerPress(MEDIA_KEYS[i]);
          Keyboard.consumerRelease();
        } else {
          Keyboard.press(KEY_LEFT_CTRL);
          Keyboard.press(KEY_LEFT_SHIFT);
          Keyboard.press('m');
          Keyboard.releaseAll();
        }
      }
    }
  }

  int encA = digitalRead(ENC_A);
  if (encA != lastEncA && encA == LOW) {
    uint16_t volKey = (digitalRead(ENC_B) != encA) ? KEY_VOLUME_INCREMENT : KEY_VOLUME_DECREMENT;
    Keyboard.consumerPress(volKey);
    Keyboard.consumerRelease();
  }
  lastEncA = encA;

  bool rawEncSw = digitalRead(ENC_SW);
  if (rawEncSw != encSwState && (now - encSwTimer) > 20) {
    encSwTimer = now;
    encSwState = rawEncSw;
    if (rawEncSw == LOW) {
      Keyboard.consumerPress(KEY_MUTE);
      Keyboard.consumerRelease();
    }
  }
}