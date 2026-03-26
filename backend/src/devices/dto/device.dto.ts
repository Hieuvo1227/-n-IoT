// backend/src/devices/dto/device.dto.ts
import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateDeviceDto {
  @ApiProperty({ example: 'A1:B2:C3:D4:E5:F6' })
  @IsString()
  @IsNotEmpty()
  mac_address: string;

  @ApiProperty({ example: 'Cổng chính Tầng 1' })
  @IsString()
  @IsNotEmpty()
  device_name: string;

  @ApiPropertyOptional({ example: 1 })
  @IsNumber()
  @IsOptional()
  zoneId?: number;
}

export class UpdateDeviceDto extends PartialType(CreateDeviceDto) {}
