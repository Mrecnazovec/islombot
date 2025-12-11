import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CodesModule } from '../codes/codes.module';
import { UsersModule } from '../users/users.module';
import { TelegramModule } from '../telegram/telegram.module';
import { DrawsAdminController } from './admin/draws.admin.controller';
import { DrawsService } from './draws.service';
import { DrawEntry } from './entities/draw-entry.entity';
import { Draw } from './entities/draw.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Draw, DrawEntry]),
    CodesModule,
    UsersModule,
    forwardRef(() => TelegramModule),
  ],
  providers: [DrawsService],
  controllers: [DrawsAdminController],
  exports: [DrawsService],
})
export class DrawsModule {}
