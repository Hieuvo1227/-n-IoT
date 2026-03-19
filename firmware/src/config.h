#ifndef CONFIG_H
#define CONFIG_H

// ================= THÔNG TIN NODE =================
const char* NODE_ID = "NODE_MAIN_GATE";
const char* MAC_ADDRESS = "A1:B2:C3:D4:E5:01"; // Đổi MAC cho từng mạch

// ================= CẤU HÌNH WIFI & MQTT =================
const char* WIFI_SSID = "YOUR_WIFI_NAME";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";

const char* MQTT_BROKER = "192.168.1.100"; // IP của máy chủ NestJS hoặc EMQX
const int   MQTT_PORT = 1883;
const char* MQTT_USER = "sams_admin";
const char* MQTT_PASS = "sams_password";

// ================= TOPIC MQTT =================
const char* TOPIC_HEARTBEAT = "sams/node/heartbeat";
const char* TOPIC_REQUEST   = "sams/door/request";
const char* TOPIC_BROADCAST = "sams/door/command/all"; // Lắng nghe Lockdown

// ================= ĐỊNH NGHĨA CHÂN (PINOUT) =================
#define SS_PIN          5
#define RST_PIN         22
#define RELAY_PIN       21
#define BUZZER_PIN      4
#define LED_RED_PIN     15
#define LED_GREEN_PIN   2

#endif
