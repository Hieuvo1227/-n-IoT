import { IsString, IsOptional, MaxLength } from 'class-validator';

export class CreateAccessProfileDto {
  @IsString()
  @MaxLength(100)
  name: string;

  @IsString()
  @IsOptional()
  description?: string;
}

export class UpdateAccessProfileDto {
  @IsString()
  @MaxLength(100)
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;
}
