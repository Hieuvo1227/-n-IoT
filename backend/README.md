Backend (NestJS) - Logic & Data layers cho SAMS.

Thư mục đề xuất:
- src/
  - config/: cấu hình DB, MQTT, WebSocket, env
  - modules/: các module domain (users, devices, access-control,...)
  - common/: DTO chung, guards, interceptors
  - infrastructure/: repositories, ORM, MQTT, WebSocket gateway
  - application/: use-case / services nghiệp vụ
