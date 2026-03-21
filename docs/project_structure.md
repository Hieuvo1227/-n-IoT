## Cấu trúc tổng thể dự án SAMS

Dự án được chia thành 4 phần chính, tương ứng với các tầng trong kiến trúc hệ thống:
- **backend/**: NestJS (Logic & Data layers)
- **frontend/**: Next.js (Presentation layer)
- **firmware/**: ESP32 (IoT / Edge tier)
- **shared/**: DTO, contracts, types dùng chung

File này mô tả skeleton (khung thư mục + file) dự kiến cho từng phần, để sau này triển khai code tuân theo cùng một kiến trúc.

---

## 1. Backend (NestJS) – Logic & Data

Thư mục: `backend/`

Skeleton đề xuất:

- `backend/`
  - `package.json` (sau này: khai báo NestJS, TypeORM, Mongoose, MQTT, Socket.io,…)
  - `tsconfig.json`
  - `nest-cli.json`
  - `src/`
    - `main.ts` – bootstrap NestJS, enable validation, CORS, WebSocket.
    - `scripts/` – công cụ hỗ trợ (kiểm tra latency, db-seed, etc.).
    - `app.module.ts` – module root, import các module domain.
    - `config/`
      - `configuration.ts` – load biến môi trường (DB, MQTT, WS).
      - `database.config.ts` – cấu hình TypeORM (PostgreSQL).
      - `mongo.config.ts` – cấu hình Mongoose (MongoDB).
      - `mqtt.config.ts` – cấu hình MQTT client.
    - `common/`
      - `decorators/`
        - `roles.decorator.ts` - Decorator `@Roles('ADMIN')`.
      - `filters/` – HttpExceptionFilter,…
      - `guards/`
        - `jwt-auth.guard.ts` - Guard xác thực token JWT.
        - `roles.guard.ts` - Guard phân quyền theo Role.
      - `interceptors/` – logging, transform response.
      - `pipes/` – validation pipe custom (nếu cần).
    - `domain/`
      - `entities/`
        - `role.entity.ts`
        - `zone.entity.ts`
        - `user.entity.ts`
        - `access-rule.entity.ts`
        - `device.entity.ts`
        - `credential.entity.ts`
      - `services/`
        - `risk-engine.service.ts` – tính toán risk_score, risk_level.
      - `repositories/` (interface)
        - `user.repository.ts` – định nghĩa `IUserRepository`.
        - `device.repository.ts`
        - `access-log.repository.ts`
        - `security-alert.repository.ts`
    - `infrastructure/`
      - `persistence/`
        - `postgres/`
          - `entities/` – entity TypeORM ánh xạ DB (có thể trùng hoặc tách với domain).
          - `repositories/`
            - `user.typeorm.repository.ts` – implements `IUserRepository`.
            - `device.typeorm.repository.ts`
        - `mongo/`
          - `schemas/`
            - `access-log.schema.ts`
            - `security-alert.schema.ts`
          - `repositories/`
            - `access-log.mongo.repository.ts`
            - `security-alert.mongo.repository.ts`
      - `mqtt/`
        - `mqtt.module.ts` – cung cấp MQTT client bằng DI.
        - `mqtt.service.ts` – publish / subscribe MQTT topics.
      - `websocket/`
        - `ws.module.ts`
        - `ws.gateway.ts` – Socket.io gateway, emit `live-feed`, `critical-alert`.
    - `application/` (Business logic / use-cases)
      - `access-control/`
        - `access-control.module.ts`
        - `access-control.service.ts` – use-case `verifyAccess(mac, rfidUid)`.
        - `dto/`
          - `access-request.dto.ts` – { mac_address, rfid_uid }.
          - `access-decision.dto.ts` – { command: "OPEN" | "DENY", reason? }.
      - `users/`
        - `users.module.ts`
        - `users.service.ts`
        - `dto/` – `create-user.dto.ts`, `update-user.dto.ts`
      - `devices/`
        - `devices.module.ts`
        - `devices.service.ts`
      - `alerts/`
        - `alerts.module.ts`
        - `alerts.service.ts`
    - `presentation/` (Controllers / API)
      - `http/`
        - `users/`
          - `users.controller.ts`
        - `roles/`
        - `zones/`
        - `devices/`
        - `access-rules/`
        - `monitoring/`
          - `monitoring.controller.ts` – API trả access_logs, thống kê cho dashboard.

---

## 2. Frontend (Next.js) – Presentation

Thư mục: `frontend/`

Skeleton đề xuất:

- `frontend/`
  - `package.json` – Next.js, React, Tailwind, socket.io-client, axios/fetch.
  - `next.config.js`
  - `tailwind.config.js` (nếu dùng Tailwind).
  - `tsconfig.json`
  - `src/`
    - `app/` (Next.js App Router) **hoặc** `pages/` (Pages Router) – tùy chọn sau này.
      - `layout.tsx` – layout chung (sidebar, header).
      - `page.tsx` – dashboard tổng hợp.
      - `monitoring/`
        - `page.tsx` – live access logs, biểu đồ.
      - `alerts/`
        - `page.tsx` – danh sách & chi tiết cảnh báo.
      - `users/`
        - `page.tsx`
      - `devices/`
        - `page.tsx`
      - `settings/`
        - `page.tsx`
    - `components/`
      - `layout/`
        - `MainPortalLayout.tsx`
      - `shared/`
        - `UnifiedSidebar.tsx`
        - `UnifiedHeader.tsx`
        - `Table.tsx`
        - `Modal.tsx`
      - `charts/`
        - `AccessVolumeChart.tsx`
        - `RiskLevelDonut.tsx`
      - `tables/`
        - `AccessLogsTable.tsx`
        - `UsersTable.tsx`
        - `DevicesTable.tsx`
      - `alerts/`
        - `AlertList.tsx`
        - `CriticalAlertBadge.tsx`
      - `cards/`
        - `StatCard.tsx`
        - `ZoneSummaryCard.tsx`
    - `modules/` (feature-based logic)
      - `monitoring/`
        - `hooks/`
          - `useLiveFeed.ts` – lắng nghe WS `live-feed`.
          - `useAccessLogs.ts` – gọi REST API lấy logs lịch sử.
        - `services/`
          - `monitoring.api.ts` – functions gọi `/monitoring/*`.
      - `alerts/`
        - `hooks/`
          - `useCriticalAlerts.ts` – lắng nghe WS `critical-alert`.
        - `services/`
          - `alerts.api.ts`
      - `users/`
      - `devices/`
    - `lib/`
      - `api-client.ts` – axios/fetch wrapper với baseURL, interceptors.
      - `socket-client.ts` – singleton Socket.io client.
      - `date-utils.ts` – format thời gian.
    - `styles/`
      - `globals.css`
      - (các file style khác nếu cần).

---

## 3. Firmware (ESP32) – IoT / Edge

Thư mục: `firmware/`

Skeleton đề xuất:

- `firmware/`
  - `platformio.ini` **hoặc** `CMakeLists.txt` (tuỳ toolchain).
  - `src/`
    - `main.cpp` – hàm `setup()` và `loop()`, khởi động WiFi, MQTT, RFID.
    - `config.h` – SSID, password WiFi, MQTT broker, topic, device MAC (hoặc ID).
    - `wifi_manager.cpp` / `wifi_manager.h`
      - Kết nối WiFi, reconnect khi mất kết nối.
    - `rfid_reader.cpp` / `rfid_reader.h`
      - Đọc UID từ MFRC522, debounce/throttle quẹt thẻ.
    - `mqtt_client.cpp` / `mqtt_client.h`
      - Kết nối tới MQTT broker.
      - Publish `{ mac_address, rfid_uid }` lên topic `sams/door/request`.
      - Subscribe topic `sams/door/response/<mac_address>`.
    - `door_controller.cpp` / `door_controller.h`
      - Điều khiển relay / GPIO đóng mở cửa theo lệnh từ MQTT (`OPEN` / `DENY`).

---

## 4. Shared – DTO, Contracts, Types

Thư mục: `shared/`

Skeleton đề xuất:

- `shared/`
  - `package.json` (nếu publish như 1 package TS dùng chung).
  - `tsconfig.json`
  - `dto/`
    - `access-request.dto.ts`
      - Interface: `{ mac_address: string; rfid_uid: string; }`
    - `access-response.dto.ts`
      - Interface: `{ command: 'OPEN' | 'DENY'; reason?: string; }`
    - `access-log.dto.ts`
      - Phản ánh document access_logs (Mongo).
    - `security-alert.dto.ts`
      - Phản ánh document security_alerts (Mongo).
    - `user.dto.ts`
      - DTO cơ bản cho user (id, full_name, email, role, status,…).
  - `events/`
    - `mqtt-topics.ts`
      - Hằng số: `SAMS_DOOR_REQUEST = 'sams/door/request'`,…
    - `websocket-events.ts`
      - Hằng số: `LIVE_FEED = 'live-feed'`, `CRITICAL_ALERT = 'critical-alert'`.
  - `types/`
    - `index.ts`
      - Re-export các interface/type chung để backend và frontend import thống nhất.

---

## 5. Hướng triển khai tiếp theo

1. Xác nhận skeleton này phù hợp với yêu cầu đồ án (có thể đơn giản hoá nếu cần).
2. Khởi tạo dự án NestJS trong `backend/` và Next.js trong `frontend/` dựa trên skeleton trên.
3. Từng bước tạo các file theo đúng đường dẫn đã mô tả, bắt đầu từ:
   - Backend: `src/main.ts`, `src/app.module.ts`, module `access-control`.
   - Frontend: `src/app/layout.tsx`, `src/app/page.tsx`, `lib/socket-client.ts`.
4. Sau khi có code nền, kết nối với PostgreSQL + MongoDB đang chạy bằng Docker để hoàn thiện end-to-end flow.
