import { IsString, IsEmail, IsDateString, IsArray } from 'class-validator';

export class InviteGuestDto {
  @IsString()
  guest_name: string;

  @IsEmail()
  guest_email: string;

  @IsDateString()
  valid_from: string;

  @IsDateString()
  valid_to: string;

  @IsArray()
  @IsString({ each: true })
  zone_ids: string[];
}
