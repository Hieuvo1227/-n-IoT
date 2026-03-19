// DTO tạo mới User, dùng cho REST API /users (POST).
// Bao gồm roleId để ánh xạ tới Role hợp lệ trong hệ thống.

export class CreateUserDto {
  full_name: string;
  email: string;
  password?: string;
  employee_code?: string;
  roleId: number;
  phone?: string;
  address?: string;
  secondary_email?: string;
  administrative_bio?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  id_card_number?: string;
  id_card_date?: string;
  id_card_location?: string;
  tax_id?: string;
  tax_id_date?: string;
  gender?: string;
  hometown?: string;
  nationality?: string;
  ethnicity?: string;
  religion?: string;
  birthday?: string;
  birth_place?: string;
  marital_status?: string;
  education_level?: string;
  degree?: string;
}
