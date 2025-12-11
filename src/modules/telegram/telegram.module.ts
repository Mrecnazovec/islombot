import { Module, forwardRef } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TelegrafModule } from 'nestjs-telegraf';
import { session } from 'telegraf';
import { CodesModule } from '../codes/codes.module';
import { CommonModule } from '../common/common.module';
import { DrawsModule } from '../draws/draws.module';
import { UsersModule } from '../users/users.module';
import { LanguageService } from './services/language.service';
import { TelegramUpdate } from './telegram.update';

@Module({
  imports: [
    ConfigModule,
    TelegrafModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        token: configService.get<string>('telegram.token') || '',
        middlewares: [session()],
      }),
    }),
    CodesModule,
    UsersModule,
    CommonModule,
    forwardRef(() => DrawsModule),
  ],
  providers: [TelegramUpdate, LanguageService],
  exports: [TelegrafModule],
})
export class TelegramModule {}
