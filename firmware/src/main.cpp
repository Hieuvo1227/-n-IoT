#include <WiFi.h>
#include <PubSubClient.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ArduinoJson.h>
#include "config.h"

WiFiClient espClient;
PubSubClient mqtt(espClient);
MFRC522 rfid(SS_PIN, RST_PIN);

String topicResponse;
bool isLockdownActive = false;
unsigned long lastHeartbeat = 0;

// Hàm điều khiển ngoại vi
void beep(int times, int delayMs) {
  for(int i=0; i<times; i++) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(delayMs);
    digitalWrite(BUZZER_PIN, LOW);
    if(times > 1) delay(delayMs);
  }
}

void setupHardware() {
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_RED_PIN, OUTPUT);
  pinMode(LED_GREEN_PIN, OUTPUT);
  
  digitalWrite(RELAY_PIN, LOW); // Khóa cửa mặc định đóng
  digitalWrite(LED_RED_PIN, HIGH); // Báo hiệu có điện
  digitalWrite(LED_GREEN_PIN, LOW);
}

// Xử lý lệnh từ Backend
void mqttCallback(char* topic, byte* payload, unsigned int length) {
  String message;
  for (int i = 0; i < length; i++) message += (char)payload[i];
  
  StaticJsonDocument<256> doc;
  DeserializationError error = deserializeJson(doc, message);
  if (error) return;

  String command = doc["command"].as<String>();

  // Xử lý lệnh toàn cục (LOCKDOWN)
  if (String(topic) == TOPIC_BROADCAST) {
    if (command == "LOCKDOWN") {
      isLockdownActive = doc["active"].as<bool>();
      if (isLockdownActive) {
        digitalWrite(LED_RED_PIN, HIGH);
        digitalWrite(LED_GREEN_PIN, LOW);
        beep(3, 500); // Bíp dài cảnh báo
      }
    }
    return;
  }

  // Xử lý lệnh riêng cho Node (OPEN / DENY / REBOOT)
  if (command == "OPEN") {
    digitalWrite(LED_RED_PIN, LOW);
    digitalWrite(LED_GREEN_PIN, HIGH);
    digitalWrite(RELAY_PIN, HIGH); // Mở cửa
    beep(1, 200);
    delay(3000); // Mở trong 3 giây
    digitalWrite(RELAY_PIN, LOW);  // Đóng lại
    digitalWrite(LED_GREEN_PIN, LOW);
    digitalWrite(LED_RED_PIN, HIGH);
  } 
  else if (command == "DENY") {
    beep(2, 100); // Bíp bíp báo sai thẻ
  }
  else if (command == "REBOOT") {
    beep(5, 100);
    ESP.restart(); // Khởi động lại vi điều khiển
  }
}

void reconnect() {
  while (!mqtt.connected()) {
    if (mqtt.connect(NODE_ID, MQTT_USER, MQTT_PASS)) {
      mqtt.subscribe(topicResponse.c_str());
      mqtt.subscribe(TOPIC_BROADCAST);
    } else {
      delay(5000);
    }
  }
}

void setup() {
  Serial.begin(115200);
  SPI.begin();
  rfid.PCD_Init();
  setupHardware();

  // Khởi tạo topic riêng
  topicResponse = String("sams/door/response/") + MAC_ADDRESS;

  // Kết nối WiFi
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);

  mqtt.setServer(MQTT_BROKER, MQTT_PORT);
  mqtt.setCallback(mqttCallback);
}

void loop() {
  if (!mqtt.connected()) reconnect();
  mqtt.loop();

  // 1. Gửi Heartbeat mỗi 60 giây
  if (millis() - lastHeartbeat > 60000) {
    lastHeartbeat = millis();
    StaticJsonDocument<200> hbDoc;
    hbDoc["mac_address"] = MAC_ADDRESS;
    hbDoc["uptime"] = millis() / 1000;
    hbDoc["free_heap"] = ESP.getFreeHeap();
    
    char hbBuffer[200];
    serializeJson(hbDoc, hbBuffer);
    mqtt.publish(TOPIC_HEARTBEAT, hbBuffer);
  }

  // 2. Chặn quẹt thẻ nếu đang Lockdown
  if (isLockdownActive) {
    return; // Đóng băng logic đọc thẻ
  }

  // 3. Đọc thẻ RFID
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;

  String uid = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    uid += String(rfid.uid.uidByte[i] < 0x10 ? "0" : "");
    uid += String(rfid.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();

  // Đóng gói JSON gửi lên Backend
  StaticJsonDocument<200> reqDoc;
  reqDoc["mac_address"] = MAC_ADDRESS;
  reqDoc["rfid_uid"] = uid;
  
  char reqBuffer[200];
  serializeJson(reqDoc, reqBuffer);
  mqtt.publish(TOPIC_REQUEST, reqBuffer);

  rfid.PICC_HaltA(); // Dừng đọc thẻ hiện tại
}
