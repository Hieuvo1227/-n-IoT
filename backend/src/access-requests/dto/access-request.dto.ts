import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateAccessRequestDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsNotEmpty()
  zone_id: number;

  @ApiProperty({ example: 'Cần vào phòng máy chủ để bảo trì hệ thống định kỳ.' })
  @IsString()
  @IsNotEmpty()
  reason: string;
  @ApiProperty({ example: 'Nguyễn Văn A', required: false })
  @IsString()
  @IsOptional()
  guest_name?: string;

  @ApiProperty({ example: 'guest@example.com', required: false })
  @IsString()
  @IsOptional()
  guest_email?: string;

  @ApiProperty({ example: '0901234567', required: false })
  @IsString()
  @IsOptional()
  guest_phone?: string;
}

export class UpdateAccessRequestDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED'] })
  @IsNotEmpty()
  status: 'APPROVED' | 'REJECTED';

  @ApiProperty({ example: 'Đã phê duyệt. Vui lòng tuân thủ quy định phòng máy.' })
  @IsString()
  @IsOptional()
  admin_comment?: string;
}
