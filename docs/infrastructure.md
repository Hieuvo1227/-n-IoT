# Cấu trúc Hạ Tầng & Giao Tiếp Nội Bộ (SAMS)

Tài liệu này lưu trữ các thông tin quan trọng về kiến trúc mạng, API, và cách các thành phần trong hệ thống SAMS (Smart Access Management System) giao tiếp với nhau.

## 1. Hạ tầng Core (MQTT + WebSockets)

Backend NestJS được thiết lập dưới dạng **Hybrid Application**, hỗ trợ cả REST API truyền thống, MQTT cho thiết bị IoT (ESP32) và WebSockets cho Real-time Dashboard.

### 1.1. MQTT Broker
- **Mục đích:** Nhận tín hiệu quẹt thẻ từ firmware ESP32 và gửi lệnh điều khiển.
- **Mục đích:** Nhận tín hiệu quẹt thẻ từ firmware ESP32 và gửi lệnh điều khiển.
- **Cấu hình:** `MQTT_BROKER_URL` được thiết lập linh hoạt qua tệp `.env`.
- **Broker mặc định:** `mqtt://broker.emqx.io` (Public broker phục vụ Dev/Test).
- **Trạng thái:** Tương tác hai chiều hoàn thiện qua Microservice MQTT của NestJS.

### 1.2. WebSocket Gateway
- **Mục đích:** Đẩy dữ liệu (Access logs, cảnh báo an ninh) từ Backend lên Frontend Dashboard (Next.js) theo thời gian thực.
- **Endpoint:** `ws://localhost:3001`
- **Thành phần tham gia:**
  - `AlertWebsocketGateway` (tại `backend/src/websocket/alert.gateway.ts`) xử lý kết nối từ client.
  - `broadcastLiveAccess(data)`: Gửi thông tin luồng truy cập (live feed).
  - `broadcastSecurityAlert(data)`: Gửi cảnh báo bảo mật (VD: thẻ hết hạn, sai vùng nhiều lần, rủi ro cao).
- **Module tích hợp:** `WebsocketModule` (tại `backend/src/websocket/websocket.module.ts`) đã được import global ở `app.module.ts`.

## 2. Luồng Giao Tiếp Chính
*Cách các hệ thống tương tác nhau từ thiết bị vật lý tới giao diện người dùng.*

1. **Hardware (ESP32) -> Backend (MQTT):**
   - Thiết bị đọc RFID/QR và gửi tín hiệu định danh (UID) thông qua topic MQTT (VD: `sams/access/request`).
   
2. **Backend -> Database / Risk Engine:**
   - Khi nhận message MQTT, `AccessControlService` sẽ kiểm tra hợp lệ của thẻ (`PostgreSQL`).
   - Gọi `RiskEngineService` để chấm điểm rủi ro.
   - Ghi lại log xác thực vào `MongoDB`.

3. **Backend (WebSocket Gateway) -> Frontend:**
   - Tùy thuộc vào kết quả xác thực và điểm rủi ro (Risk Score), backend sẽ gọi `broadcastLiveAccess` hoặc `broadcastSecurityAlert`.
   - Message được đẩy xuống Frontend Next.js qua kênh Socket.io đã kết nối.

4. **Frontend Dashboard -> User:**
   - React components (Sử dụng Hook / Recharts) lắng nghe event WebSocket chuyên biệt.
   - UI tự động cập nhật Data Feed, hiển thị cảnh báo nhấp nháy, hoặc update các biểu đồ KPI theo thời gian thực mà không cần reload trang.

## 3. Quản lý Monorepo (Dev Environment)
Hệ thống được tổ chức dưới dạng Monorepo để đồng bộ hóa quy trình phát triển:
- **Khởi động tập trung:** Sử dụng lệnh `npm run dev` tại thư mục gốc để khởi chạy song song cả FE và BE.
- **Giải phóng tài nguyên:** Tích hợp cơ chế `kill-port` tự động để đảm bảo các cổng 3000 và 3001 luôn sẵn dụng trước khi khởi động.
