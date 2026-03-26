// backend/src/roles/dto/role.dto.ts
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateRoleDto {
  @ApiProperty({ example: 'Kỹ thuật viên' })
  @IsString()
  @IsNotEmpty()
  role_name: string;

  @ApiPropertyOptional({ example: 'Nhân viên kỹ thuật nội bộ' })
  @IsString()
  @IsOptional()
  description?: string;
}

export class UpdateRoleDto extends PartialType(CreateRoleDto) {}
