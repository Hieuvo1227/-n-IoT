# SAMS - Smart Access Management System 🛡️🛰️

SAMS là một hệ sinh thái kiểm soát ra vào thông minh, tích hợp sâu giữa phần cứng IoT (ESP32) và nền tảng quản trị hiện đại. Hệ thống không chỉ quản lý cửa mà còn tích hợp **Neural Risk Scoring** để ngăn chặn các truy cập trái phép dựa trên hành vi và trí tuệ nhân tạo.

---

## 🏗️ Kiến trúc Hệ thống (System Architecture)

```mermaid
graph TD
    subgraph "Physical Layer (IoT)"
        ESP["ESP32 Controller"] -->|RFID Data| MFRC["MFRC522 Reader"]
        ESP -->|Lock Signal| RELAY["Solenoid/Magnetic Lock"]
    end

    subgraph "Communication Layer"
        MQTT["EMQX Broker (MQTT)"] <-->|Dual-way Pub/Sub| ESP
        WS["Socket.io (WebSockets)"] <-->|Live Updates| ADMIN
    end

    subgraph "Intelligence Core (Backend)"
        NEST["NestJS Server"] <-->|Verify Access| MQTT
        NEST <-->|Push Alerts| WS
        NEST <-->|Auth & Analytics| PG[("PostgreSQL (TypeORM)")]
        NEST <-->|Audit & High-speed logs| MGO[("MongoDB (Mongoose)")]
    end

    subgraph "Operation Desk (Frontend)"
        ADMIN["Next.js Admin Dashboard"] <-->|REST API| NEST
    end

    ESP ---|Heartbeat| NEST
```

---

## 🛠️ Công nghệ cốt lõi (Tech Stack)

| Thành phần | Công nghệ sử dụng | Vai trò |
| :--- | :--- | :--- |
| **Backend** | NestJS, TypeORM, Mongoose | Xử lý nghiệp vụ, API, Logic AI |
| **Frontend** | Next.js 15, Tailwind CSS, SWR | Dashboard quản trị, Giám sát thời gian thực |
| **Database** | PostgreSQL, MongoDB | Lưu trữ cấu trúc & Nhật ký truy cập tốc độ cao |
| **Communication** | MQTT (Protocol), EMQX (Broker) | Giao tiếp phần cứng độ trễ thấp |
| **Real-time** | Socket.io (WebSockets) | Cập nhật Live Monitor không cần tải lại trang |
| **Firmware** | C++, Arduino/PlatformIO | Điều khiển ESP32, RFID Reader |

---

## 🚀 Hướng dẫn khởi chạy nhanh (Docker Compose)

Hệ thống SAMS đã được Docker hóa hoàn toàn. Bạn có thể khởi động toàn bộ hệ sinh thái chỉ với một lệnh duy nhất.

### 1. Yêu cầu hệ thống
- Docker & Docker Compose đã được cài đặt.
- Cấu hình file `.env` (Sử dụng các giá trị mặc định có sẵn).

### 2. Khởi chạy toàn bộ hệ thống
```bash
docker-compose up --build -d
```
Lệnh này sẽ khởi động:
- **PostgreSQL**: Lưu thông tin nhân sự và RBAC.
- **MongoDB**: Lưu nhật ký truy cập và Audit Logs.
- **EMQX**: Broker MQTT cho thiết bị IoT.
- **Backend**: API server (Port 3001).
- **Frontend**: Dashboard (Port 3000).

### 3. Truy cập hệ thống
- **Giao diện quản trị**: [http://localhost:3000](http://localhost:3000)
- **Tài liệu API (Swagger)**: [http://localhost:3001/api/docs](http://localhost:3001/api/docs)

---

## 🛡️ Các tính năng an ninh nâng cao

- **Emergency Lockdown**: Khóa toàn bộ tòa nhà trong 500ms qua lệnh broadcast MQTT.
- **Neural Risk Scoring**: Tự động đánh dấu các truy cập bất thường (sai giờ, sai vùng, thẻ lạ).
- **Bulk Onboarding**: Import hàng nghìn nhân sự qua CSV với cơ chế xử lý lỗi thông minh.
- **Advanced Audit**: Ghi lại mọi thao tác của Admin để phục vụ điều tra hậu kiểm.

---

## 🔮 Hướng phát triển & Mở rộng (Future Roadmap)

1. **Offline Access Cache**: Sử dụng Flash/EEPROM trên ESP32 để lưu trữ danh sách thẻ ưu tiên, cho phép ra vào khi mất kết nối.
2. **Visitor Management System (VMS)**: Quy trình cấp mã QR ngắn hạn tự động qua Email cho khách thăm.
3. **CCTV Integration**: Liên kết sự kiện truy cập với hệ thống Camera giám sát để truy xuất Video tức thì.
4. **Leave & Workflow Control**: Tự động hóa việc khóa thẻ khi nhân viên nghỉ phép và quy trình xin cấp quyền truy cập tạm thời.
5. **OTA Firmware Update**: Cập nhật phần mềm hàng loạt thiết bị từ xa qua WiFi.
6. **AI Face Recognition**: Tích hợp nhận diện khuôn mặt để bảo mật 2 lớp tại các vùng nhạy cảm.

---

## 📖 Tài liệu kỹ thuật chi tiết
- [Tài liệu API tương tác (Swagger UI)](http://localhost:3001/api/docs)
- [Báo cáo Tổng quan Kiến trúc (Markdown)](BAO_CAO_CAP_NHAT_KIEN_TRUC.md)
- [Báo cáo Chi tiết Dự án (Markdown)](BAO_CAO_CHI_TIET_DU_AN.md)
- [Sơ đồ đấu nối phần cứng (ESP32 Pinout)](hardware_assembly_guide.md)
- [Kịch bản thuyết trình & Demo Script](the_killer_demo_script.md)

---
*© 2024 SAMS Project - Designed for Advanced Building Security.*