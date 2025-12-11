import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { TelegrafExceptionFilter } from './modules/common/filters/telegram-exception.filter';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidUnknownValues: false,
    }),
  );
  app.useGlobalFilters(new TelegrafExceptionFilter());

  const configService = app.get(ConfigService);
  const port = configService.get<number>('PORT') || 6000;
  await app.listen(port);
  // Bot is initialized by TelegrafModule; HTTP layer is used for admin endpoints and health checks.
}

bootstrap();
