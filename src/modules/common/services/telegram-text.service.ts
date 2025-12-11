import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class TelegramTextService {
  constructor(private readonly configService: ConfigService) {}

  getRules(): string {
    return this.configService.get<string>('rules.text') ?? '';
  }

  getContacts(): string {
    return this.configService.get<string>('contacts.text') ?? '';
  }

  getHelp(): string {
    return 'Привет! Это бот промо-акции. Используйте меню, чтобы участвовать или посмотреть свои коды.';
  }
}
