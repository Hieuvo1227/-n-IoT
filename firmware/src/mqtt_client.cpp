#include <Arduino.h>
#include <ArduinoJson.h>
#include <string.h>
#include "mqtt_client.h"
#include "door_controller.h"
#include "config.h"

WiFiClient _espClient;
PubSubClient _client(_espClient);
char _subTopic[100];

void MqttClient::setup() {
    _client.setServer(MQTT_BROKER, MQTT_PORT);
    snprintf(_subTopic, sizeof(_subTopic), "%s%s", TOPIC_DOOR_RESPONSE_PREFIX, DEVICE_MAC);
}

void MqttClient::loop() {
    static unsigned long lastReconnectAttempt = 0;
    unsigned long now = millis();

    if (!_client.connected()) {
        if (now - lastReconnectAttempt > 5000) {
            lastReconnectAttempt = now;
            // Attempt to reconnect
            reconnect();
        }
    } else {
        _client.loop();
    }
}

void MqttClient::publish(const char* topic, const char* payload) {
    if (_client.connected()) {
        _client.publish(topic, payload);
    }
}

bool MqttClient::connected() {
    return _client.connected();
}

void MqttClient::setCallback(void (*callback)(char*, uint8_t*, unsigned int)) {
    if (callback != nullptr) {
        _client.setCallback(callback);
    } else {
        // Internal default callback to handle responses
        _client.setCallback([](char* topic, byte* payload, unsigned int length) {
            Serial.print("Response arrived [");
            Serial.print(topic);
            Serial.print("] ");

            JsonDocument doc;
            DeserializationError error = deserializeJson(doc, payload, length);

            if (error) {
                Serial.print("deserializeJson() failed: ");
                Serial.println(error.c_str());
                return;
            }

            const char* command = doc["command"];
            if (command) {
                if (strcmp(command, "OPEN") == 0) {
                    DoorController::openDoor();
                } else if (strcmp(command, "DENY") == 0) {
                    DoorController::denyAccess();
                }
            }
        });
    }
}

void MqttClient::reconnect() {
    Serial.print("Attempting MQTT connection...");
    String clientId = "SAMS-ESP32-";
    clientId += String(random(0xffff), HEX);

    if (_client.connect(clientId.c_str())) {
        Serial.println("connected");
        _client.subscribe(_subTopic);
        Serial.print("Subscribed to: ");
        Serial.println(_subTopic);
    } else {
        Serial.print("failed, rc=");
        Serial.print(_client.state());
        Serial.println(" will try again in 5 seconds");
    }
}
