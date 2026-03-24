# BÁO CÁO CHI TIẾT DỰ ÁN SAMS (Smart Access Management System)

Dự án SAMS đã hoàn tất các giai đoạn phát triển chính và đang đi vào giai đoạn tối ưu hóa cuối cùng. Dưới đây là nội dung cập nhật về các tính năng và hạ tầng kỹ thuật mới nhất.

## 4. CÁC TÍNH NĂNG ĐÃ TRIỂN KHAI

### ⚙️ Hạ tầng & Bảo mật (Core Foundation)
- **[HOÀN TẤT] Báo mất thẻ (Lost Card Reporting)**: Tích hợp API vô hiệu hóa thông tin định danh tức thì ngay khi người dùng báo mất trên Portal.
- **[HOÀN TẤT] Password Reset Flow**: Luồng khôi phục mật khẩu qua Email (SMTP) với Single-use Token bảo mật cao.
- **[HOÀN TẤT] Zero-Trust Access Check**: Mọi yêu cầu truy cập đều thực hiện kiểm tra trạng thái tài khoản trực tiếp từ Database.

### 🏢 Phân hệ Quản trị & Nhân sự (Admin/HR)
- **[HOÀN TẤT] HR Dashboard & Analytics**: Bảng điều khiển thống kê tổng số nhân sự Active, số thẻ RFID đã cấp phát và biểu đồ truy cập theo phòng ban.
- **[HOÀN TẤT] Bulk Import (Partial Failure Logic)**: Nhập liệu nhân viên từ CSV với cơ chế xử lý lỗi cục bộ thông minh và báo cáo chi tiết.
- **[HOÀN TẤT] Time & Attendance Integration**: Tích hợp trích xuất log truy cập đầu ngày/cuối ngày phục vụ ERP/Payroll.
- **[HOÀN TẤT] Workspace Switcher & Unified UI**: Chuyển đổi nhanh giữa các phân hệ quản trị với bộ thành phần Sidebar/Header đồng nhất, hiện đại.
- **[HOÀN TẤT] Việt hóa & Typography**: Triển khai font 'Be Vietnam Pro' và hoàn tất dịch thuật 100% các phân hệ.

### 👮 Phân hệ An ninh & QR (Security/User)
- **[HOÀN TẤT] Real-time Access Log Stream**: Màn hình giám sát trực tiếp (Live Monitor) hiển thị luồng người ra vào thời gian thực kèm Avatar đối chiếu nhân diện.
- **[MỚI] QR Code thời hạn dài (Long-Duration QR)**: Hỗ trợ tạo mã QR có hiệu lực 2-4 giờ cho khách hoặc làm việc ngoài giờ, kèm cơ chế tự động báo cáo về Admin.
- **[HOÀN TẤT] Remote Door Release**: Khả năng mở cửa thủ công một lần duy nhất (Override) từ trang trực ban Security.
- **[HOÀN TẤT] Profile & Security Settings**: User tự quản lý ảnh đại diện, đổi mật khẩu và xem thông tin chức vụ cá nhân.

### 🔌 Phần cứng & Firmware (IoT Hardware)
- **[MỚI] Firmware ESP32 Chuẩn hóa**: Triển khai mã nguồn C++ hoàn thiện, hỗ trợ nhận lệnh Lockdown toàn cục, Reboot từ xa và gửi Heartbeat định kỳ mỗi 60s.

---

## 5. NỢ KỸ THUẬT VÀ KẾ HOẠCH KHẮC PHỤC (TECHNICAL DEBT)

Dự án đã thực hiện dọn dẹp các khoản "Nợ kỹ thuật" quan trọng để đảm bảo tính an toàn và khả năng mở rộng:

- **[ĐÃ XỬ LÝ] Bảo mật Biến môi trường**: Toàn bộ thông số nhạy cảm (MQTT Broker, JWT Secret) đã được đưa vào file `.env` và quản lý qua `ConfigService`.
- **[ĐÃ XỬ LÝ] Decoupling Architecture**: Sử dụng `EventEmitter2` để tách biệt logic Auth và Alert, loại bỏ hoàn toàn lỗi Circular Dependency.
- **[ĐÃ XỬ LÝ] Strong Typing**: Toàn bộ codebase (Backend & Frontend) đã được rà soát và vượt qua kiểm tra `tsc` nghiêm ngặt, loại bỏ kiểu `any` không cần thiết.
- **[ĐÃ XỬ LÝ] Tối ưu hóa Truy vấn**: Khắc phục lỗi N+1 và áp dụng Projection cho các API danh sách lớn.
- **[ĐÃ XỬ LÝ] Dọn dẹp mã nguồn**: Loại bỏ các thành phần giao diện cũ (Legacy Components) và tệp rác, tổ chức lại thư mục `scripts`.

---

## 6. KẾ HOẠCH HÀNH ĐỘNG TIẾP THEO (NEXT STEPS)

- **[HOÀN TẤT]** Kết nối và vận hành thực tế trên hạ tầng tòa nhà (Hardware Integration).
- **[Ưu tiên 1]** Kiểm thử chấp nhận người dùng (User Acceptance Testing - UAT) với các kịch bản thực tế.
- **[Ưu tiên 2]** Triển khai Docker Compose cho môi trường Production thực thụ.

---

## 7. HƯỚNG PHÁT TRIỂN & MỞ RỘNG (FUTURE ROADMAP)

Để đảm bảo hệ thống SAMS luôn tiên phong và đáp ứng nhu cầu tăng trưởng mở rộng, dự án đặt ra lộ trình phát triển như sau:

1. **Offline Access Cache**: Trang bị bộ nhớ Flash/EEPROM cho vi điều khiển ESP32 để lưu trữ Whitelist thẻ, giúp hệ thống vẫn tự động đóng/mở cửa được ngay cả khi mất kết nối mạng.
2. **Visitor Management System (VMS)**: Phân hệ cấp mã QR thời hạn cực ngắn (1-2 giờ) chuyên dụng cho khách, có tích hợp gửi tự động qua Email.
3. **CCTV Integration**: Liên kết sự kiện quẹt thẻ với mốc thời gian của hệ thống Camera để bảo vệ có thể xem lại video ngay lập tức khi phát sinh cảnh báo.
4. **Leave/Holiday Management**: Tự động vô hiệu hóa quyền truy cập trong những ngày nhân viên nghỉ phép hoặc đi công tác để bảo mật thẻ.
5. **Access Request Workflow**: Quy trình xin cấp quyền truy cập tạm thời hoặc làm việc ngoài giờ ngay trên User App, hỗ trợ phê duyệt trực tuyến.
6. **OTA Firmware Update**: Cập nhật phần mềm cho các node ESP32 trực tiếp qua WiFi không cần cắm cáp.
7. **AI Face Recognition**: Tích hợp nhận diện khuôn mặt làm lớp bảo mật thứ hai (MFA).

---

## 8. CHI TIẾT CÁC ĐOẠN CODE CỐT LÕI (CORE IMPLEMENTATION)

### 8.1. Logic Xử lý Import CSV (Backend)
```typescript
async importUsers(rows: any[]) {
  const report = { success: 0, failed: 0, errors: [] };
  for (const [index, row] of rows.entries()) {
    try {
      await this.userService.create(row);
      report.success++;
    } catch (e) {
      report.failed++;
      report.errors.push({ row: index + 1, reason: e.message });
    }
  }
  return report;
}
```

### 8.2. Xác thực Zero-Trust (Backend)
```typescript
// Kiểm tra trạng thái User ngay cả khi JWT còn hạn
const user = await this.userRepo.findOne({ where: { id: userId, status: 'ACTIVE' } });
if (!user) throw new ForbiddenException('User is not active');
```

### 8.3. Luồng dữ liệu Real-time (Chuẩn Architecture)

Hệ thống SAMS được thiết kế theo mô hình **Backend-Centric (Central Brain)** để đảm bảo tính an toàn (Security), độ trễ thấp (Latency) và tính sẵn sàng cao (Reliability). Máy chủ NestJS đóng vai trò trung tâm ra quyết định, không phụ thuộc vào trạng thái của trình duyệt Admin.

**Quy trình vận hành chuẩn Enterprise:**
1.  **Giai đoạn Yêu cầu (ESP32):** Khi có sự kiện quẹt thẻ, ESP32 phát (Publish) yêu cầu tới topic `sams/door/request/{MAC}` tại Broker `broker.emqx.io`.
2.  **Giai đoạn Quyết định (NestJS):** `MqttService` tiếp nhận bản tin, truy vấn PostgreSQL để kiểm tra ma trận quyền truy cập (Access Matrix).
3.  **Giai đoạn Phản hồi Song song (Parallel Flow):**
    -   **Phản hồi Phần cứng (Ưu tiên):** Backend bắn ngược lệnh `GRANTED/DENIED` trực tiếp xuống ESP32 qua MQTT để mở cửa ngay lập tức.
    -   **Báo cáo Giao diện (Background):** Backend đồng thời ghi Log và phát WebSocket tới Next.js để cập nhật bảng giám sát.

**Sơ đồ luồng dữ liệu (Sequence Diagram):**
```mermaid
sequenceDiagram
    participant E as ESP32 (Hardware)
    participant B as NestJS (Backend)
    participant D as PostgreSQL (Database)
    participant F as Next.js (Admin UI)

    E->>B: 1. MQTT Publish (sams/door/request/{MAC})
    Note over B: MqttService phân tích JSON
    B->>D: 2. Truy vấn Quyền truy cập (Access Matrix)
    D-->>B: Trả kết quả (Hợp lệ / Không hợp lệ)
    
    par Luồng Phản hồi Phần cứng (Quan trọng nhất)
        B-->>E: 3a. MQTT Publish (sams/door/response/{MAC})
        Note over E: Thực thi GRANTED/DENIED
    and Luồng Hiển thị Giao diện (Chạy song song)
        B->>D: 3b. Ghi Log truy cập (AccessLogs)
        B->>F: 3c. WebSocket Emit (live-device-request)
        Note over F: Đổ dữ liệu lên bảng Live Monitor
    end
```

---

## 9. KẾT LUẬN
Hệ thống SAMS hiện tại không chỉ là một giải pháp quản lý truy cập cơ bản mà đã trở thành một hệ sinh thái an ninh tích hợp sâu giữa phần cứng và phần mềm. Việc chuẩn hóa Firmware và cơ chế báo cáo an ninh thời gian thực giúp tòa nhà vận hành an toàn và chuyên nghiệp hơn.

http://localhost:18083/#/dashboard/overview