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

---

## 💾 6. Cấu hình Sao lưu tự động (Disaster Recovery)
Hệ thống SAMS cung cấp sẵn kịch bản (`scripts/db-backup.sh`) tự động nén (dump) dữ liệu từ PostgreSQL và MongoDB, đồng thời xóa các file backup cũ hơn 7 ngày để tránh tràn ổ đĩa. 

Để tự động chạy chương trình vào lúc **3:00 sáng mỗi ngày**, hãy thiết lập Cronjob trên máy chủ (Linux/Ubuntu):

1. Cấp quyền thực thi cho script:
   ```bash
   chmod +x ./scripts/db-backup.sh
   ```
2. Mở trình soạn thảo Cronjob:
   ```bash
   crontab -e
   ```
3. Thêm dòng sau vào cuối tệp (Hãy thay đổi `/đường/dẫn/tuyệt/đối` thành thư mục chứa thư mục SAMS của bạn):
   ```text
   0 3 * * * /đường/dẫn/tuyệt/đối/scripts/db-backup.sh >> /var/log/sams_backup.log 2>&1
   ```

   Dưới đây là danh sách các tài khoản gốc (default/seeded accounts) được cấu hình sẵn trong hệ thống SAMS để phục vụ việc kiểm thử và quản trị ban đầu:

1. Tài khoản Quản trị hệ thống (Root Admin)
Tài khoản này được khởi tạo dựa trên biến môi trường trong file 

.env
:

Vai trò	Email	Mật khẩu	Ghi chú
SUPER_ADMIN	admin@sams.local	Admin@2026!	Có toàn quyền hệ thống
2. Các tài khoản Seed mặc định (Dữ liệu mẫu)
Các tài khoản này được tạo tự động bởi 

SeedService
 khi hệ thống khởi chạy lần đầu:

Vai trò	Email	Mật khẩu	Mã nhân viên
SUPER_ADMIN	admin@example.com	admin123	SYS001
HR Manager	hr@example.com	hr123	HR001
Security Guard	guard@example.com	guard123	SEC001
Regular User	user@example.com	user123	EMP001
3. Tài khoản Mock (Dữ liệu giả lập)
Hệ thống còn tự động tạo thêm 5 tài khoản nhân viên ngẫu nhiên phục vụ hiển thị báo cáo:

Email: mockuser1@example.com đến mockuser5@example.com
Mật khẩu: password123
WARNING

