// backend/src/access-rules/dto/access-rule.dto.ts
import { IsString, IsArray, IsNotEmpty, IsNumber, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PartialType } from '@nestjs/swagger';

export class CreateAccessRuleDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  zone_id: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  @IsNotEmpty()
  role_id: number;

  @ApiProperty({ example: ['MON', 'TUE', 'WED', 'THU', 'FRI'] })
  @IsArray()
  @IsString({ each: true })
  @IsNotEmpty()
  allowed_days: string[];

  @ApiProperty({ example: '08:00' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  @IsNotEmpty()
  start_time: string;

  @ApiProperty({ example: '18:00' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/)
  @IsNotEmpty()
  end_time: string;
}

export class UpdateAccessRuleDto extends PartialType(CreateAccessRuleDto) {}
