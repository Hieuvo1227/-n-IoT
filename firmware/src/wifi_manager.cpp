#include "wifi_manager.h"
#include "config.h"
#include <Arduino.h>

void WiFiManager::setup() {
    Serial.println();
    Serial.print("Initializing WiFi for: ");
    Serial.println(WIFI_SSID);

    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    // Setup does not wait for connection to allow other modules to initialize
}

void WiFiManager::loop() {
    static unsigned long lastCheck = 0;
    unsigned long now = millis();

    // Check status every 5 seconds if not connected
    if (WiFi.status() != WL_CONNECTED) {
        if (now - lastCheck > 5000) {
            lastCheck = now;
            Serial.println("WiFi not connected. Attempting reconnection...");
            WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
        }
    } else {
        static bool wasConnected = false;
        if (!wasConnected) {
            Serial.println("WiFi Connected!");
            Serial.print("IP Address: ");
            Serial.println(WiFi.localIP());
            wasConnected = true;
        }
    }
}

bool WiFiManager::isConnected() {
    return WiFi.status() == WL_CONNECTED;
}
