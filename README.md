# SAMS - Smart Access Management System

SAMS là một hệ thống quản lý truy cập thông minh tích hợp IoT, sử dụng ESP32 làm thiết bị đầu cuối, NestJS làm trung tâm xử lý dữ liệu và Next.js làm giao diện quản trị thời gian thực.

## 🚀 Tổng quan hệ thống
Hệ thống được thiết kế để kiểm soát truy cập an ninh thông minh với khả năng chấm điểm rủi ro (Risk Scoring) và giám sát thời gian thực.

- **Frontend**: Next.js App Router, Tailwind CSS, Socket.io-client.
- **Backend**: NestJS, PostgreSQL (TypeORM), MongoDB (Mongoose), MQTT, WebSockets.
- **Firmware**: C++ (PlatformIO/ESP32), Non-blocking State Machine, RFID MFRC522.
- **Infrastructure**: Docker Compose (Database & MQTT Broker).

## 📂 Cấu trúc thư mục
- `/backend`: Mã nguồn phía máy chủ xử lý logic và dữ liệu.
- `/frontend`: Giao diện Dashboard cho Admin và Nhân viên an ninh.
- `/firmware`: Mã nguồn C++ cho thiết bị ESP32.
- `/shared`: Các định nghĩa DTO và Constants dùng chung giữa các module.
- `/docs`: Tài liệu kỹ thuật chi tiết.
- `/db-init`: Script khởi tạo cơ sở dữ liệu.

## 🛠 Hướng dẫn thiết lập nhanh

### 1. Hạ tầng (Docker)
Chạy các dịch vụ cơ sở dữ liệu và MQTT broker:
```bash
docker-compose up -d
```

### 2. Backend
```bash
cd backend
npm install
npm run start:dev
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 4. Firmware (ESP32)
Sử dụng PlatformIO trong VS Code:
1. Mở thư mục `/firmware`.
2. Cấu hình WiFi và MQTT trong `src/config.h`.
3. Nhấn **Build** và **Upload** code vào ESP32.

## 📖 Tài liệu chi tiết
- [Kiến trúc hạ tầng & Giao tiếp (MQTT/WS)](docs/infrastructure.md)
- [Cấu trúc chi tiết dự án](docs/project_structure.md)
- [Giao thức MQTT (Topics & Payloads)](docs/mqtt_protocol.md)
- [Chi tiết kỹ thuật Firmware](docs/firmware_technical_detail.md)
- [Tích hợp Backend & Frontend](docs/backend_frontend_integration.md)

## 🔗 Liên kết Git
Repository: [https://github.com/Hieuvo1227/-n-IoT.git](https://github.com/Hieuvo1227/-n-IoT.git)

Thông tin đăng nhập mẫu dành cho SAMS Dashboard:
Email: admin@example.com
Mật khẩu: admin123
Vai trò: ADMIN (Toàn quyền quản trị)