// backend/src/zones/dto/zone.dto.ts
import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateZoneDto {
  @ApiProperty({ example: 'Phòng máy chủ' })
  @IsString()
  @IsNotEmpty()
  zone_name: string;

  @ApiPropertyOptional({ example: 'HIGH' })
  @IsString()
  @IsOptional()
  risk_level?: string;
}

export class UpdateZoneDto extends PartialType(CreateZoneDto) {}
