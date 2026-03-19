# SAMS Hardware Assembly & Pinout Guide

Đặc điểm quan trọng: Sơ đồ vật lý (Hardware Wiring) của tất cả các khu vực (Zones) là **HOÀN TOÀN GIỐNG NHAU**. 

Sự khác biệt giữa các khu vực (ví dụ: "Cổng chính" và "Phòng Server") không nằm ở cách cắm dây, mà nằm ở **Định danh logic (MAC Address / Device ID)** được nạp vào mỗi vi điều khiển. Khi mạch gửi dữ liệu lên Backend, hệ thống sẽ tự động tra cứu để áp dụng luật Access Matrix tương ứng.

## ⚠️ CẢNH BÁO AN TOÀN & CHÁY MẠCH
- **Module RC522: BẮT BUỘC dùng điện 3.3V**. Nếu cắm vào chân 5V (VIN), module sẽ cháy ngay lập tức.
- **Cách li 12V**: Đảm bảo nguồn 12V cho Khóa cửa được cách ly hoàn toàn với mạch logic ESP32 thông qua Relay.

---

## 📍 Bảng Đấu Nối Chân Tiêu Chuẩn (Standard Node Pinout)

Dùng chung cho **MỌI** khu vực. Bạn có thể sản xuất hàng loạt (Mass Produce) các mạch này.

| Linh kiện | Chân Linh kiện | Chân ESP32 | Ghi chú kỹ thuật |
| :--- | :--- | :--- | :--- |
| **RFID RC522** | 3.3V | 3V3 | Nguồn cấp (Tuyệt đối không dùng 5V) |
| | RST | D22 | Chân Reset |
| | GND | GND | Nối đất |
| | MISO | D19 | SPI Master In Slave Out |
| | MOSI | D23 | SPI Master Out Slave In |
| | SCK | D18 | SPI Clock |
| | SDA (SS) | D5 | SPI Slave Select |
| **Relay Khóa** | VCC | VIN (5V) | Nguồn cấp cho cuộn hút |
| | GND | GND | Nối đất |
| | IN | **D21** | Tín hiệu đóng/mở cửa |
| **Còi Chip** | (+) | **D4** | Tín hiệu kêu Bíp |
| **LED Đỏ** | (+) | **D15** | Báo từ chối (Denied) / Lockdown |
| **LED Xanh** | (+) | **D2** | Báo hợp lệ (Granted) |

---

## 🛠 Cách phân biệt các Khu vực (Zones)

Khi nạp code C++ (Arduino/PlatformIO), chỉ cần thay đổi định danh trong file `config.h` trước khi nạp:

```cpp
// Nạp cho mạch lắp ở Cổng Chính
const char* NODE_ID = "NODE_MAIN_GATE";
const char* MAC_ADDRESS = "A1:B2:C3:D4:E5:01";

// --------------------------------------------------
// Khi nạp cho mạch lắp ở Phòng Server, chỉ cần sửa lại:
// const char* NODE_ID = "NODE_SERVER_ROOM";
// const char* MAC_ADDRESS = "A1:B2:C3:D4:E5:02";
```

Sau đó, trên trang **SysAdmin -> Smart Devices**, bạn hãy map địa chỉ MAC tương ứng với Zone bạn mong muốn. Backend sẽ tự động xử lý mọi logic phân quyền còn lại.

---

## 🔌 Sơ đồ khối nguồn

1. **USB (5V)**: Cấp nguồn cho ESP32 và cuộn hút Relay.
2. **ESP32 Regulator (3.3V)**: Cấp nguồn cho RC522 và các LED.
3. **External DC (12V)**: Cấp nguồn cho Khóa điện từ (Magnet Lock) đi qua tiếp điểm Relay.

```mermaid
graph TD
    PS1[External 12V Adapter] --> |COM| RL[Relay COM]
    RL --> |NO/NC| ML[Magnetic Lock]
    ML --> PS1
    
    USB[USB 5V/PowerBank] --> ESP[ESP32]
    ESP --> |3.3V| RFID[RC522 Sensor]
    ESP --> |D21| RL
    ESP --> |D15/D2| LED[LED Indicators]
    ESP --> |D4| BZ[Buzzer]
```

## 💾 Firmware & Source Code

Mã nguồn điều khiển cho ESP32 đã được chuẩn hóa để tương thích hoàn toàn với SAMS Backend:

- **Cấu hình**: [config.h](file:///d:/Đồ án quản lí tòa nhà/firmware/src/config.h) - Chứa thông tin WiFi, MQTT và MAC Address.
- **Logic chính**: [main.cpp](file:///d:/Đồ án quản lí tòa nhà/firmware/src/main.cpp) - Xử lý quẹt thẻ, lệnh Lockdown và Heartbeat.

### Thư viện cần thiết (Arduino IDE):
1. **PubSubClient** (Nick O'Leary)
2. **MFRC522** (GithubCommunity)
3. **ArduinoJson** (Benoit Blanchon - Bản v6)
