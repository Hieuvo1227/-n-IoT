// backend/src/users/dto/user.dto.ts
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsString, IsEmail, IsNotEmpty, IsOptional, IsNumber, MinLength, IsArray } from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ example: 'Nguyễn Văn A' })
  @IsString()
  @IsNotEmpty()
  full_name: string;

  @ApiProperty({ example: 'vana@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({ example: 'password123' })
  @IsString()
  @IsOptional()
  @MinLength(6)
  password?: string;

  @ApiPropertyOptional({ example: 'EMP001' })
  @IsString()
  @IsOptional()
  employee_code?: string;

  @ApiProperty({ example: [1, 2] })
  @IsArray()
  @IsNumber({}, { each: true })
  @IsNotEmpty()
  roleIds: number[];

  @ApiPropertyOptional({ example: '0901234567' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ example: '123 Đường ABC, Hà Nội' })
  @IsString()
  @IsOptional()
  address?: string;

  @ApiPropertyOptional()
  @IsEmail()
  @IsOptional()
  secondary_email?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  administrative_bio?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  emergency_contact_name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  emergency_contact_phone?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  id_card_number?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  id_card_date?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  id_card_location?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  tax_id?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  tax_id_date?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  gender?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  hometown?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  nationality?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  ethnicity?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  religion?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  birthday?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  birth_place?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  marital_status?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  education_level?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  degree?: string;

  @ApiPropertyOptional({ example: 'ACTIVE' })
  @IsString()
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ example: 'Human Resources' })
  @IsString()
  @IsOptional()
  department?: string;

  @ApiPropertyOptional({ example: 'uuid-of-department' })
  @IsString()
  @IsOptional()
  deptId?: string;

  @ApiPropertyOptional({ example: 'uuid-of-profile' })
  @IsString()
  @IsOptional()
  access_profile_id?: string;

  @ApiPropertyOptional({ example: '88A244C1' })
  @IsString()
  @IsOptional()
  rfid_uid?: string;
}

export class UpdateUserDto extends PartialType(CreateUserDto) {}
