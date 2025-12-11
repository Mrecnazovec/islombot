import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TelegramTextService } from './services/telegram-text.service';

@Module({
  imports: [ConfigModule],
  providers: [TelegramTextService],
  exports: [TelegramTextService],
})
export class CommonModule {}
