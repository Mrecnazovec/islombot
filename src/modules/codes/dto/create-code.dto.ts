import { IsBoolean, IsOptional, IsString, IsUUID } from 'class-validator';

export class CreateCodeDto {
  @IsUUID()
  userId: string;

  @IsString()
  value: string;

  @IsBoolean()
  isValid: boolean;

  @IsOptional()
  @IsString()
  rejectedReason?: string | null;
}
