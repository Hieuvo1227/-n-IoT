# APPENDIX C: Docker Compose Configuration

## Tài liệu hỗ trợ cấu hình Server — Hệ thống SAMS

---

## C.1. Tổng quan kiến trúc triển khai

Hệ thống SAMS được đóng gói và triển khai bằng **Docker Compose**, cho phép khởi chạy toàn bộ hạ tầng bằng một lệnh duy nhất. Kiến trúc bao gồm **5 container** kết nối qua mạng nội bộ `sams-network`.

```
┌──────────────────────────────────────────────────────┐
│                  Docker Compose                       │
│                 sams-smart-access                     │
│                                                       │
│  ┌─────────────┐  ┌──────────┐  ┌─────────────────┐ │
│  │  PostgreSQL  │  │ MongoDB  │  │   EMQX (MQTT)   │ │
│  │   :5432      │  │  :27017  │  │ :1883  :18083   │ │
│  └──────┬───────┘  └────┬─────┘  └───────┬─────────┘ │
│         │               │                │            │
│         └───────┬───────┴────────┬───────┘            │
│                 │                │                     │
│          ┌──────┴───────┐  ┌────┴──────────┐         │
│          │   Backend    │  │   Frontend    │         │
│          │ NestJS:3001  │  │  Next.js:3000 │         │
│          └──────────────┘  └───────────────┘         │
│                                                       │
│              sams-network (bridge)                    │
└──────────────────────────────────────────────────────┘
```

---

## C.2. File `docker-compose.yml` — Giải thích chi tiết

### C.2.1. PostgreSQL — Cơ sở dữ liệu quan hệ chính

```yaml
postgres:
  image: postgres:15
  container_name: sams-postgres
  restart: unless-stopped
  environment:
    POSTGRES_USER: admin
    POSTGRES_PASSWORD: LwZW4QNSvVyVsCVfvdu-7g
    POSTGRES_DB: sams_db
  ports:
    - "5432:5432"
  volumes:
    - sams_postgres_data:/var/lib/postgresql/data
    - ./db-init/init.sql:/docker-entrypoint-initdb.d/init.sql:ro
  networks:
    - sams-network
```

| Thông số | Giá trị | Mô tả |
|----------|---------|-------|
| **Image** | `postgres:15` | PostgreSQL phiên bản 15 LTS |
| **Port** | `5432:5432` | Ánh xạ cổng host → container |
| **Database** | `sams_db` | Cơ sở dữ liệu chính lưu: Users, Devices, Zones, Roles, Access Rules, Alerts, Shifts, Departments |
| **Volume** | `sams_postgres_data` | Lưu trữ dữ liệu vĩnh viễn (persist qua restart) |
| **Init Script** | `./db-init/init.sql` | Script khởi tạo schema ban đầu (chạy 1 lần khi DB trống) |

---

### C.2.2. MongoDB — Cơ sở dữ liệu NoSQL cho Logs

```yaml
mongo:
  image: mongo:6
  container_name: sams-mongo
  restart: unless-stopped
  environment:
    MONGO_INITDB_ROOT_USERNAME: admin
    MONGO_INITDB_ROOT_PASSWORD: bjf1KyAac5CndzLjtxEZ7A
  ports:
    - "27017:27017"
  volumes:
    - sams_mongo_data:/data/db
    - sams_mongo_config:/data/configdb
  networks:
    - sams-network
```

| Thông số | Giá trị | Mô tả |
|----------|---------|-------|
| **Image** | `mongo:6` | MongoDB phiên bản 6.x |
| **Port** | `27017:27017` | Cổng mặc định MongoDB |
| **Database** | `sams_logs` | Lưu trữ: Access Logs (lịch sử quẹt thẻ), Audit Logs (nhật ký hệ thống), Notification Records |
| **Authentication** | `authSource=admin` | Xác thực qua database admin |

**Lý do sử dụng MongoDB song song với PostgreSQL:**
- Access logs có tần suất ghi rất cao (mỗi lần quẹt thẻ = 1 document)
- Schema linh hoạt cho dữ liệu audit trail
- Tối ưu cho truy vấn time-series (heatmap, báo cáo chấm công)

---

### C.2.3. EMQX — MQTT Broker cho IoT

```yaml
emqx:
  image: emqx/emqx:5.3.0
  container_name: sams-mqtt
  restart: unless-stopped
  environment:
    EMQX_DASHBOARD__DEFAULT_USERNAME: admin
    EMQX_DASHBOARD__DEFAULT_PASSWORD: SamsAdm1n@2026
    EMQX_ALLOW_ANONYMOUS: "false"
    EMQX_LISTENERS__TCP__DEFAULT__BIND: "0.0.0.0:1883"
  ports:
    - "1883:1883"
    - "18083:18083"
  volumes:
    - sams_emqx_data:/opt/emqx/data
    - sams_emqx_log:/opt/emqx/log
  networks:
    - sams-network
```

| Thông số | Giá trị | Mô tả |
|----------|---------|-------|
| **Image** | `emqx/emqx:5.3.0` | EMQX — Enterprise MQTT Broker |
| **Port 1883** | MQTT TCP | Giao tiếp giữa ESP32 ↔ Backend |
| **Port 18083** | EMQX Dashboard (Web UI) | Quản trị MQTT, xem clients, topics |
| **Anonymous** | `false` | Không cho phép kết nối MQTT ẩn danh — yêu cầu username/password |

**MQTT Topics Architecture:**
```
sams/
├── door/
│   ├── request/{MAC}      ← ESP32 gửi UID khi quẹt thẻ
│   ├── response/{MAC}     ← Backend trả GRANTED/DENIED
│   ├── heartbeat/{MAC}    ← ESP32 gửi trạng thái mỗi 60s
│   └── command/all        ← Backend gửi lệnh tới tất cả thiết bị
└── system/
    ├── broadcast           ← Lệnh LOCKDOWN/UNLOCK_ALL/NORMAL
    └── vips                ← Cập nhật VIP Offline Cache
```

---

### C.2.4. Backend — NestJS Application Server

```yaml
backend:
  build:
    context: .
    dockerfile: backend/Dockerfile
  container_name: sams-backend
  restart: unless-stopped
  depends_on:
    - postgres
    - mongo
    - emqx
  env_file:
    - ./backend/.env
  environment:
    DATABASE_URL: postgres://admin:LwZW4QNSvVyVsCVfvdu-7g@postgres:5432/sams_db
    MONGODB_URI: mongodb://admin:bjf1KyAac5CndzLjtxEZ7A@mongo:27017/sams_logs?authSource=admin
    MQTT_BROKER_URL: mqtt://emqx:1883
    DB_SYNC: "false"
    MQTT_PASSWORD: wEK9A_RWwSqejpz76qhf-w
    FRONTEND_URL: http://localhost:3000
  ports:
    - "3001:3001"
  volumes:
    - sams_backend_uploads:/app/uploads
  networks:
    - sams-network
```

| Thông số | Giá trị | Mô tả |
|----------|---------|-------|
| **Framework** | NestJS v10 (TypeScript) | Backend API + Microservice MQTT |
| **Port** | `3001` | REST API + WebSocket + Swagger UI |
| **DB_SYNC** | `false` (production) | Tắt auto-sync schema trong production |
| **depends_on** | postgres, mongo, emqx | Đảm bảo các service phụ thuộc khởi động trước |
| **Volume** | `sams_backend_uploads` | Lưu trữ file upload (avatar, CSV import) |

---

### C.2.5. Frontend — Next.js Web Application

```yaml
frontend:
  build:
    context: .
    dockerfile: frontend/Dockerfile
  container_name: sams-frontend
  restart: unless-stopped
  depends_on:
    - backend
  environment:
    NEXT_PUBLIC_API_URL: http://localhost:3001/api
    NEXT_PUBLIC_WS_URL: http://localhost:3001
  ports:
    - "3000:3000"
  networks:
    - sams-network
```

| Thông số | Giá trị | Mô tả |
|----------|---------|-------|
| **Framework** | Next.js 14 (React) | Frontend SPA + SSR |
| **Port** | `3000` | Giao diện người dùng |
| **API_URL** | `http://localhost:3001/api` | Điểm kết nối tới Backend |
| **WS_URL** | `http://localhost:3001` | WebSocket cho real-time data |

---

## C.3. Network & Volumes

### Mạng nội bộ
```yaml
networks:
  sams-network:
    driver: bridge
```
Tất cả container giao tiếp qua mạng bridge nội bộ, cách ly với host network.

### Persistent Volumes
```yaml
volumes:
  sams_postgres_data:    # Dữ liệu PostgreSQL
  sams_mongo_data:       # Dữ liệu MongoDB
  sams_mongo_config:     # Cấu hình MongoDB
  sams_emqx_data:        # Dữ liệu EMQX
  sams_emqx_log:         # Log EMQX
  sams_backend_uploads:  # File upload (avatar, CSV)
```

---

## C.4. Lệnh vận hành

| Lệnh | Mô tả |
|-------|-------|
| `docker compose up -d` | Khởi chạy toàn bộ hệ thống (background) |
| `docker compose down` | Dừng toàn bộ container |
| `docker compose logs -f backend` | Theo dõi log Backend realtime |
| `docker compose restart emqx` | Khởi động lại MQTT Broker |
| `docker compose ps` | Xem trạng thái các container |
| `docker exec -it sams-postgres psql -U admin -d sams_db` | Truy cập PostgreSQL CLI |
| `docker exec -it sams-mongo mongosh -u admin -p <password> --authenticationDatabase admin` | Truy cập MongoDB CLI |

---

## C.5. Biến môi trường Backend (`.env`)

| Biến | Mô tả | Ví dụ |
|------|-------|-------|
| `DATABASE_URL` | Connection string PostgreSQL | `postgres://admin:***@localhost:5432/sams_db` |
| `MONGODB_URI` | Connection string MongoDB | `mongodb://admin:***@localhost:27017/sams_logs?authSource=admin` |
| `MQTT_BROKER_URL` | Địa chỉ MQTT Broker | `mqtt://localhost:1883` |
| `MQTT_USERNAME` | MQTT Client username | `sams_backend` |
| `MQTT_PASSWORD` | MQTT Client password | `***` |
| `JWT_SECRET` | Chuỗi bí mật ký JWT (64 bytes hex) | `e3dd54b0fc48b065...` |
| `JWT_EXPIRES_IN` | Thời hạn access token | `4h` |
| `MAIL_HOST` | SMTP server | `smtp.gmail.com` |
| `MAIL_PORT` | SMTP port | `587` |
| `MAIL_USER` | Email gửi thông báo | `hieuvo1227@gmail.com` |
| `MAIL_PASS` | App Password (Gmail) | `***` |
| `FRONTEND_URL` | URL Frontend (cho email links) | `http://localhost:3000` |
| `SEED_ADMIN_EMAIL` | Tài khoản Admin mặc định | `admin@sams.local` |
| `SEED_ADMIN_PASSWORD` | Mật khẩu Admin mặc định | `Admin@2026!` |
