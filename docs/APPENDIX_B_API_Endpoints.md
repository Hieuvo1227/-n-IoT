# APPENDIX B: API Endpoints Specification

## Tài liệu hỗ trợ kỹ thuật Backend — Hệ thống SAMS

> **Base URL:** `http://localhost:3001/api`
> **Framework:** NestJS v10 (TypeScript)
> **Authentication:** JWT Bearer Token (trừ các endpoint Public)
> **API Documentation (Swagger UI):** `http://localhost:3001/docs`

---

## B.1. Authentication (`/api/auth`)

| # | Method | Endpoint | Mô tả | Auth |
|---|--------|----------|--------|------|
| 1 | `POST` | `/auth/login` | Đăng nhập — trả về `access_token` (JWT) và set `refresh_token` vào HTTP-Only Cookie | Public |
| 2 | `POST` | `/auth/refresh` | Làm mới access token từ refresh token cookie | Public (Cookie) |
| 3 | `POST` | `/auth/logout` | Đăng xuất, vô hiệu hóa refresh token và xóa cookie | JWT |
| 4 | `GET`  | `/auth/me` | Lấy thông tin người dùng hiện tại từ JWT | JWT |
| 5 | `GET`  | `/auth/qr-token` | Sinh QR token ngắn hạn 30 giây để mở cửa | JWT |
| 6 | `GET`  | `/auth/qr-extended?hours=N` | Sinh QR token dài hạn (2–4 giờ) | JWT |
| 7 | `POST` | `/auth/forgot-password` | Gửi email đặt lại mật khẩu | Public |
| 8 | `POST` | `/auth/reset-password` | Xác nhận đặt lại mật khẩu bằng token từ email | Public |

---

## B.2. Users Management (`/api/users`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/users/me` | Lấy thông tin profile của chính mình | JWT |
| 2 | `PATCH` | `/users/me` | Cập nhật profile cá nhân | JWT |
| 3 | `GET` | `/users/me/credentials` | Xem danh sách thẻ RFID của chính mình | JWT |
| 4 | `POST` | `/users/me/report-lost-card` | Báo mất thẻ RFID — vô hiệu hóa ngay lập tức | JWT |
| 5 | `GET` | `/users` | Danh sách tất cả nhân sự (phân trang, tìm kiếm) | SUPER_ADMIN, HR, SECURITY |
| 6 | `POST` | `/users` | Tạo nhân viên mới | SUPER_ADMIN, HR |
| 7 | `GET` | `/users/departments` | Lấy danh sách các phòng ban duy nhất | SUPER_ADMIN, HR |
| 8 | `GET` | `/users/roles` | Lấy danh sách các vai trò hệ thống | SUPER_ADMIN, HR |
| 9 | `GET` | `/users/admins` | Danh sách nhân sự cấp cao (Admins) | SUPER_ADMIN |
| 10 | `POST` | `/users/admins` | Tạo tài khoản Admin mới | SUPER_ADMIN |
| 11 | `GET` | `/users/:id` | Lấy thông tin chi tiết một nhân viên | SUPER_ADMIN, HR, SECURITY |
| 12 | `PATCH` | `/users/:id` | Cập nhật thông tin nhân viên theo ID | SUPER_ADMIN, HR |
| 13 | `DELETE` | `/users/:id` | Xóa nhân viên khỏi hệ thống | SUPER_ADMIN, HR |
| 14 | `PATCH` | `/users/:id/offboard` | Chấm dứt hợp đồng 1 chạm (1-Click Offboarding) | SUPER_ADMIN, HR |
| 15 | `PATCH` | `/users/:id/revoke` | Thu hồi toàn bộ quyền truy cập | SUPER_ADMIN, HR |
| 16 | `GET` | `/users/:id/credentials` | Xem danh sách thẻ RFID / credential của user | SUPER_ADMIN, HR |
| 17 | `PUT` | `/users/:id/rfid` | Gán/Cập nhật thẻ RFID cho user | SUPER_ADMIN, HR |
| 18 | `DELETE` | `/users/credentials/:credId` | Thu hồi credential theo ID | SUPER_ADMIN, HR |
| 19 | `POST` | `/users/import` | Import danh sách từ file CSV (multipart/form-data) | ADMIN, HR |

---

## B.3. Account (`/api/account`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `PATCH` | `/account/profile` | Cập nhật hồ sơ cá nhân (name, phone, avatar_url) | JWT |
| 2 | `POST` | `/account/avatar` | Tải lên ảnh đại diện (jpg, png, webp — max 2MB) | JWT |
| 3 | `POST` | `/account/change-password` | Thay đổi mật khẩu tài khoản | JWT |

---

## B.4. Profile Shortcuts

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/hr/me` | Lấy thông tin cá nhân (module HR) | JWT |
| 2 | `GET` | `/security/me` | Lấy thông tin cá nhân (module Security) | JWT |
| 3 | `GET` | `/sysadmin/me` | Lấy thông tin cá nhân (module SysAdmin) | JWT |

---

## B.5. Devices Management (`/api/devices`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `POST` | `/devices` | Đăng ký thiết bị mới | SUPER_ADMIN |
| 2 | `GET` | `/devices` | Danh sách tất cả thiết bị (phân trang) | SUPER_ADMIN |
| 3 | `GET` | `/devices/:id` | Lấy chi tiết thiết bị | SUPER_ADMIN |
| 4 | `PATCH` | `/devices/:id` | Cập nhật thông tin thiết bị | SUPER_ADMIN |
| 5 | `DELETE` | `/devices/:id` | Xóa thiết bị | SUPER_ADMIN |
| 6 | `POST` | `/devices/:id/reboot` | Reboot thiết bị từ xa qua MQTT | SUPER_ADMIN |
| 7 | `POST` | `/devices/reboot-all` | Reboot tất cả thiết bị | SUPER_ADMIN |

---

## B.6. Zones Management (`/api/zones`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/zones/public` | Danh sách các vùng (Công khai) | Public |
| 2 | `POST` | `/zones` | Tạo vùng không gian mới | SUPER_ADMIN |
| 3 | `GET` | `/zones` | Danh sách tất cả các vùng (phân trang) | All Roles |
| 4 | `GET` | `/zones/:id` | Lấy thông tin chi tiết một vùng | All Roles |
| 5 | `PATCH` | `/zones/:id` | Cập nhật thông tin vùng | SUPER_ADMIN |
| 6 | `DELETE` | `/zones/:id` | Xóa vùng khỏi hệ thống | SUPER_ADMIN |

---

## B.7. Departments (`/api/departments`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/departments` | Lấy danh sách tất cả phòng ban | SUPER_ADMIN, HR |
| 2 | `GET` | `/departments/:id` | Lấy thông tin chi tiết một phòng ban | SUPER_ADMIN, HR |
| 3 | `POST` | `/departments` | Tạo phòng ban mới | SUPER_ADMIN |
| 4 | `PATCH` | `/departments/:id` | Cập nhật thông tin phòng ban | SUPER_ADMIN |
| 5 | `DELETE` | `/departments/:id` | Xóa phòng ban | SUPER_ADMIN |

---

## B.8. Access Control (`/api/access-control`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `POST` | `/access-control/test-swipe` | Mock quẹt thẻ RFID (Test Only) | Public |
| 2 | `POST` | `/access-control/lockdown` | Kích hoạt khóa khẩn cấp toàn hệ thống | SUPER_ADMIN |
| 3 | `POST` | `/access-control/unlock` | Hủy khóa khẩn cấp — khôi phục bình thường | SUPER_ADMIN |
| 4 | `GET` | `/access-control/lockdown-status` | Trạng thái khóa hiện tại (ESP32 poll) | Public |

---

## B.9. Access Logs (`/api/access-logs`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/access-logs/my` | Lấy lịch sử truy cập của chính bản thân | JWT |
| 2 | `GET` | `/access-logs/user/:id` | Lấy lịch sử truy cập của một nhân viên | ADMIN, HR |
| 3 | `GET` | `/access-logs/attendance` | Báo cáo chấm công tổng hợp | SUPER_ADMIN, HR, MANAGER |
| 4 | `GET` | `/access-logs/heatmap` | Dữ liệu biểu đồ nhiệt mật độ truy cập | SUPER_ADMIN, HR, SECURITY |

---

## B.10. Access Rules (`/api/access-rules`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/access-rules` | Lấy danh sách tất cả quy tắc truy cập | SUPER_ADMIN, HR |
| 2 | `GET` | `/access-rules/:id` | Lấy chi tiết một quy tắc truy cập | SUPER_ADMIN, HR |
| 3 | `POST` | `/access-rules` | Tạo quy tắc truy cập mới | SUPER_ADMIN, HR |
| 4 | `PATCH` | `/access-rules/:id` | Cập nhật quy tắc truy cập | SUPER_ADMIN, HR |
| 5 | `DELETE` | `/access-rules/:id` | Xóa quy tắc truy cập | SUPER_ADMIN, HR |

---

## B.11. Access Requests (`/api/access-requests`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `POST` | `/access-requests` | Gửi yêu cầu quyền truy cập mới (Nội bộ) | JWT |
| 2 | `POST` | `/access-requests/public` | Gửi yêu cầu quyền truy cập mới (Công cộng) | Public |
| 3 | `GET` | `/access-requests/me` | Xem danh sách yêu cầu của chính mình | JWT |
| 4 | `GET` | `/access-requests` | Danh sách tất cả yêu cầu (Admin/HR) | SUPER_ADMIN, HR |
| 5 | `PATCH` | `/access-requests/:id/status` | Phê duyệt hoặc từ chối yêu cầu | SUPER_ADMIN |

---

## B.12. Access Profiles (`/api/access-profiles`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `POST` | `/access-profiles` | Tạo bản mẫu quyền truy cập mới | SUPER_ADMIN, HR |
| 2 | `GET` | `/access-profiles` | Danh sách tất cả các bản mẫu quyền | SUPER_ADMIN, HR |
| 3 | `GET` | `/access-profiles/:id` | Chi tiết một bản mẫu quyền | SUPER_ADMIN, HR |
| 4 | `PATCH` | `/access-profiles/:id` | Cập nhật bản mẫu quyền | SUPER_ADMIN, HR |
| 5 | `DELETE` | `/access-profiles/:id` | Xóa bản mẫu quyền | SUPER_ADMIN, HR |

---

## B.13. Alerts (`/api/alerts`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/alerts?page=1&limit=10` | Lấy danh sách cảnh báo an ninh (phân trang) | SUPER_ADMIN, SECURITY |
| 2 | `PATCH` | `/alerts/:id/resolve` | Xử lý / giải quyết cảnh báo | ADMIN, SECURITY |

---

## B.14. Statistics & Export (`/api/stats`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/stats/overview` | Thống kê tổng quan Dashboard | SUPER_ADMIN, HR, SECURITY, EMPLOYEE |
| 2 | `GET` | `/stats/export-logs?startDate=&endDate=` | Xuất access logs ra file CSV | SUPER_ADMIN, HR |

---

## B.15. Reports (`/api/reports`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/reports/summary?month=&department=` | Tổng hợp hoạt động truy cập theo nhân sự trong tháng | HR, SUPER_ADMIN |
| 2 | `GET` | `/reports/export?month=&department=` | Xuất báo cáo CSV | HR, SUPER_ADMIN |

---

## B.16. Shifts (Ca trực — `/api/shifts`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/shifts/stats` | Lấy dữ liệu thống kê ca trực hiện tại | SECURITY, SUPER_ADMIN |
| 2 | `POST` | `/shifts/handover` | Chốt ca trực hiện tại và bàn giao | SECURITY, SUPER_ADMIN |
| 3 | `PATCH` | `/shifts/:id/takeover` | Nhận bàn giao ca trực từ ca trước | SECURITY, SUPER_ADMIN |
| 4 | `GET` | `/shifts` | Xem lịch sử các ca trực (có phân trang) | SECURITY, SUPER_ADMIN |

---

## B.17. Guests (Khách mời — `/api/guests`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `POST` | `/guests/invite` | Tạo lời mời khách truy cập mới | JWT |
| 2 | `GET` | `/guests/my-invites` | Lấy danh sách khách đã bảo lãnh của tôi | JWT |
| 3 | `PATCH` | `/guests/:id/revoke` | Thu hồi quyền truy cập của khách | JWT |

---

## B.18. Notifications (`/api/notifications`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/notifications` | Lấy danh sách thông báo cá nhân | JWT |
| 2 | `PATCH` | `/notifications/:id/read` | Đánh dấu một thông báo đã đọc | JWT |
| 3 | `PATCH` | `/notifications/read-all` | Đánh dấu tất cả thông báo đã đọc | JWT |
| 4 | `POST` | `/notifications/send` | Gửi thông báo (ALL / SPECIFIC / DEPARTMENT) | SUPER_ADMIN, HR, SECURITY |

---

## B.19. Roles Management (`/api/roles`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `POST` | `/roles` | Tạo vai trò mới | SUPER_ADMIN |
| 2 | `GET` | `/roles` | Danh sách tất cả vai trò | SUPER_ADMIN, HR |
| 3 | `GET` | `/roles/:id` | Chi tiết một vai trò | SUPER_ADMIN, HR |
| 4 | `PATCH` | `/roles/:id` | Cập nhật vai trò | SUPER_ADMIN |
| 5 | `DELETE` | `/roles/:id` | Xóa vai trò | SUPER_ADMIN |

---

## B.20. System Settings (`/api/settings`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/settings` | Lấy cấu hình hệ thống toàn cục | SUPER_ADMIN |
| 2 | `PATCH` | `/settings` | Cập nhật cấu hình hệ thống | SUPER_ADMIN |
| 3 | `GET` | `/settings/health` | Kiểm tra trạng thái Health/Metrics Database | SUPER_ADMIN |
| 4 | `GET` | `/settings/slow-queries` | Top 10 truy vấn chậm nhất (CPU) | SUPER_ADMIN |
| 5 | `POST` | `/settings/purge-logs` | Xóa nhật ký cũ (> 30 ngày) | SUPER_ADMIN |
| 6 | `POST` | `/settings/database/vacuum` | Chống phân mảnh PostgreSQL (VACUUM ANALYZE) | SUPER_ADMIN |
| 7 | `POST` | `/settings/cache/clear` | Xóa toàn bộ Cache hệ thống | SUPER_ADMIN |

---

## B.21. Security (Emergency — `/api/security`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `POST` | `/security/lockdown` | Kích hoạt khóa khẩn cấp toàn cục (MQTT broadcast) | SECURITY, SUPER_ADMIN |
| 2 | `POST` | `/security/lockdown/lift` | Gỡ bỏ khóa khẩn cấp | SECURITY, ADMIN |

---

## B.22. Audit Trail (`/api/audit`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `GET` | `/audit/logs` | Truy xuất nhật ký hoạt động hệ thống (phân trang, lọc) | SUPER_ADMIN |

**Query Parameters:** `role`, `actor`, `start`, `end`, `method`, `status`, `page`, `limit`

---

## B.23. Mock Data (`/api/mock-data`)

| # | Method | Endpoint | Mô tả | Quyền |
|---|--------|----------|--------|-------|
| 1 | `POST` | `/mock-data/generate` | Sinh dữ liệu mẫu cho hệ thống (Dev only) | SUPER_ADMIN |

---

## B.24. WebSocket Events

| Namespace | Event | Mô tả |
|-----------|-------|--------|
| `/alerts` | `alert:new` | Cảnh báo an ninh mới (real-time) |
| `/alerts` | `lockdown:status` | Trạng thái khóa khẩn cấp thay đổi |
| `/live` | `access:live` | Luồng dữ liệu truy cập real-time |

---

## B.25. MQTT Topics (IoT Communication)

| Direction | Topic Pattern | Mô tả |
|-----------|--------------|--------|
| **PUB** (ESP32 → Backend) | `sams/door/request/{MAC}` | Gửi UID khi quẹt thẻ RFID |
| **PUB** (ESP32 → Backend) | `sams/door/heartbeat/{MAC}` | Gửi trạng thái thiết bị định kỳ (60s) |
| **SUB** (Backend → ESP32) | `sams/door/response/{MAC}` | Phản hồi GRANTED/DENIED |
| **SUB** (Backend → ESP32) | `sams/system/broadcast` | Lệnh LOCKDOWN / UNLOCK_ALL / NORMAL |
| **SUB** (Backend → ESP32) | `sams/system/vips` | Cập nhật danh sách VIP Offline Cache |
| **PUB** (Backend → All) | `sams/door/command/all` | Lệnh điều khiển toàn bộ thiết bị |

---

> **Tổng số API Endpoints: 76+**
> **Tổng số MQTT Topics: 6**
> **Tổng số WebSocket Events: 3**
