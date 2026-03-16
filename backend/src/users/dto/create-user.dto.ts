// DTO tạo mới User, dùng cho REST API /users (POST).
// Bao gồm roleId để ánh xạ tới Role hợp lệ trong hệ thống.

export class CreateUserDto {
  full_name: string;
  email: string;
  password?: string;
  employee_code?: string;
  roleId: number;
}
