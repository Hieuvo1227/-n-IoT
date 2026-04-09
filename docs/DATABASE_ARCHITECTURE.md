# KIẾN TRÚC VÀ CƠ SỞ DỮ LIỆU CỦA SAMS

Tài liệu này trình bày chi tiết về thiết kế, cấu trúc, và mã nguồn để xử lý cơ sở dữ liệu của phần mềm kiểm soát vào ra toà nhà (SAMS), đáp ứng trực tiếp các yêu cầu lưu trữ và xử lý của đề tài.

---

## 1. Thiết kế cơ sở dữ liệu tương ứng yêu cầu của đề tài

Đề tài SAMS là một hệ thống IoT phục vụ việc "Quản lý nhân sự và kiểm soát vào ra bằng thẻ RFID". Do đó, hệ thống có 2 đặc thù dữ liệu hoàn toàn trái ngược nhau:
- **Ngữ cảnh 1:** Lưu trữ Hồ sơ nhân sự, Quyền truy cập, Thông tin phòng ban. Đây là dữ liệu mang tính quan hệ ràng buộc chặt chẽ, thay đổi theo thời gian nhưng không liên tục. Cần tính bảo mật nguyên vẹn (ACID compliance).
- **Ngữ cảnh 2:** Lưu trữ lịch sử quét thẻ từ hàng chục hoặc hàng trăm máy đọc RFID. Dữ liệu này phát sinh liên tục từng giây (Time-series data), số lượng khổng lồ và không bị thay đổi sau khi tạo (Write-once).

Để giải quyết bài toán trên, thiết kế cơ sở dữ liệu của SAMS áp dụng kiến trúc **Lai (Hybrid Database Architecture)**:
1. **Dùng PostgreSQL (Relational SQL):** Dùng làm hệ quản trị chính thức, lưu các thực thể cốt lõi (User, Device, Zone, Role, Department).
2. **Dùng MongoDB (NoSQL):** Dùng như một History/Log Storage Server phụ trơ. Tiếp nhận sự kiện quét thẻ hoặc cảnh báo an ninh lưu với tốc độ siêu nhanh (tránh Table Lock cho Postgres), hỗ trợ tự động xóa log rác sau 90 ngày bằng `TTL Index`.

---

## 2. Cấu trúc dữ liệu tương ứng

Hệ thống được cấu trúc dưới dạng các Class ánh xạ bằng các Decorator trong NestJS, đóng vai trò tạo bảng và cấu trúc tự động (Code-First Approach):

### A. Cấu trúc bảng PostgreSQL (VD: Bảng Users)
- **Vị trí file:** `backend/src/domain/entities/user.entity.ts` (và cấu hình qua DTO).
- **Trường (Columns):** Khóa chính UUID (`id`), Email (`email`), Mật khẩu băm (`password`), Tên hiển thị (`full_name`), và trạng thái (`status`).
- **Liên kết khóa ngoại:** 
  - Quan hệ nhiều - nhiều (`@ManyToMany`) với bảng `Role`.
  - Quan hệ một - một (`@OneToOne`) với bảng `Credential` (lưu mã thẻ RFID của nhân sự đó).
  - Quan hệ nhiều - một (`@ManyToOne`) với bảng `Department` (Phòng ban).

### B. Cấu trúc Collection MongoDB (VD: Access Logs)
- **Vị trí file:** `backend/src/domain/schemas/access-log.schema.ts`
- **Các Thuộc tính (Fields):** 
  - `user_id`: Chuỗi UUID trỏ bóng (Logical ID) về User bên hệ Postgres.
  - `device_id`: ID thiết bị quẹt thẻ.
  - `status`: GRANTED (Chấp nhận) hoặc DENIED (Từ chối).
  - `createdAt`: Cột thời gian (cấu hình index tối ưu tìm kiếm thống kê Dashboard).

---

## 3. Cách kết nối cơ sở dữ liệu

Hệ thống kết nối trực tiếp đến PostgreSQL và MongoDB đồng thời khi Backend Node.js vừa khởi động, thông qua các chuỗi bảo mật cấu hình trong file `.env`. Dưới đây là cách mã nguồn thực hiện kết nối.

**Vị trí thực thi:** `backend/src/app.module.ts`

```typescript
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    // 1. KẾT NỐI POSTGRESQL (Dùng thư viện TypeORM)
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        type: 'postgres',
        url: process.env.DATABASE_URL,    // <== Lấy link DB từ File Môi trường
        autoLoadEntities: true,           // <== Tự động quét và tạo Bảng dựa trên Code
        synchronize: process.env.DB_SYNC === 'true', // Tự động đồng bộ cột
        logging: true,
      }),
    }),

    // 2. KẾT NỐI MONGODB (Dùng Thư viện Mongoose)
    MongooseModule.forRootAsync({
      useFactory: () => ({
        uri: process.env.MONGODB_URI,     // <== Lấy link Mongo từ file Môi trường
      }),
    }),
    
    // ... Khai báo các Controller và Service khác
  ]
})
export class AppModule {}
```

---

## 4. Đoạn code thực hiện việc ghi dữ liệu vào CSDL (Ví dụ: Chức năng Tạo Nhân sự Mới)

Đây là chức năng khi người Quản trị (Admin) điền Form thêm mới một nhân viên lên trên hệ thống. 
Cấu trúc lệnh sẽ sử dụng **Database Transaction** (Giao dịch an toàn), tiến hành Lưu User vào Hệ PostgreSQL, băm mật khẩu, và lưu thẻ RFID. Nếu có lỗi ở điểm nào, toàn bộ dữ liệu sẽ tự Rollback (hoàn tác).

**Vị trí file xử lý:** `backend/src/users/users.service.ts`

```typescript
  async create(createUserDto: CreateUserDto): Promise<User> {
    // Gọi phương thức giao dịch ảo (Transaction) của TypeORM
    return this.usersRepository.manager.transaction(async (transactionalEntityManager) => {
      
      // Bước 1: Kiểm tra email trùng lặp dựa trên Postgres
      const existingUser = await transactionalEntityManager.findOne(User, {
        where: { email: createUserDto.email },
      });
      if (existingUser) {
        throw new ConflictException(`Email ${createUserDto.email} đã được sử dụng.`);
      }

      // Bước 2: Truy xuất lấy thông tin Phòng ban
      let dept = null;
      if (createUserDto.deptId) {
        dept = await transactionalEntityManager.findOne(Department, { 
           where: { id: createUserDto.deptId } 
        });
      }

      // Bước 3: Chuẩn bị đối tượng User dạng Class Entity để chèn vào Postgres
      const user = transactionalEntityManager.create(User, {
        full_name: createUserDto.full_name,
        email: createUserDto.email,
        phone: createUserDto.phone ?? null,
        department: dept ? dept.name : null,
        roles: roles, 
        dept: dept,
      });

      // Bước 4: Chuyển mật khẩu người dùng thành mã băm an toàn (BCRYPT)
      const plainPassword = createUserDto.password || this.generateRandomPassword();
      user.password = await bcrypt.hash(plainPassword, 10);

      // Bước 5: Bắt đầu tiến trình GHI DỮ LIỆU vật lý xuống Database
      const savedUser = await transactionalEntityManager.save(user);

      // Tính năng Đính kèm: Nếu Quản trị viên cấp ngay mã thẻ RFID trong lúc tạo
      if (createUserDto.assign_rfid) {
          const credential = transactionalEntityManager.create(Credential, {
            credential_type: 'RFID',
            credential_value: createUserDto.assign_rfid,
            status: 'ACTIVE',
            user: savedUser, // <= Móc khóa ngoại User ID
          });
          // Lưu thẻ vào Bảng Credential
          await transactionalEntityManager.save(credential);
      }

      // Trả lại dữ liệu nhân sự đã lưu thành công để Backend gửi lên Frontend
      return savedUser;
    });
  }
```

*Trong chức năng chặn ghi thẻ trên, `transactionalEntityManager.save(user)` chính là lệnh trigger câu truy vấn SQL `INSERT INTO users (id, email...) VALUES (...)` được thực thi ngầm bởi TypeORM.*
