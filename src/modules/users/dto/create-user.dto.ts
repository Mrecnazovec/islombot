import { IsOptional, IsPhoneNumber, IsString } from 'class-validator';

export class CreateUserDto {
  @IsString()
  telegramId: string;

  @IsOptional()
  @IsString()
  username?: string | null;

  @IsString()
  firstName: string;

  @IsOptional()
  @IsString()
  lastName?: string | null;

  @IsString()
  phone: string;

  @IsOptional()
  @IsString()
  city?: string | null;
}
