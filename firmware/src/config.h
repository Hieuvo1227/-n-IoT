/**
 * @file config.h
 * @brief SAMS Firmware v2.0 — Pinout Reference & Feature Status
 *
 * File này KHÔNG chứa WiFi/MQTT credentials (đã chuyển sang WiFiManager).
 * Dùng như tài liệu tham chiếu phần cứng và theo dõi TODO.
 *
 * Xem main.cpp để biết config runtime được quản lý qua WiFiManager Portal.
 */

#ifndef CONFIG_H
#define CONFIG_H

// ==================== PINOUT ESP32 ====================
//
//  MODULE           PIN NAME    GPIO    GHI CHÚ
// ──────────────────────────────────────────────────────
//  RFID RC522       SDA/SS       5      SPI Chip Select
//                   RST         15
//                   SCK         18      SPI Clock
//                   MISO        19      SPI Data In
//                   MOSI        21      SPI Data Out
//                   VCC          3.3V
//                   GND          GND
//
//  OLED SSD1306     SDA          4      I2C Data
//                   SCL         22      I2C Clock
//                   VCC          3.3V
//                   GND          GND
//                   Addr:        0x3C
//
//  RELAY            IN          27      HIGH = Mở cửa
//  BUZZER           +           26      HIGH = Kêu
//  NÚT RESET        S            0      GPIO0/BOOT – nhấn giữ khi bật nguồn
//
// ======================================================

// ==================== FEATURE STATUS ====================
//
//  [DONE v2.0]
//  ✅ RFID RC522 đọc UID thẻ
//  ✅ OLED hiển thị trạng thái (GRANTED / DENIED / LOCKDOWN)
//  ✅ WiFiManager – cấu hình WiFi/MQTT qua web portal, không hardcode
//  ✅ Anti-spam 3 giây giữa các lần quét thẻ
//  ✅ Lockdown flag từ Backend (MQTT broadcast)
//  ✅ UNLOCK_ALL command (sơ tán khẩn cấp)
//
//  [TODO – SẼ IMPLEMENT]
//  ⬜ Heartbeat mỗi 60s → sams/door/heartbeat/{MAC} {mac,uptime,heap,rssi}
//  ⬜ MQTT Authentication (username/password) cho EMQX nội bộ
//      → Thêm WiFiManagerParameter custom_mqtt_user/pass
//      → mqttClient.connect(id, user, pass)
//  ⬜ Xử lý lệnh REBOOT → ESP.restart()
//  ⬜ Poll lockdown-status sau reboot (HTTP GET /api/access-control/lockdown-status)
//      để đồng bộ với Backend tránh mất sync khi mất điện
//  ⬜ LED đỏ/xanh tách biệt (hiện chỉ dùng Buzzer)
//  ⬜ OTA Update qua ArduinoOTA – cập nhật firmware không cần USB
//  ⬜ Lưu cấu hình MQTT vào SPIFFS (/mqtt_config.json) để persist qua reboot
//  ⬜ Chuyển mqtt_server sang IP EMQX Docker nội bộ thay vì broker.emqx.io
//
// ======================================================

#endif // CONFIG_H
