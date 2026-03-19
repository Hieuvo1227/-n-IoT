# BÁO CÁO CẬP NHẬT KIẾN TRÚC SAMS (MASTER ARCHITECTURE)

Hệ thống SAMS đã hoàn tất quá trình nâng cấp toàn diện, từ hạ tầng kỹ thuật đến trải nghiệm người dùng hiện đại theo phong cách Bizfly Cloud.

## 1. Hạ tầng & Bảo mật (Core Foundation)
- **Edge Middleware Security**: Kiểm soát truy cập chéo giữa các vai trò (SysAdmin, HR, Security, User) tại tầng Edge của Next.js.
- **WebSocket Neural Stream**: Luồng dữ liệu thời gian thực được mã hóa phục vụ giám sát và thông báo tức thì.
- **Customized Live Notifications**: Hệ thống thông báo thời gian thực cá nhân hóa. Mỗi tài khoản được gán vào một Room WebSocket riêng (`user_${id}`), đảm bảo thông báo đúng người, đúng thời điểm và có tính bảo mật cao.

## 2. Chi tiết các Phân hệ & Chức năng Hành động

### ⚙️ Phân hệ Kỹ thuật (SysAdmin)
- **Access Matrix Engine**: Rule Builder trực quan cho phép cấu hình ma trận truy cập phức tạp (Role, Zone, Time).
- **IoT Operational Control Center**: Quản lý node ESP32 với tính năng theo dõi trạng thái (Heartbeat) và điều khiển Reboot từ xa.
- **System Audit Logs**: Tự động ghi lại mọi thao tác quan trọng qua `AuditLogInterceptor` vào MongoDB.
- **Mock Data Utility**: Công cụ khởi tạo dữ liệu mẫu giúp quá trình kiểm thử và demo diễn ra nhanh chóng.

### 🏢 Phân hệ Nhân sự (HR)
- **Emergency Revocation (1-Click)**: Khóa thẻ và thu hồi quyền truy cập tức thì cho nhân sự nghỉ việc hoặc gặp sự cố.
- **Personnel Enrollment**: Quy trình cấp phát RFID gắn liền với hồ sơ nhân sự và quy tắc truy cập.
- **Advanced Filtering**: Bộ lọc thông minh hỗ trợ tìm kiếm nhanh theo tên, vai trò và trạng thái.

### 👮 Phân hệ An ninh (Security)
- **Actionable Alerts**: Giám sát và xử lý cảnh báo (Acknowledge/Resolve) trực tiếp trên giao diện.
- **Global Emergency Lockdown**: Lệnh phong tỏa toàn hệ thống tích hợp với Firmware ESP32.

### 📱 Phân hệ Nhân viên (User)
- **User Journey History**: Xem lịch sử truy cập cá nhân với dữ liệu vị trí và thời gian thực đầy đủ.
- **Dynamic QR Credential**: Mã QR tự động xoay vòng 30 giây phục vụ vào cửa thay thế thẻ vật lý.
- **Self-Service lost Card**: Chủ động báo mất và khóa thẻ cá nhân ngay trên ứng dụng di động.

## 3. Giao diện & Đa ngôn ngữ (Bizfly UI & I18n)
- **Bizfly Cloud Design System**: Giao diện chuyên nghiệp sử dụng phông chữ `Inter` & `Outfit`.
- **Role-Based Branding**: Phân tách portal bằng màu sắc nhận diện (Admin-Blue, HR-Green, Security-Red).
- **Bilingual Support (EN/VI)**: Hỗ trợ tiếng Anh và tiếng Việt toàn hệ thống cho mọi menu và nhãn điều hướng.

## 4. Tài khoản Kiểm thử (Demo Accounts)
- `admin@example.com` / `admin123` -> Quán trị ma trận & hạ tầng.
- `hr@example.com` / `hr123` -> Quản lý nhân sự & khóa thẻ.
- `guard@example.com` / `guard123` -> Trực ban & xử lý tình huống.
- `user@example.com` / `user123` -> Sử dụng QR & tự quản lý thẻ.

## 5. Bảo trì & Khắc phục sự cố
- **Reliability Enhancements**: Khắc phục các lỗi về Hydration, Type Safety và đồng bộ Schema tự động.
- **Security Tightening**: Mã hóa JWT Secret qua biến môi trường và siết chặt chính sách CORS.
