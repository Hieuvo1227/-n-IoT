#include <Arduino.h>
#include <ArduinoJson.h>
#include "config.h"
#include "wifi_manager.h"
#include "mqtt_client.h"
#include "rfid_reader.h"
#include "door_controller.h"

volatile bool isLockdownActive = false;

// Forward declarations for MQTT callback
void onMqttMessage(char* topic, uint8_t* payload, unsigned int length);

void setup() {
    Serial.begin(115200);
    delay(1000);
    Serial.println("\n--- SAMS ESP32 Firmware Starting ---");

    // 1. Setup WiFi
    WiFiManager::setup();

    // 2. Setup MQTT
    MqttClient::setup();
    MqttClient::setCallback(nullptr); // Use internal default callback for responses

    // 3. Setup RFID
    RFIDReader::setup();

    // 4. Setup Door Controller
    DoorController::setup();

    Serial.println("System Ready.");
}

void loop() {
    // 1. Maintain Connectivity
    WiFiManager::loop();
    MqttClient::loop();
    
    // 2. Poll Sensors
    RFIDReader::loop();

    // 3. Update Actuators
    DoorController::loop();
}
