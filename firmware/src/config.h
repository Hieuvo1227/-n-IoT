#ifndef CONFIG_H
#define CONFIG_H

// WiFi Configuration
const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// MQTT Configuration
const char* MQTT_BROKER = "192.168.1.100"; // Địa chỉ IP của Server (NestJS/Mosquitto)
const int MQTT_PORT = 1883;

// Device Identification
const char* DEVICE_MAC = "AA:BB:CC:11:22:33";

// MQTT Topics
const char* TOPIC_DOOR_REQUEST = "sams/door/request";
const char* TOPIC_DOOR_RESPONSE_PREFIX = "sams/door/response/";
const char* TOPIC_SYSTEM_BROADCAST = "sams/system/broadcast";

// System State
extern volatile bool isLockdownActive;

// Hardware Pins
#define RST_PIN 22
#define SS_PIN  21
#define RELAY_PIN 15
#define LED_RED_PIN 2
#define LED_GREEN_PIN 4
#define BUZZER_PIN 13

#endif // CONFIG_H
