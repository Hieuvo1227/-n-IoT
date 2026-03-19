import { IsInt, IsBoolean, IsOptional, IsString, Min } from 'class-validator';

export class UpdateSettingDto {
  @IsOptional()
  @IsInt()
  @Min(5)
  qr_token_ttl?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  max_failed_attempts?: number;

  @IsOptional()
  @IsBoolean()
  system_maintenance_mode?: boolean;

  @IsOptional()
  @IsString()
  mqtt_broadcast_topic?: string;
}
