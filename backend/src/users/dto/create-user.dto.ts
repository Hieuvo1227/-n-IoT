import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ example: 'Nguyễn Văn A' })
  full_name: string;

  @ApiProperty({ example: 'vana@example.com' })
  email: string;

  @ApiPropertyOptional({ example: 'password123' })
  password?: string;

  @ApiPropertyOptional({ example: 'EMP001' })
  employee_code?: string;

  @ApiProperty({ example: 1 })
  roleId: number;

  @ApiPropertyOptional({ example: '0901234567' })
  phone?: string;

  @ApiPropertyOptional({ example: '123 Đường ABC, Hà Nội' })
  address?: string;

  @ApiPropertyOptional()
  secondary_email?: string;

  @ApiPropertyOptional()
  administrative_bio?: string;

  @ApiPropertyOptional()
  emergency_contact_name?: string;

  @ApiPropertyOptional()
  emergency_contact_phone?: string;

  @ApiPropertyOptional()
  id_card_number?: string;

  @ApiPropertyOptional()
  id_card_date?: string;

  @ApiPropertyOptional()
  id_card_location?: string;

  @ApiPropertyOptional()
  tax_id?: string;

  @ApiPropertyOptional()
  tax_id_date?: string;

  @ApiPropertyOptional()
  gender?: string;

  @ApiPropertyOptional()
  hometown?: string;

  @ApiPropertyOptional()
  nationality?: string;

  @ApiPropertyOptional()
  ethnicity?: string;

  @ApiPropertyOptional()
  religion?: string;

  @ApiPropertyOptional()
  birthday?: string;

  @ApiPropertyOptional()
  birth_place?: string;

  @ApiPropertyOptional()
  marital_status?: string;

  @ApiPropertyOptional()
  education_level?: string;

  @ApiPropertyOptional()
  degree?: string;

  @ApiPropertyOptional({ example: 'Human Resources' })
  department?: string;

  @ApiPropertyOptional({ example: 'uuid-of-department' })
  deptId?: string;

  @ApiPropertyOptional({ example: 'uuid-of-profile' })
  access_profile_id?: string;

  @ApiPropertyOptional({ example: '88A244C1' })
  rfid_uid?: string;
}
