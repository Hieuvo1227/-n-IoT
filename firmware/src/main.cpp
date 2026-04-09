/**
 * @file main.cpp
 * @brief SAMS – Smart Access Management System | Firmware Node ESP32
 * @version 2.1 (Production Ready)
 * @date 2026-03-24
 *
 * === PHẦN CỨNG ĐÃ TÍCH HỢP ===
 *  - RFID RC522 (SPI)          : Đọc thẻ từ và QR
 *  - OLED SSD1306 128×64 (I2C) : Hiển thị trạng thái
 *  - WiFiManager               : Cấu hình WiFi/MQTT qua Portal
 *  - SPIFFS                    : Lưu cấu hình MQTT vĩnh viễn
 *  - Relay (GPIO27)            : Điều khiển khóa điện
 *  - Buzzer (GPIO26)           : Phản hồi âm thanh
 *
 * === MQTT TOPICS ===
 *  PUB: sams/door/request/{MAC}      → Gửi UID khi quẹt thẻ
 *  PUB: sams/door/heartbeat/{MAC}    → Gửi trạng thái định kỳ (60s)
 *  SUB: sams/door/response/{MAC}     → Nhận kết quả GRANTED/DENIED
 *  SUB: sams/system/broadcast        → Nhận lệnh LOCKDOWN/UNLOCK_ALL/NORMAL
 */

#include <FS.h>
#include <SPIFFS.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Preferences.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <WiFiManager.h>

// ================= 1. CẤU HÌNH PINOUT =================
#define RC522_SDA_PIN   5
#define RC522_RST_PIN  15
#define RC522_SCK_PIN  18
#define RC522_MISO_PIN 19
#define RC522_MOSI_PIN 21

#define OLED_SDA_PIN    4
#define OLED_SCL_PIN   22
#define SCREEN_WIDTH  128
#define SCREEN_HEIGHT  64
#define SCREEN_ADDRESS 0x3C

#define RELAY_PIN   27
#define BUZZER_PIN  26
#define TRIGGER_PIN  0

// ================= 2. BIẾN TOÀN CỤC =================
char mqtt_server[40] = "192.168.1.185"; // IP của máy chạy EMQX Docker (WiFi adapter)
char mqtt_port[6]    = "1883";
char mqtt_user[32]   = "sams_node";
char mqtt_pass[32]   = "wEK9A_RWwSqejpz76qhf-w";

String mac_address     = "";
String topic_request   = "";
String topic_response  = "";
String topic_heartbeat = "";
String topic_broadcast = "sams/system/broadcast";

unsigned long lastCheckinTime   = 0;
unsigned long lastHeartbeatTime = 0;
const int CHECKIN_DELAY   = 3000;  // 3s chống spam
const int HEARTBEAT_DELAY = 60000; // 60s gửi heartbeat

bool isLockdown = false;
bool shouldSaveConfig = false;

MFRC522 rfid(RC522_SDA_PIN, RC522_RST_PIN);
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
WiFiClient espClient;
PubSubClient mqttClient(espClient);

// Callback lưu cấu hình từ WiFiManager
void saveConfigCallback() {
  Serial.println("[WM] Config changed, should save.");
  shouldSaveConfig = true;
}

// ================= 3. QUẢN LÝ DỮ LIỆU (SPIFFS) =================
void loadConfig() {
  if (SPIFFS.begin(true)) {
    if (SPIFFS.exists("/mqtt_config.json")) {
      File configFile = SPIFFS.open("/mqtt_config.json", "r");
      if (configFile) {
        JsonDocument doc;
        DeserializationError error = deserializeJson(doc, configFile);
        if (!error) {
          strcpy(mqtt_server, doc["mqtt_server"] | mqtt_server);
          strcpy(mqtt_port,   doc["mqtt_port"]   | mqtt_port);
          strcpy(mqtt_user,   doc["mqtt_user"]   | mqtt_user);
          strcpy(mqtt_pass,   doc["mqtt_pass"]   | mqtt_pass);
        }
      }
      configFile.close();
    }
  }
}

void saveConfig() {
  JsonDocument doc;
  doc["mqtt_server"] = mqtt_server;
  doc["mqtt_port"]   = mqtt_port;
  doc["mqtt_user"]   = mqtt_user;
  doc["mqtt_pass"]   = mqtt_pass;

  File configFile = SPIFFS.open("/mqtt_config.json", "w");
  if (configFile) {
    serializeJson(doc, configFile);
    configFile.close();
    Serial.println("[SPIFFS] Saved new config.");
  }
}

// ================= 4. HIỂN THỊ OLED =================
void showStatus(String line1, String line2, bool isError = false) {
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(WHITE);
  int16_t x1, y1; uint16_t w, h;
  display.getTextBounds(line1, 0, 0, &x1, &y1, &w, &h);
  display.setCursor((SCREEN_WIDTH - w) / 2, 0);
  display.println(line1);
  display.drawLine(0, 12, SCREEN_WIDTH, 12, WHITE);

  display.setTextSize(line2.length() > 12 ? 1 : 2);
  display.getTextBounds(line2, 0, 0, &x1, &y1, &w, &h);
  display.setCursor((SCREEN_WIDTH - w) / 2, 28);
  display.println(line2);
  display.display();
}

// ================= 5. MQTT HELPERS =================
void sendHeartbeat() {
  JsonDocument doc;
  doc["mac"]       = mac_address;
  doc["uptime"]    = millis() / 1000;
  doc["free_heap"] = ESP.getFreeHeap();
  doc["rssi"]      = WiFi.RSSI();
  doc["version"]   = "2.1";

  char buffer[256];
  serializeJson(doc, buffer);
  mqttClient.publish(topic_heartbeat.c_str(), buffer);
  Serial.println("[MQTT] Heartbeat sent.");
}

void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String message;
  for (unsigned int i = 0; i < length; i++) message += (char)payload[i];
  
  JsonDocument doc;
  if (deserializeJson(doc, message)) return;

  if (String(topic) == topic_broadcast) {
    const char* cmd = doc["command"];
    if (String(cmd) == "LOCKDOWN") {
      isLockdown = true;
      digitalWrite(RELAY_PIN, LOW);
      showStatus("!! KHOA TANG !!", "LOCKDOWN");
    } else if (String(cmd) == "UNLOCK_ALL") {
      isLockdown = false;
      digitalWrite(RELAY_PIN, HIGH);
      showStatus("!! BAO CHAY !!", "MO CUA");
    } else if (String(cmd) == "NORMAL") {
      isLockdown = false;
      digitalWrite(RELAY_PIN, LOW);
      showStatus("SAMS v2.1", "SAN SANG");
    }
  } else if (String(topic) == "sams/system/vips") {
    // Nhận mảng chuỗi VIP UIDs từ Backend
    const char* vips = doc["vips"];
    if (vips) {
      Preferences prefs;
      prefs.begin("sams_vips", false); // RW mode
      prefs.putString("vip_keys", vips);
      prefs.end();
      Serial.println("[MQTT] Updated VIP Offline Cache.");
      showStatus("CACHE SAVED", "VIP Updated");
      delay(1500);
      showStatus("SAMS v2.1", "SAN SANG");
    }
  } else if (String(topic) == topic_response) {
    const char* status = doc["status"];
    const char* name   = doc["name"]   | "UNKNOWN";
    const char* msg    = doc["message"] | "---";

    if (String(status) == "GRANTED") {
      // ═══════════════════════════════════════════════════
      Serial.println("\n╔══════════════════════════════════╗");
      Serial.println("║  ✔  KET QUA: GRANTED            ║");
      Serial.println("╠══════════════════════════════════╣");
      Serial.println("║  Nhan vien : " + String(name));
      Serial.println("║  Thong bao : " + String(msg));
      Serial.println("║  CUA: DA MO (3 giay)            ║");
      Serial.println("╚══════════════════════════════════╝\n");
      // ═══════════════════════════════════════════════════
      showStatus("XAC NHAN", msg);
      digitalWrite(RELAY_PIN, HIGH);
      digitalWrite(BUZZER_PIN, HIGH); delay(100); digitalWrite(BUZZER_PIN, LOW);
      delay(3000);
      digitalWrite(RELAY_PIN, LOW);
      showStatus("SAMS v2.1", "SAN SANG");
    } else {
      // ═══════════════════════════════════════════════════
      Serial.println("\n╔══════════════════════════════════╗");
      Serial.println("║  ✘  KET QUA: DENIED             ║");
      Serial.println("╠══════════════════════════════════╣");
      Serial.println("║  Nhan vien : " + String(name));
      Serial.println("║  Ly do     : " + String(msg));
      Serial.println("╚══════════════════════════════════╝\n");
      // ═══════════════════════════════════════════════════
      showStatus("TU CHOI", msg);
      for(int i=0; i<3; i++) { digitalWrite(BUZZER_PIN, HIGH); delay(80); digitalWrite(BUZZER_PIN, LOW); delay(80); }
      delay(2000);
      showStatus("SAMS v2.1", "SAN SANG");
    }
  }
}

void reconnectMqtt() {
  while (!mqttClient.connected()) {
    showStatus("CONNECTING", "MQTT Broker");
    String clientId = "SAMS_" + mac_address;
    if (mqttClient.connect(clientId.c_str(), mqtt_user, mqtt_pass)) {
      mqttClient.subscribe(topic_response.c_str());
      mqttClient.subscribe(topic_broadcast.c_str());
      mqttClient.subscribe("sams/system/vips");
      showStatus("SAMS v2.1", "OK - ONLINE");
      sendHeartbeat();
    } else {
      delay(5000);
    }
  }
}

// ================= 6. SETUP & LOOP =================
void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(TRIGGER_PIN, INPUT_PULLUP);
  digitalWrite(RELAY_PIN, LOW);

  Wire.begin(OLED_SDA_PIN, OLED_SCL_PIN);
  display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS);
  showStatus("KHOI DONG", "Loading SPIFFS...");

  loadConfig();

  SPI.begin(RC522_SCK_PIN, RC522_MISO_PIN, RC522_MOSI_PIN, RC522_SDA_PIN);
  rfid.PCD_Init();

  WiFiManager wm;
  wm.setSaveConfigCallback(saveConfigCallback);
  
  WiFiManagerParameter c_server("server", "MQTT Server", mqtt_server, 40);
  WiFiManagerParameter c_port("port", "MQTT Port", mqtt_port, 6);
  WiFiManagerParameter c_user("user", "MQTT User", mqtt_user, 32);
  WiFiManagerParameter c_pass("pass", "MQTT Pass", mqtt_pass, 32);

  wm.addParameter(&c_server);
  wm.addParameter(&c_port);
  wm.addParameter(&c_user);
  wm.addParameter(&c_pass);

  if (digitalRead(TRIGGER_PIN) == LOW) {
    showStatus("FACTORY RESET", "Wiping Config");
    wm.resetSettings();
    if (SPIFFS.begin()) SPIFFS.remove("/mqtt_config.json");
    delay(1000); ESP.restart();
  }

  showStatus("WIFI", "Configure SAMS");
  if (!wm.autoConnect("SAMS_Config_Portal")) ESP.restart();

  strcpy(mqtt_server, c_server.getValue());
  strcpy(mqtt_port,   c_port.getValue());
  strcpy(mqtt_user,   c_user.getValue());
  strcpy(mqtt_pass,   c_pass.getValue());

  if (shouldSaveConfig) saveConfig();

  mac_address = WiFi.macAddress();
  mac_address.replace(":", "");
  topic_request   = "sams/door/request/" + mac_address;
  topic_response  = "sams/door/response/" + mac_address;
  topic_heartbeat = "sams/door/heartbeat/" + mac_address;

  mqttClient.setServer(mqtt_server, atoi(mqtt_port));
  mqttClient.setCallback(onMqttMessage);
}

void loop() {
  if (!mqttClient.connected()) reconnectMqtt();
  mqttClient.loop();

  if (millis() - lastHeartbeatTime > HEARTBEAT_DELAY) {
    lastHeartbeatTime = millis();
    sendHeartbeat();
  }

  if (rfid.PICC_IsNewCardPresent() && rfid.PICC_ReadCardSerial()) {
    if (isLockdown) {
      showStatus("LOCKDOWN", "Tu choi quet", true);
      delay(2000); showStatus("!! KHOA TANG !!", "LOCKDOWN");
    } else if (millis() - lastCheckinTime > CHECKIN_DELAY) {
      lastCheckinTime = millis();
      String uid = "";
      for (byte i = 0; i < rfid.uid.size; i++) {
        uid += (rfid.uid.uidByte[i] < 0x10 ? "0" : "");
        uid += String(rfid.uid.uidByte[i], HEX);
      }
      uid.toUpperCase();

      // ═══════════════════════════════════════════════════
      //  THẺ VỪA QUÉT — THÔNG TIN CẤP PHÁT
      // ═══════════════════════════════════════════════════
      Serial.println("\n╔══════════════════════════════════╗");
      Serial.println("║        THẺ VỪA ĐƯỢC QUÉT        ║");
      Serial.println("╠══════════════════════════════════╣");
      Serial.println("║  UID  : " + uid);
      Serial.println("║  MAC  : " + mac_address);
      Serial.println("╠══════════════════════════════════╣");
      Serial.println("║  >> Copy UID vao Dashboard <<    ║");
      Serial.println("╚══════════════════════════════════╝\n");

      // Nếu có WiFi -> Gửi API như bình thường
      if (WiFi.status() == WL_CONNECTED && mqttClient.connected()) {
        JsonDocument doc;
        doc["uid"] = uid;
        doc["mac"] = mac_address;
        char buffer[128];
        serializeJson(doc, buffer);
        mqttClient.publish(topic_request.c_str(), buffer);
        showStatus("PENDING", "Waiting API...");
      } else {
        // [PHASE 7]: Mất mạng -> Chuyển sang chế độ Offline Priority Cache
        Serial.println("[OFFLINE] Mat ket noi. Kiem tra cache VIP...");
        showStatus("OFFLINE", "Kiem tra VIP...");
        
        Preferences prefs;
        prefs.begin("sams_vips", true); // RO mode
        // Lấy danh sách VIP UIDs, cách nhau bằng dấu phẩy
        String vipList = prefs.getString("vip_keys", "A1B2C3D4,E5F6A7B8,12345678"); 
        prefs.end();

        if (vipList.indexOf(uid) != -1) {
           Serial.println("[OFFLINE] VIP MATCH! Mo cua.");
           showStatus("XAC NHAN", "VIP OFFLINE");
           digitalWrite(RELAY_PIN, HIGH);
           digitalWrite(BUZZER_PIN, HIGH); delay(100); digitalWrite(BUZZER_PIN, LOW);
           delay(3000);
           digitalWrite(RELAY_PIN, LOW);
           showStatus("SAMS v2.1", "SAN SANG");
        } else {
           Serial.println("[OFFLINE] TU CHOI.");
           showStatus("TU CHOI", "Khong phai VIP");
           for(int i=0; i<3; i++) { digitalWrite(BUZZER_PIN, HIGH); delay(80); digitalWrite(BUZZER_PIN, LOW); delay(80); }
           delay(2000);
           showStatus("SAMS v2.1", "SAN SANG");
        }
      }
    }
    rfid.PICC_HaltA(); rfid.PCD_StopCrypto1();
  }
}
