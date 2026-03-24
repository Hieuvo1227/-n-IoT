# BÁO CÁO CẬP NHẬT KIẾN TRÚC SAMS (MASTER ARCHITECTURE)

Hệ thống SAMS đã hoàn tất quá trình nâng cấp toàn diện, từ hạ tầng kỹ thuật đến trải nghiệm người dùng hiện đại theo phong cách Bizfly Cloud.

## 1. Hạ tầng & Bảo mật (Core Foundation)
- **Edge Middleware Security**: Kiểm soát truy cập chéo giữa các vai trò (SysAdmin, HR, Security, User) tại tầng Edge của Next.js.
- **WebSocket Neural Stream**: Luồng dữ liệu thời gian thực được mã hóa phục vụ giám sát và thông báo tức thì.
- **Customized Live Notifications**: Hệ thống thông báo thời gian thực cá nhân hóa. Mỗi tài khoản được gán vào một Room WebSocket riêng (`user_${id}`), đảm bảo thông báo đúng người, đúng thời điểm và có tính bảo mật cao.
- **Real-time Zero-Trust Verification**: Mọi yêu cầu truy cập (RFID/QR) đều thực hiện kiểm tra trạng thái tài khoản trực tiếp từ Database, đảm bảo các tài khoản bị đình chỉ sẽ bị vô hiệu hóa quyền truy cập ngay lập tức, bất kể mã định danh còn hiệu lực mã hóa hay không.
- **Enterprise Password Reset Flow**: Luồng khôi phục mật khẩu bảo mật chuẩn doanh nghiệp tích hợp SMTP Email, sử dụng Single-use Token có thời hạn để đảm bảo an toàn cho tài khoản.

## 2. Chi tiết các Phân hệ & Chức năng Hành động

### ⚙️ Phân hệ Kỹ thuật (SysAdmin)
- **Access Matrix Engine**: Rule Builder trực quan cho phép cấu hình ma trận truy cập phức tạp (Role, Zone, Time).
- **IoT Operational Control Center**: Quản lý node ESP32 với tính năng theo dõi trạng thái (Heartbeat) và điều khiển Reboot từ xa.
- **Workspace Switcher & Global Navigation**: Thanh điều hướng thông minh cho phép SysAdmin chuyển đổi nhanh chóng giữa các phân hệ (Admin, HR, Security) mà không làm mất ngữ cảnh công việc.
- **System Audit Logs**: Tự động ghi lại mọi thao tác quan trọng qua `AuditLogInterceptor` vào MongoDB.
- **Mock Data Utility**: Công cụ khởi tạo dữ liệu mẫu giúp quá trình kiểm thử và demo diễn ra nhanh chóng.

### 🏢 Phân hệ Nhân sự (HR)
- **Emergency Revocation (1-Click)**: Khóa thẻ và thu hồi quyền truy cập tức thì cho nhân sự nghỉ việc hoặc gặp sự cố.
- **Personnel Enrollment**: Quy trình cấp phát RFID gắn liền với hồ sơ nhân sự và quy tắc truy cập.
- **Bulk Onboarding (Partial Failure Logic)**: Tính năng nhập liệu hàng loạt từ CSV với cơ chế xử lý lỗi cục bộ thông minh, ghi nhận dòng lỗi mà không làm gián đoạn toàn bộ tiến trình.
- **HR Dashboard & Analytics**: Màn hình thống kê trực quan về tổng số nhân sự active, số lượng thẻ RFID đã cấp phát và biểu đồ tần suất truy cập theo phòng ban.
- **Time & Attendance Integration**: Hỗ trợ trích xuất dữ liệu log truy cập (log đầu ngày/cuối ngày) để tích hợp trực tiếp với hệ thống chấm công (Payroll) và ERP doanh nghiệp.
- **Advanced Filtering & Data Export**: Bộ lọc thông minh và khả năng xuất dữ liệu (Excel/CSV) phục vụ báo cáo và đối soát.

### 👮 Phân hệ An ninh (Security)
- **Real-time Access Log Stream**: Màn hình giám sát trực tiếp (Live Monitor) hiển thị luồng người ra vào thời gian thực, đi kèm Avatar nhân viên giúp bảo vệ đối chiếu nhân diện nhanh chóng.
- **Actionable Alerts**: Giám sát và xử lý cảnh báo (Acknowledge/Resolve) trực tiếp trên giao diện khi có sự cố.
- **Global Emergency Lockdown**: Lệnh phong tỏa toàn hệ thống tích hợp trực tiếp với Firmware ESP32.
- **Remote Door Release (Manual Override)**: Khả năng mở cửa thủ công từ xa một lần duy nhất từ Dashboard cho các trường hợp ngoại lệ (giám đốc quên thẻ, khách VIP).

### 📱 Phân hệ Nhân viên (User)
- **User Journey History**: Xem lịch sử truy cập cá nhân với dữ liệu vị trí và thời gian thực đầy đủ.
- **Dynamic QR Credential**: Mã QR tự động xoay vòng 30 giây phục vụ vào cửa thay thế thẻ vật lý.
- **Extended QR Request (2-4h)**: Tính năng yêu cầu mã QR thời hạn dài cho các trường hợp đặc biệt, tích hợp hệ thống tự động báo cáo về bàn trực an ninh.
- **Profile & Security Settings**: Cho phép cá nhân tự cập nhật ảnh đại diện, thay đổi mật khẩu và quản lý thông tin chức vụ cá nhân.
- **Self-Service Lost Card**: Chủ động báo mất và khóa thẻ cá nhân ngay trên ứng dụng di động.

## 3. Giao diện & Đa ngôn ngữ (Bizfly UI & I18n)
- **Bizfly Cloud Design System**: Giao diện chuyên nghiệp sử dụng phông chữ `Be Vietnam Pro` (Tối ưu hiển thị Tiếng Việt).
- **Unified Navigation System**: Hệ thống `UnifiedSidebar` và `UnifiedHeader` đồng nhất cho tất cả các Portal (Admin, HR, Security, User), đảm bảo trải nghiệm người dùng liền mạch.
- **Role-Based Branding**: Phân tách portal bằng màu sắc nhận diện (Admin-Blue, HR-Green, Security-Red).
- **Full Vietnamese Localization (100%)**: Hoàn thiện Việt hóa toàn bộ giao diện, menu, thông báo và modal, khắc phục hoàn toàn tình trạng trộn lẫn ngôn ngữ.

## 4. Tối ưu hóa Hiệu năng (Performance Optimization)
- **Backend Query Projection**: Tối ưu hóa truy vấn dữ liệu nhân sự, chỉ lấy các trường cần thiết để giảm tải cho DB và băng thông.
- **Parallel Promise Execution**: Áp dụng thực thi song song (Parallel execution) cho các tác vụ lấy dữ liệu và đếm tổng, giảm 50% thời gian phản hồi API.
- **Monorepo Controller**: Tích hợp các công cụ điều phối `concurrently` và tự động giải phóng cổng (`kill-port`), giúp quy trình khởi động hệ thống nhanh chóng và không bị lỗi xung đột cổng.

## 5. Tài khoản Kiểm thử (Demo Accounts)
- `admin@example.com` / `admin123` -> Quán trị ma trận & hạ tầng.
- `hr@example.com` / `hr123` -> Quản lý nhân sự & khóa thẻ.
- `guard@example.com` / `guard123` -> Trực ban & xử lý tình huống.
- `user@example.com` / `user123` -> Sử dụng QR & tự quản lý thẻ.

## 5. Bảo trì & Khắc phục sự cố
- **Reliability Enhancements**: Khắc phục các lỗi về Hydration, Type Safety và đồng bộ Schema tự động.
- **Security Tightening**: Mã hóa JWT Secret qua biến môi trường và siết chặt chính sách CORS.

## 6. Tích hợp Phần cứng & Firmware (Hardware-Software Integration)
- **Standardized Node Pinout**: Sơ đồ đấu nối ESP32 được chuẩn hóa đồng nhất cho mọi khu vực (Cổng chính, Phòng Server, Văn phòng), cho phép sản xuất hàng loạt thiết bị.
- **Logic-Based Differentiation**: Phân loại khu vực và áp dụng Access Matrix dựa trên địa chỉ MAC/Device ID, không phụ thuộc vào cấu hình dây.
- **Official firmware**: Bộ mã nguồn C++ (main.cpp & config.h) tích hợp đầy đủ các lệnh Lockdown, Reboot và Real-time Heartbeat.

## 7. Hướng phát triển & Mở rộng (Future Roadmap)
- **Offline Access Cache**: Trang bị bộ nhớ Flash (EEPROM) cho ESP32 để lưu trữ Whitelist, giúp ra vào bình thường ngay cả khi mất kết nối mạng.
- **Visitor Management System (VMS)**: Phân hệ chuyên dụng cấp mã QR thời hạn ngắn và gửi tự động qua Email cho khách thăm, đối tác.
- **CCTV Integration**: Liên kết sự kiện quẹt thẻ với hệ thống Camera giám sát, cho phép xem lại video tại thời điểm phát sinh cảnh báo.
- **Leave/Holiday Access Management**: Tự động vô hiệu hóa quyền truy cập trong những ngày nhân viên nghỉ phép hoặc đi công tác để tăng cường bảo mật.
- **Access Request Workflow**: Quy trình xin cấp quyền vào khu vực nhạy cảm hoặc làm việc ngoài giờ ngay trên User App, hỗ trợ phê duyệt đa cấp (HR/Admin).
- **OTA Firmware Updates**: Cho phép cập nhật phần mềm cho hàng loạt thiết bị từ xa qua WiFi (Over-The-Air) mà không cần tháo mạch.
