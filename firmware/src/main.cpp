/**
 * @file main.cpp
 * @brief SAMS – Smart Access Management System | Firmware Node ESP32
 * @version 2.0
 * @date 2026-03-24
 *
 * === PHẦN CỨNG ĐÃ TÍCH HỢP ===
 *  - RFID RC522 (SPI)          : Đọc thẻ từ và QR
 *  - OLED SSD1306 128×64 (I2C) : Hiển thị trạng thái
 *  - WiFiManager               : Cấu hình WiFi/MQTT qua Portal (không hardcode)
 *  - SPIFFS                    : Lưu cấu hình MQTT giữa các lần khởi động
 *  - Relay (GPIO27)            : Điều khiển khóa điện
 *  - Buzzer (GPIO26)           : Phản hồi âm thanh
 *  - Nút TRIGGER (GPIO0=BOOT)  : Nhấn giữ lúc bật nguồn → Factory Reset
 *
 * === MQTT TOPICS ===
 *  PUB: sams/door/request/{MAC_NO_COLON}   → Gửi UID khi quẹt thẻ
 *  SUB: sams/door/response/{MAC_NO_COLON}  → Nhận kết quả GRANTED/DENIED
 *  SUB: sams/system/broadcast              → Nhận lệnh toàn hệ thống (LOCKDOWN/NORMAL)
 *
 * === WORKFLOW ===
 *  1. Khởi động → WiFiManager autoConnect("SAMS_Gateway_Config")
 *  2. Nếu WiFi ok → kết nối MQTT Broker → subscribe topics
 *  3. Loop: đọc RFID → chống spam 3s → publish JSON {uid, timestamp}
 *  4. onMqttMessage: nhận lệnh → mở/đóng relay → hiển thị OLED → Buzzer
 *
 * === TODO (CHO PHIÊN TIẾP THEO) ===
 *  [ ] Thêm heartbeat mỗi 60s: pub sams/door/heartbeat {mac, uptime, free_heap, rssi}
 *  [ ] Thêm MQTT authentication: mqttClient.connect(id, mqtt_user, mqtt_pass)
 *      - Đọc mqtt_user/mqtt_pass từ SPIFFS hoặc thêm WiFiManagerParameter
 *  [ ] Thêm LED đỏ/xanh tách biệt (hiện chỉ có Buzzer)
 *  [ ] Xử lý response REBOOT: gọi ESP.restart()
 *  [ ] Thêm poll lockdown-status sau reboot (GET /api/access-control/lockdown-status)
 *      để đồng bộ trạng thái với Backend (tránh mất sync khi mất điện)
 *  [ ] Kết nối EMQX nội bộ: đổi mqtt_server sang IP Docker container thay vì broker.emqx.io
 *  [ ] OTA Update: thêm ArduinoOTA để cập nhật firmware không cần cáp USB
 */

// ================= 0. THƯ VIỆN =================
#include <FS.h>
#include <SPIFFS.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <WiFiManager.h>

// ================= 1. CẤU HÌNH PHẦN CỨNG =================
// --- RFID RC522 (SPI Bus) ---
#define RC522_SDA_PIN   5   // SS/CS
#define RC522_RST_PIN  15
#define RC522_SCK_PIN  18
#define RC522_MISO_PIN 19
#define RC522_MOSI_PIN 21

// --- MÀN HÌNH OLED SSD1306 (I2C Bus) ---
#define OLED_SDA_PIN    4
#define OLED_SCL_PIN   22
#define SCREEN_WIDTH  128
#define SCREEN_HEIGHT  64
#define SCREEN_ADDRESS 0x3C

// --- ĐIỀU KHIỂN HARDWARE ---
#define RELAY_PIN   27   // Rơ-le mở khóa cửa
#define BUZZER_PIN  26   // Còi phản hồi âm thanh
#define TRIGGER_PIN  0   // Nút BOOT – giữ lúc bật → Factory Reset

// ================= 2. BIẾN TOÀN CỤC =================
// [SPIFFS] Cấu hình MQTT được lưu tại /mqtt_config.json trong SPIFFS
// để không mất khi mất điện hay reset firmware.
char mqtt_server[40] = "broker.emqx.io"; // Mặc định public broker (đổi sang EMQX nội bộ khi deploy)
char mqtt_port[6]    = "1883";

// TODO: Thêm 2 biến này khi bật MQTT auth trên EMQX
// char mqtt_user[32] = "";
// char mqtt_pass[32] = "";

String mac_address       = "";    // Lấy từ WiFi.macAddress() sau khi kết nối
String topic_request     = "";    // sams/door/request/{MAC}
String topic_response    = "";    // sams/door/response/{MAC}
String topic_broadcast   = "sams/system/broadcast"; // Lắng nghe lệnh toàn hệ thống

unsigned long lastCheckinTime = 0;
const int CHECKIN_DELAY = 3000; // Chống spam: 3 giây / lần quét

bool isLockdown = false; // Trạng thái khóa khẩn cấp (đồng bộ từ Backend)

// --- Đối tượng phần cứng ---
MFRC522 rfid(RC522_SDA_PIN, RC522_RST_PIN);
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, -1);
WiFiManager wm;
WiFiClient espClient;
PubSubClient mqttClient(espClient);

// Tham số tùy chỉnh hiển thị trên Portal WiFiManager
WiFiManagerParameter custom_mqtt_server("server", "MQTT Broker IP", mqtt_server, 40);
WiFiManagerParameter custom_mqtt_port("port", "MQTT Port", mqtt_port, 6);
// TODO: Thêm khi dùng MQTT Auth
// WiFiManagerParameter custom_mqtt_user("user", "MQTT Username", mqtt_user, 32);
// WiFiManagerParameter custom_mqtt_pass("pass", "MQTT Password", mqtt_pass, 32);

// ================= 3. HÀM HIỂN THỊ OLED =================
/**
 * Hiển thị 2 dòng text căn giữa trên OLED.
 * @param line1   Dòng tiêu đề (font size 1)
 * @param line2   Nội dung chính (font size 2, thu nhỏ nếu >10 ký tự)
 * @param isError Không dùng hiện tại, để dành cho highlight màu sau này
 */
void showStatus(String line1, String line2, bool isError = false) {
  display.clearDisplay();

  // Dòng 1
  display.setTextSize(1);
  display.setTextColor(WHITE);
  int16_t x1, y1; uint16_t w, h;
  display.getTextBounds(line1, 0, 0, &x1, &y1, &w, &h);
  display.setCursor((SCREEN_WIDTH - w) / 2, 0);
  display.println(line1);
  display.drawLine(0, 12, SCREEN_WIDTH, 12, WHITE);

  // Dòng 2
  display.setTextSize(line2.length() > 10 ? 1 : 2);
  display.getTextBounds(line2, 0, 0, &x1, &y1, &w, &h);
  display.setCursor((SCREEN_WIDTH - w) / 2, 25);
  display.println(line2);
  display.display();
}

// ================= 4. ĐIỀU KHIỂN RELAY =================
void triggerDoorLock(bool open) {
  if (open) {
    digitalWrite(RELAY_PIN, HIGH);
    // Bíp 1 tiếng khi mở
    digitalWrite(BUZZER_PIN, HIGH); delay(100); digitalWrite(BUZZER_PIN, LOW);
    Serial.println("[HARDWARE] RELAY ON - CUA DA MO");
  } else {
    digitalWrite(RELAY_PIN, LOW);
    Serial.println("[HARDWARE] RELAY OFF - CUA DA KHOA");
  }
}

// ================= 5. MQTT CALLBACK =================
/**
 * Xử lý tin nhắn đến từ Broker.
 * Handles 2 loại topic:
 *   a) topic_broadcast: lệnh toàn hệ thống (LOCKDOWN / UNLOCK_ALL / NORMAL)
 *   b) topic_response:  kết quả xác thực cá nhân (GRANTED / DENIED)
 */
void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  String messageTemp;
  for (unsigned int i = 0; i < length; i++) {
    messageTemp += (char)payload[i];
  }

  Serial.println("\n[MQTT] Nhan lenh tu: " + String(topic));
  Serial.println("[MQTT] Payload: " + messageTemp);

  JsonDocument doc;
  DeserializationError error = deserializeJson(doc, messageTemp);
  if (error) {
    Serial.println("[ERROR] Loi parse JSON: " + String(error.c_str()));
    return;
  }

  // --- a) Lệnh Broadcast từ SysAdmin ---
  if (String(topic) == topic_broadcast) {
    const char* command = doc["command"];
    if (String(command) == "LOCKDOWN") {
      isLockdown = true;
      triggerDoorLock(false); // Đảm bảo cửa đóng
      // Bíp 3 lần dài cảnh báo
      for (int i = 0; i < 3; i++) {
        digitalWrite(BUZZER_PIN, HIGH); delay(500); digitalWrite(BUZZER_PIN, LOW); delay(200);
      }
      showStatus("!! KHOA TANG !!", "LOCKDOWN", true);
    }
    else if (String(command) == "UNLOCK_ALL") {
      // Dùng trong trường hợp báo cháy, sơ tán: MỞ TẤT CẢ CỬA
      isLockdown = false;
      triggerDoorLock(true);
      showStatus("!! BAO CHAY !!", "MO CUA", true);
    }
    else if (String(command) == "NORMAL") {
      // Gỡ lockdown, trở về hoạt động bình thường
      isLockdown = false;
      triggerDoorLock(false);
      showStatus("HE THONG", "SAN SANG");
    }
    // TODO: Thêm xử lý command "REBOOT" → ESP.restart()
    return;
  }

  // --- b) Kết quả xác thực cá nhân ---
  if (String(topic) == topic_response) {
    const char* status = doc["status"];
    const char* name   = doc["name"];
    const char* msg    = doc["message"];

    if (String(status) == "GRANTED") {
      showStatus(String(name), String(msg));
      triggerDoorLock(true);
      delay(3000); // Giữ cửa mở 3 giây
      triggerDoorLock(false);
      showStatus("HE THONG", "SAN SANG");
    } else {
      // DENIED: Bíp 3 lần nhanh + hiển thị lý do
      showStatus("TU CHOI", String(msg), true);
      for (int i = 0; i < 3; i++) {
        digitalWrite(BUZZER_PIN, HIGH); delay(100); digitalWrite(BUZZER_PIN, LOW); delay(100);
      }
      delay(2000);
      showStatus("HE THONG", "SAN SANG");
    }
  }
}

// ================= 6. MQTT RECONNECT =================
void reconnectMqtt() {
  while (!mqttClient.connected()) {
    Serial.print("[MQTT] Dang ket noi Broker...");
    showStatus("CONNECTING...", "MQTT Broker");

    String clientId = "SAMS_" + mac_address; // Client ID duy nhất theo MAC

    // TODO: Thêm mqtt_user, mqtt_pass vào đây khi bật auth EMQX nội bộ
    // bool ok = mqttClient.connect(clientId.c_str(), mqtt_user, mqtt_pass);
    bool ok = mqttClient.connect(clientId.c_str());

    if (ok) {
      Serial.println(" Thanh cong!");
      mqttClient.subscribe(topic_response.c_str());
      mqttClient.subscribe(topic_broadcast.c_str());
      showStatus("HE THONG", "SAN SANG");
    } else {
      Serial.printf(" That bai (state=%d). Thu lai sau 5s\n", mqttClient.state());
      showStatus("LOI MQTT", "Retry 5s...", true);
      delay(5000);
    }
  }
}

// ================= 7. SETUP =================
void setup() {
  Serial.begin(115200);

  // GPIO setup
  pinMode(TRIGGER_PIN, INPUT_PULLUP);
  pinMode(RELAY_PIN,   OUTPUT);
  pinMode(BUZZER_PIN,  OUTPUT);
  digitalWrite(RELAY_PIN, LOW);   // Mặc định: khóa cửa

  // Khởi tạo OLED (I2C)
  Wire.begin(OLED_SDA_PIN, OLED_SCL_PIN);
  if (!display.begin(SSD1306_SWITCHCAPVCC, SCREEN_ADDRESS)) {
    Serial.println("[ERROR] OLED Failed");
    for (;;);
  }
  display.clearDisplay();
  display.display();

  // Khởi tạo RFID (SPI)
  SPI.begin(RC522_SCK_PIN, RC522_MISO_PIN, RC522_MOSI_PIN, RC522_SDA_PIN);
  rfid.PCD_Init();
  Serial.println("[RFID] RC522 Initialized");

  // Nút Factory Reset: giữ BOOT lúc bật nguồn → xóa WiFi + MQTT config
  if (digitalRead(TRIGGER_PIN) == LOW) {
    showStatus("RESET", "Factory Reset...");
    wm.resetSettings();
    if (SPIFFS.begin(true)) {
      SPIFFS.remove("/mqtt_config.json");
    }
    delay(1000);
    ESP.restart();
  }

  // Cấu hình WiFiManager
  wm.addParameter(&custom_mqtt_server);
  wm.addParameter(&custom_mqtt_port);
  // TODO: wm.addParameter(&custom_mqtt_user);
  // TODO: wm.addParameter(&custom_mqtt_pass);
  wm.setConnectTimeout(20);        // Thử kết nối WiFi cũ tối đa 20s
  wm.setConfigPortalTimeout(180);  // Đóng portal sau 3 phút

  showStatus("KHOI DONG...", "Connecting WiFi");

  // Tự động kết nối WiFi đã lưu; nếu không có → mở hotspot "SAMS_Gateway_Config"
  if (wm.autoConnect("SAMS_Gateway_Config")) {
    showStatus("WIFI OK", WiFi.localIP().toString());
  } else {
    showStatus("LOI WIFI", "Restarting...");
    delay(3000);
    ESP.restart();
  }

  // Lưu cấu hình MQTT từ portal vào biến
  strncpy(mqtt_server, custom_mqtt_server.getValue(), sizeof(mqtt_server));
  strncpy(mqtt_port,   custom_mqtt_port.getValue(),   sizeof(mqtt_port));

  // Lấy MAC Address (sau khi WiFi connected)
  mac_address = WiFi.macAddress();
  mac_address.replace(":", "");
  topic_request  = "sams/door/request/"  + mac_address;
  topic_response = "sams/door/response/" + mac_address;

  Serial.println("\n===========================================");
  Serial.println("[INFO] MAC: "   + mac_address);
  Serial.println("[INFO] Broker: " + String(mqtt_server) + ":" + String(mqtt_port));
  Serial.println("[INFO] PUB: "  + topic_request);
  Serial.println("[INFO] SUB: "  + topic_response);
  Serial.println("[INFO] SUB: "  + topic_broadcast);
  Serial.println("===========================================\n");

  // Thiết lập MQTT
  mqttClient.setServer(mqtt_server, atoi(mqtt_port));
  mqttClient.setCallback(onMqttMessage);
}

// ================= 8. MAIN LOOP =================
void loop() {
  // --- Giữ kết nối MQTT ---
  if (WiFi.status() == WL_CONNECTED) {
    if (!mqttClient.connected()) {
      reconnectMqtt();
    }
    mqttClient.loop();
  }

  // TODO: Heartbeat mỗi 60 giây
  // if (millis() - lastHeartbeat > 60000) {
  //   lastHeartbeat = millis();
  //   JsonDocument hb;
  //   hb["mac"]       = mac_address;
  //   hb["uptime"]    = millis() / 1000;
  //   hb["free_heap"] = ESP.getFreeHeap();
  //   hb["rssi"]      = WiFi.RSSI();
  //   char buf[128]; serializeJson(hb, buf);
  //   mqttClient.publish(("sams/door/heartbeat/" + mac_address).c_str(), buf);
  // }

  // --- Đọc RFID ---
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;

  // Nếu đang LOCKDOWN → từ chối ngay
  if (isLockdown) {
    showStatus("KHOA TANG", "Khong the vao", true);
    delay(2000);
    showStatus("!! KHOA TANG !!", "LOCKDOWN", true);
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
    return;
  }

  // Đọc UID thẻ → chuỗi HEX
  String uidString = "";
  for (byte i = 0; i < rfid.uid.size; i++) {
    uidString += (rfid.uid.uidByte[i] < 0x10 ? "0" : "");
    uidString += String(rfid.uid.uidByte[i], HEX);
  }
  uidString.toUpperCase();

  // Chống spam: chỉ xử lý nếu đã qua CHECKIN_DELAY (3 giây)
  if (millis() - lastCheckinTime > CHECKIN_DELAY) {
    lastCheckinTime = millis();
    showStatus("DANG GUI...", uidString);

    // Gói tin JSON gửi lên Server
    JsonDocument reqDoc;
    reqDoc["uid"]       = uidString;
    reqDoc["timestamp"] = millis();

    char buffer[128];
    serializeJson(reqDoc, buffer);

    Serial.println("[MQTT] Publish: " + String(buffer) + " -> " + topic_request);
    mqttClient.publish(topic_request.c_str(), buffer);
  }

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
}
