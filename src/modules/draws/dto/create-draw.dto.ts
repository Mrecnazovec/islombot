import { IsDateString, IsInt, IsString, Min } from 'class-validator';

export class CreateDrawDto {
  @IsString()
  name: string;

  @IsDateString()
  scheduledAt: string;

  @IsInt()
  @Min(1)
  winnersCount: number;
}
