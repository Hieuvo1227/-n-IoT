# Tích hợp Backend & Frontend (SAMS Architecture)

Tài liệu này mô tả cách luồng dữ liệu và xác thực được triển khai giữa Next.js (Frontend) và NestJS (Backend).

## 1. Cơ chế Xác thực (Authentication)

Dự án sử dụng cơ chế **JWT (JSON Web Token)** được lưu trong Cookies.

- **Login Flow**:
  1. Frontend gửi Email/Password tới `/api/auth/login`.
  2. Backend trả về `access_token` (JWT).
  3. Frontend (Next.js) lưu Token vào Cookies (`js-cookie`).
  4. `AuthContext` giải mã Token để lấy thông tin `role_name` và `full_name`.

## 2. Phân quyền (Authorization & Route Protection)

- **Middleware (Next.js)**:
  - Kiểm tra Token trong Cookies mỗi khi chuyển trang.
  - Redirect về `/login` nếu chưa đăng nhập.
  - Redirect dựa trên `role_name`:
    - `ADMIN` -> `/admin/dashboard`
    - `SECURITY` -> `/security/live-monitor`
- **Guards (NestJS)**:
  - `@UseGuards(JwtAuthGuard, RolesGuard)`
  - `@Roles('ADMIN')`: Chỉ cho phép Admin truy cập API.

## 3. Real-time Communication (WebSockets)

- **Backend**: Sử dụng Socket.io Gateway để phát (broadcast) tín hiệu.
- **Frontend**: `lib/socket-client.ts` khởi tạo kết nối duy nhất (singleton).

### Các sự kiện (Events):
- `live-feed`: Đẩy thông tin lượt quẹt thẻ mới nhất lên Dashboard.
- `critical-alert`: Đẩy cảnh báo an ninh cấp bách (cần Popup đỏ).

## 4. Cấu trúc Layout theo vai trò

Phần frontend được tổ chức theo **Route Groups** và sử dụng hệ thống **Unified UI Components**:
- `UnifiedSidebar.tsx`: Tự động thay đổi danh mục menu dựa trên quyền truy cập (Role) của User đang đăng nhập.
- `UnifiedHeader.tsx`: Tích hợp Workspace Switcher, thông báo và điều khiển Drawer.
- `shared/components`: Bộ UI Atomic chuẩn hóa (Table, Form, Modal, StatCard) đảm bảo tính nhất quán cao nhất.

## 5. API Client
Frontend sử dụng một `api-client.ts` (Axios wrapper) để tự động đính kèm Token từ Cookies vào Headers `Authorization: Bearer <token>` cho mọi request.
