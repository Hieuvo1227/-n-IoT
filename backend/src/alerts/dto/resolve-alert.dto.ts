import { IsEnum, IsOptional, IsString } from 'class-validator';

export enum AlertResolutionStatus {
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  RESOLVED = 'RESOLVED',
  FALSE_ALARM = 'FALSE_ALARM',
  ESCALATED = 'ESCALATED',
}

export class ResolveAlertDto {
  @IsEnum(AlertResolutionStatus)
  status: AlertResolutionStatus;

  @IsString()
  @IsOptional()
  resolution_note?: string;
}
