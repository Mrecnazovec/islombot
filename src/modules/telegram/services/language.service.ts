import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ru } from '../locales/ru';

type Dictionary = typeof ru;

@Injectable()
export class LanguageService {
  private readonly langs: Record<string, Dictionary> = { ru };

  constructor(private readonly configService: ConfigService) {}

  t(key: keyof Dictionary, lang?: string): string {
    const language = lang || this.configService.get<string>('telegram.language') || 'ru';
    const dict = this.langs[language] || ru;
    return dict[key];
  }
}
