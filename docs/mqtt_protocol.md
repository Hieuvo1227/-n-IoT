# Giao thức MQTT (SAMS Protocol)

Tài liệu này đặc tả các Topic và cấu trúc Payload JSON được sử dụng để giao tiếp giữa thiết bị ESP32 (Firmware) và NestJS (Backend).

## 1. Topics Overview

| Topic | Hướng | Mô tả |
| :--- | :--- | :--- |
| `sams/door/request` | ESP32 -> Backend | Gửi yêu cầu truy cập khi quẹt thẻ RFID. |
| `sams/door/response/<MAC>` | Backend -> ESP32 | Trả về lệnh điều khiển (OPEN/DENY) cho thiết bị cụ thể. |
| `sams/door/heartbeat` | ESP32 -> Backend | Gửi tín hiệu "sống" định kỳ 60s để giám sát trạng thái node. |

## 2. Đặc tả Payload

### 2.1. Yêu cầu truy cập (Access Request)
**Topic:** `sams/door/request`

```json
{
  "mac_address": "AA:BB:CC:11:22:33",
  "rfid_uid": "A1B2C3D4"
}
```
- `mac_address`: Mã định danh duy nhất của thiết bị ESP32.
- `rfid_uid`: Mã UID của thẻ RFID vừa được quẹt.

### 2.2. Phản hồi từ hệ thống (Access Response)
**Topic:** `sams/door/response/AA:BB:CC:11:22:33`

**Trường hợp 1: Chấp nhận (OPEN)**
```json
{
  "command": "OPEN"
}
```
- ESP32 sẽ kích hoạt Relay trong 3 giây, đèn LED xanh sáng và còi bíp 1 lần.

**Trường hợp 2: Từ chối (DENY)**
```json
{
  "command": "DENY",
  "reason": "Invalid card or restricted zone"
}
```
- ESP32 sẽ bật đèn LED đỏ và còi kêu cảnh báo 3 lần dài.

### 2.3. Tín hiệu Heartbeat (Keep-Alive)
**Topic:** `sams/door/heartbeat`

```json
{
  "mac_address": "AA:BB:CC:11:22:33",
  "status": "ONLINE",
  "uptime_seconds": 3600
}
```
- Backend sử dụng dữ liệu này để hiển thị trạng thái thiết bị (Online/Offline) trên SysAdmin Dashboard.

## 3. Quy trình xử lý (Flow)

1. **ESP32** quẹt thẻ -> Publish tới `sams/door/request`.
2. **Backend** lắng nghe -> Kiểm tra DB (Postgres) -> Nếu hợp lệ -> Ghi Log (Mongo) -> Tính Risk Score.
3. **Backend** Publish kết quả tới topic response dựa trên MAC Address của thiết bị gửi.
4. **ESP32** nhận message -> Thực thi hành động phần cứng (Relay/LED/Buzzer).
