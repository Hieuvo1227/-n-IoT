# Chi tiết Kỹ thuật Firmware (ESP32)

Tài liệu này mô tả chi tiết kiến trúc, cấu hình chân (Pinout) và nguyên lý hoạt động của mã nguồn ESP32 trong hệ thống SAMS.

## 1. Kiến trúc Non-blocking
Firmware được thiết kế để hoạt động 24/7 mà không xảy ra tình trạng "đơ" máy nhờ vào kiến trúc **Non-blocking**:
- **Không sử dụng `delay()`**: Mọi việc chờ đợi (wait) đều được xử lý bằng hàm `millis()`.
- **State Machine (Máy trạng thái)**: Module `DoorController` sử dụng các trạng thái `IDLE`, `OPENING`, `DENYING` để điều khiển Relay và còi Buzzer đồng thời với việc đọc thẻ RFID.
- **Asynchronous Reconnection**: Logic kết nối WiFi và MQTT chạy ngầm. Nếu mất mạng, hệ thống vẫn tiếp tục polling thẻ RFID và sẵn sàng kết nối lại ngay khi có tín hiệu.

## 2. Cấu hình chân GPIO (Pinout)

| Linh kiện | Chân ESP32 (GPIO) | Chú thích |
| :--- | :--- | :--- |
| **RFID MFRC522** | | Giao tiếp SPI |
| - SDA (SS) | 5 | |
| - SCK | 18 | |
| - MOSI | 23 | |
| - MISO | 19 | |
| - RST | 22 | |
| **Actuators** | | |
| - Relay | 2 | Kích mức cao (High) để mở khóa. |
| - LED Xanh | 4 | Thành công. |
| - LED Đỏ | 16 | Thất bại. |
| - Buzzer | 17 | Còi báo hiệu. |

## 3. Các Module chính

### 3.1. WiFiManager
- Quản lý kết nối mạng.
- Tự động kiểm tra và kết nối lại sau mỗi 5 giây nếu mất tín hiệu.

### 3.2. MqttClient
- Duy trì kết nối với Broker.
- Xử lý nhận lệnh `OPEN`/`DENY` và chuyển tiếp tới `DoorController`.
- **Heartbeat Message**: Tự động gửi trạng thái `ONLINE` kèm thời gian hoạt động (`uptime_seconds`) lên topic `sams/door/heartbeat` định kỳ mỗi 60 giây.
- Cơ chế reconnect thông minh không làm gián đoạn vòng lặp chính.

### 3.3. RFIDReader
- Đọc UID từ thẻ RFID.
- **Debounce (Chống dội)**: Ngăn chặn việc gửi hàng loạt yêu cầu khi giữ thẻ lâu trên đầu đọc (mặc định 3 giây/lần).

### 3.4. DoorController
- Quản lý trạng thái khóa cửa.
- Điều khiển Relay (mở 3s) và phản hồi âm thanh/ánh sáng tương ứng với lệnh từ Backend.
- **Global Lockdown**: Hỗ trợ nhận lệnh phong tỏa cưỡng bức từ SysAdmin. Khi ở trạng thái Lockdown, mọi thẻ RFID (trừ thẻ VIP) đều bị từ chối mở cửa trực tiếp tại tầng Firmware.

## 4. Vòng lặp chính (Main Loop)
`main.cpp` thực hiện polling tất cả các module trong mỗi chu kỳ loop cực ngắn:
1. Duy trì kết nối (WiFi, MQTT).
2. Quét thẻ RFID.
3. Cập nhật trạng thái phần cứng (Relay, LED, Buzzer).
