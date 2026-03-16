#include <Arduino.h>
#include <ArduinoJson.h>
#include "door_controller.h"
#include "config.h"
DoorState DoorController::_state = DoorState::IDLE;
unsigned long DoorController::_stateStartTime = 0;
int DoorController::_beepCount = 0;

void DoorController::setup() {
    pinMode(RELAY_PIN, OUTPUT);
    pinMode(LED_GREEN_PIN, OUTPUT);
    pinMode(LED_RED_PIN, OUTPUT);
    pinMode(BUZZER_PIN, OUTPUT);

    digitalWrite(RELAY_PIN, LOW);
    digitalWrite(LED_GREEN_PIN, LOW);
    digitalWrite(LED_RED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
    
    Serial.println("Door Controller initialized (Non-blocking).");
}

void DoorController::openDoor() {
    if (_state != DoorState::IDLE) return;
    
    Serial.println(">>> ACCESS GRANTED. Opening door... <<<");
    _state = DoorState::OPENING;
    _stateStartTime = millis();
    
    digitalWrite(LED_GREEN_PIN, HIGH);
    digitalWrite(LED_RED_PIN, LOW);
    digitalWrite(RELAY_PIN, HIGH);
    digitalWrite(BUZZER_PIN, HIGH); // Short beep start
}

void DoorController::denyAccess() {
    if (_state != DoorState::IDLE) return;

    Serial.println(">>> ACCESS DENIED <<<");
    _state = DoorState::DENYING;
    _stateStartTime = millis();
    _beepCount = 0;
    
    digitalWrite(LED_GREEN_PIN, LOW);
    digitalWrite(LED_RED_PIN, HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
}

void DoorController::loop() {
    unsigned long now = millis();

    if (_state == DoorState::OPENING) {
        // Stop beep after 200ms
        if (now - _stateStartTime > 200) {
            digitalWrite(BUZZER_PIN, LOW);
        }
        
        // Close door after 3000ms
        if (now - _stateStartTime > 3000) {
            digitalWrite(RELAY_PIN, LOW);
            digitalWrite(LED_GREEN_PIN, LOW);
            _state = DoorState::IDLE;
            Serial.println(">>> DOOR CLOSED <<<");
        }
    } 
    else if (_state == DoorState::DENYING) {
        unsigned long elapsed = now - _stateStartTime;
        
        // Handle 3 long beeps (500ms on, 200ms off)
        int cycleTime = 700;
        int currentCycle = elapsed / cycleTime;
        int timeInCycle = elapsed % cycleTime;

        if (currentCycle < 3) {
            if (timeInCycle < 500) {
                digitalWrite(LED_RED_PIN, HIGH);
                digitalWrite(BUZZER_PIN, HIGH);
            } else {
                digitalWrite(LED_RED_PIN, LOW);
                digitalWrite(BUZZER_PIN, LOW);
            }
        } else {
            digitalWrite(LED_RED_PIN, LOW);
            digitalWrite(BUZZER_PIN, LOW);
            _state = DoorState::IDLE;
        }
    }
}
