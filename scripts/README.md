# Quản lý Scripts (SAMS Utility Scripts)

Thư mục này chứa các Bash/Node script phục vụ cho việc vận hành tự động định hướng DevOps (Tự động sao lưu, khôi phục sự cố, và giả lập phần cứng).

## 1. Cơ sở dữ liệu (Disaster Recovery)

Đây là 2 script đặc biệt quan trọng giúp phòng ngừa mất dữ liệu trong dự án. Bạn có thể sử dụng **Git Bash** hoặc tiện ích WSL trên Windows để chạy các `.sh` script này.

### `db-backup.sh` (Sao lưu dữ liệu)
- **Chức năng:** Tự động gọi lệnh xuất file `.sql` (PostgreSQL) và `.archive` (MongoDB) trực tiếp ra khỏi các Docker Container đang chạy. 
- **Cách hoạt động:** Script tự tạo ra một thư mục mang **TimeStamp** theo ngày giờ thực ở ngoài root (VD: `backups/2026-03-24_15-30-00/`), sau đó lưu 2 file backup vào đó. Giải quyết hoàn hảo rủi ro "sập Database server".
- **Cách chạy:**
  ```bash
  cd scripts/
  bash db-backup.sh
  ```

### `db-restore.sh` (Khôi phục dữ liệu)
- **Chức năng:** Bơm ngược dữ liệu từ thư mục `backups/` vào lại các Docker Containers. Dùng khi chuyển dữ liệu sang máy chú khác hoặc cần "Undo" hệ thống về trạng thái ổn định.
- **Cách hoạt động:** Yêu cầu truyền vào đường dẫn tới thư mục backup. Dùng lệnh `cat` để đọc file và đẩy `stream` trực tiếp vào lệnh khôi phục của Docker.
- **Cách chạy:**
  ```bash
  cd scripts/
  bash db-restore.sh ../backups/<tên-thư-mục-backup>
  ```

---

## 2. Tiện ích phát triển (DevOps / Local)

### `start-dev.sh` (Khởi động nhanh hạ tầng)
- **Chức năng:** Tự động kiểm tra xem Docker Desktop đã mở chưa, gọi lệnh `docker-compose up -d` để khởi động ngầm toàn bộ EMQX Broker (MQTT), Postgres, và MongoDB chỉ bằng 1 câu lệnh. Tiết kiệm thời gian mở từng terminal.
- **Cách chạy:**
  ```bash
  cd scripts/
  bash start-dev.sh
  ```

---

## 3. IoT Edge / Hardware 

### Gói giả lập `hardware-mock`
- **Chức năng:** Chứa mã nguồn Node.js mô phỏng bo mạch ESP32.
- **Tại sao cần thiết?** Dành cho Frontend và Backend developer **không có máy hàn, không có thiết bị RFID thật**. Script `mock-esp32.js` sẽ kết nối thẳng vào EMQX Broker, tự động giả vờ "quẹt thẻ" mỗi 5 giây, giúp hệ thống Dashboard hiển thị WebSocket nhảy dữ liệu liên tục như người thật đi qua cửa.
- **Cách chạy:**
  ```bash
  cd scripts/hardware-mock/
  npm install
  node mock-esp32.js
  ```
