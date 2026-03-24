# Hướng Dẫn Vận Hành Hệ Thống SAMS (Docker)

Tài liệu này hướng dẫn cách chạy, tắt và quản lý hệ thống SAMS sử dụng Docker Compose.

---

## 🚀 1. Khởi chạy hệ thống (Deploy)

Để khởi chạy toàn bộ 5 dịch vụ (Frontend, Backend, Postgres, MongoDB, MQTT) trong chế độ chạy ngầm:

```powershell
docker compose up -d
```

**Lưu ý:**
* Nếu bạn có thay đổi mã nguồn (Frontend/Backend) và muốn áp dụng thay đổi:
  `docker compose up -d --build`
* Nếu Docker Build trên Windows bị lỗi gRPC:
  `$env:DOCKER_BUILDKIT=0; docker compose up -d`

---

## 停止 2. Tắt hệ thống (Stop)

Có 2 cách để dừng hệ thống:

* **Cách 1: Tạm dừng và giữ lại cấu trúc (Container & Network):**
  ```powershell
  docker compose stop
  ```
* **Cách 2: Gỡ bỏ hoàn toàn Container & Network (Khuyên dùng khi muốn dọn dẹp):**
  ```powershell
  docker compose down
  ```

---

## 🛠️ 3. Các lệnh quản lý quan trọng

### 🔍 Xem Log (Để debug khi có lỗi)
Để xem nhật ký hoạt động của Backend/Frontend theo thời gian thực:
```powershell
docker compose logs -f backend
# Hoặc xem tất cả:
docker compose logs -f
```

### 🧹 Dọn dẹp bộ nhớ (Maintenance)
* **Xóa các layer/image rác (<none>):**
  `docker image prune -f`
* **Xóa các Volume không còn sử dụng (Cẩn thận: sẽ mất dữ liệu Database nếu không cẩn thận):**
  `docker volume prune -f`

---

## 📦 4. Cấu trúc Volume (Dữ liệu)
Dữ liệu của bạn được lưu trữ an toàn trong các named volumes:
* `sams_postgres_data`: Dữ liệu người dùng & thiết bị (SQL).
* `sams_mongo_data`: Log lịch sử truy cập (NoSQL).
* `sams_mongo_config`: Cấu hình MongoDB.
* `sams_emqx_data`: Dữ liệu MQTT Broker.
* `sams_emqx_log`: Nhật ký MQTT.
* `sams_backend_uploads`: Các file ảnh đại diện, tài liệu.

---

## 🛡️ 5. Lưu ý bảo mật
* Tuyệt đối **không chia sẻ file `.env`** công khai.
* Để đổi mật khẩu cơ sở dữ liệu hoặc JWT: Cập nhật trong `.env` và file `docker-compose.yml`, sau đó chạy `docker compose up -d --build`.

Các địa chỉ truy cập:
Frontend: http://localhost:3000
Backend API: http://localhost:3001/api
MQTT Dashboard: http://localhost:18083