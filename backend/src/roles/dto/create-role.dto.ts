// DTO tạo mới Role, dùng cho REST API /roles (POST).

export class CreateRoleDto {
  role_name: string;
  description?: string;
}
