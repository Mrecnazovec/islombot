import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './modules/common/config/configuration';
import { CommonModule } from './modules/common/common.module';
import { CodesModule } from './modules/codes/codes.module';
import { DrawsModule } from './modules/draws/draws.module';
import { TelegramModule } from './modules/telegram/telegram.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.get<string>('database.url'),
        autoLoadEntities: true,
        synchronize: false,
        migrationsRun: false,
        ssl: configService.get<boolean>('database.ssl') || false,
      }),
    }),
    ScheduleModule.forRoot(),
    CommonModule,
    UsersModule,
    CodesModule,
    DrawsModule,
    TelegramModule,
  ],
})
export class AppModule {}
