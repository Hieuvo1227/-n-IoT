#include <Arduino.h>
#include <ArduinoJson.h>
#include "rfid_reader.h"
#include "config.h"
#include "mqtt_client.h"

MFRC522 _rfid(SS_PIN, RST_PIN);
unsigned long _lastReadTime = 0;
const unsigned long DEBOUNCE_DELAY = 3000; // 3 seconds between reads

void RFIDReader::setup() {
    SPI.begin();
    _rfid.PCD_Init();
    Serial.println("RFID Reader initialized (MFRC522).");
}

void RFIDReader::loop() {
    // Check if new card is present and can be read
    if (!_rfid.PICC_IsNewCardPresent()) {
        return;
    }

    if (!_rfid.PICC_ReadCardSerial()) {
        return;
    }

    unsigned long currentTime = millis();
    if (currentTime - _lastReadTime < DEBOUNCE_DELAY) {
        // Debounce: ignore multiple rapid scans
        _rfid.PICC_HaltA();
        _rfid.PCD_StopCrypto1();
        return;
    }

    String uid = uidToString(_rfid.uid.uidByte, _rfid.uid.size);
    Serial.print("Card detected! UID: ");
    Serial.println(uid);

    if (isLockdownActive) {
        Serial.println("LOCKDOWN ACTIVE: Access locally denied.");
        // Play local "Deny" signal without publishing to cloud
        digitalWrite(LED_RED_PIN, HIGH);
        delay(200);
        digitalWrite(LED_RED_PIN, LOW);
        delay(100);
        digitalWrite(LED_RED_PIN, HIGH);
        delay(500);
        digitalWrite(LED_RED_PIN, LOW);
    } else {
        publishAccessRequest(uid);
    }
    
    _lastReadTime = currentTime;

    // Halt PICC
    _rfid.PICC_HaltA();
    // Stop encryption on PCD
    _rfid.PCD_StopCrypto1();
}

String RFIDReader::getUID() {
    // This is effectively handled in the loop and publish flow
    return ""; 
}

void RFIDReader::publishAccessRequest(String rfid_uid) {
    JsonDocument doc;
    doc["mac_address"] = DEVICE_MAC;
    doc["rfid_uid"] = rfid_uid;

    char buffer[128];
    serializeJson(doc, buffer);

    Serial.print("Publishing Access Request: ");
    Serial.println(buffer);
    
    MqttClient::publish(TOPIC_DOOR_REQUEST, buffer);
}

String RFIDReader::uidToString(byte* buffer, byte bufferSize) {
    String res = "";
    for (byte i = 0; i < bufferSize; i++) {
        if (buffer[i] < 0x10) res += "0";
        res += String(buffer[i], HEX);
    }
    res.toUpperCase();
    return res;
}
