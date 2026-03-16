GIAI ĐOẠN 3: LỘ TRÌNH GIAO VIỆC CHO AGENT (PROMPT EXECUTION)
Nguyên tắc vàng: Không bắt Agent code toàn bộ hệ thống trong 1 prompt. Hãy đi theo trình tự dưới đây, hoàn thiện chạy thử từng bước rồi mới đi tiếp.

Bước 1: Khởi tạo Hạ tầng (Infrastructure & Database)
Prompt giao việc: "Hãy tạo file docker-compose.yml để thiết lập một container PostgreSQL 15 và một container MongoDB 6. Sau đó, tạo một script SQL để tự động khởi tạo các bảng (roles, users, credentials, zones, devices, access_rules) như trong tài liệu @system_architecture.md khi container chạy."

Hành động của bạn: Để Agent tự chạy lệnh docker-compose up -d. Kiểm tra xem Database đã lên chưa.

Bước 2: Xây dựng Backend Core (NestJS)
Prompt giao việc: "Khởi tạo một project NestJS mới trong thư mục /backend. Cài đặt TypeORM (kết nối Postgres) và Mongoose (kết nối MongoDB). Tạo các Module, Controller và Service cho User và Device dựa trên thiết kế DB."

Prompt tiếp theo (Risk Engine): "Viết logic cho AccessControlService. Khi nhận được mac_address và rfid_uid, hãy đối chiếu với PostgreSQL. Nếu hợp lệ, viết một hàm tính điểm rủi ro cơ bản (ví dụ: quét ngoài giờ hành chính cộng 50 điểm). Lưu kết quả log vào MongoDB."

Hành động của bạn: Yêu cầu Agent sinh ra các file Unit Test hoặc chạy Postman để test thử API xem đã luân chuyển dữ liệu đúng chưa.

Bước 3: Tích hợp Giao thức Thời gian thực (MQTT & WebSockets)
Prompt giao việc: "Cài đặt thư viện MQTT vào NestJS. Tạo một controller lắng nghe topic sams/door/request. Khi nhận được UID thẻ, gọi hàm AccessControlService ở trên. Sau đó, trả kết quả về topic sams/door/response/<mac_address>. Đồng thời, cài đặt Socket.io Gateway để phát sự kiện live-feed lên Frontend."

Hành động của bạn: Yêu cầu Agent viết một file script Node.js giả lập (mock) ESP32 gửi MQTT lên để test thử luồng chạy thay vì dùng phần cứng thật ở bước này.

Bước 4: Xây dựng Frontend Dashboard (Next.js/React)
Prompt giao việc: "Khởi tạo project Next.js trong thư mục /frontend dùng Tailwind CSS. Tạo một trang Live Dashboard. Kết nối Socket.io client tới Backend. Lắng nghe sự kiện live-feed và hiển thị danh sách quẹt thẻ realtime. Lắng nghe sự kiện critical-alert và hiển thị một Popup màu đỏ giữa màn hình."

Hành động của bạn: Mở trình duyệt xem giao diện, yêu cầu Agent chỉnh sửa CSS (màu sắc, khoảng cách) cho đến khi vừa ý.

Bước 5: Viết Firmware cho Thiết bị Biên (ESP32 - C++)
(Lưu ý: Agent có thể viết code, nhưng bạn phải cắm cáp USB để nạp code vào mạch thực tế).

Prompt giao việc: "Sử dụng PlatformIO. Viết code C++ cho vi điều khiển ESP32. Kết nối WiFi, kết nối MQTT broker. Sử dụng thư viện MFRC522 để đọc thẻ RFID. Khi có thẻ, gửi JSON payload chứa MAC Address và UID lên topic sams/door/request. Lắng nghe topic response để bật/tắt chân GPIO điều khiển Relay mở cửa và còi Buzzer."

GIAI ĐOẠN 4: QUY TRÌNH FIX LỖI VỚI AI (DEBUGGING LOOP)
Khi Agent chạy code chắc chắn sẽ sinh ra lỗi (bug). Quy trình fix lỗi chuẩn như sau:

Khi Terminal báo chữ màu đỏ (Lỗi biên dịch, lỗi kết nối DB, lỗi syntax).

Bôi đen toàn bộ đoạn log lỗi đó, đưa vào khung chat của Agent.

Sử dụng câu lệnh: "Khi tôi chạy hàm X hoặc chạy lệnh Y, tôi nhận được lỗi sau: [Paste Log]. Hãy phân tích nguyên nhân, kiểm tra lại bối cảnh trong @system_architecture.md và sửa lại đoạn code bị sai."

Agent sẽ tự động đọc lỗi, tìm ra file bị sai và đề xuất nút "Apply to File" để sửa.