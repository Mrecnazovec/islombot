import {
  Command,
  Ctx,
  Hears,
  InjectBot,
  Message,
  On,
  Start,
  Update,
} from 'nestjs-telegraf';
import { ConfigService } from '@nestjs/config';
import { Markup, Telegraf } from 'telegraf';
import { CodesService } from '../codes/codes.service';
import { CreateCodeDto } from '../codes/dto/create-code.dto';
import { DrawsService } from '../draws/draws.service';
import { UsersService } from '../users/users.service';
import { TelegramTextService } from '../common/services/telegram-text.service';
import { LanguageService } from './services/language.service';
import { adminMenuKeyboard, userMenuKeyboard } from './keyboards';
import { BotContext, RegistrationStep } from './interfaces/bot-context.interface';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { QueryFailedError } from 'typeorm';

@Update()
export class TelegramUpdate {
  constructor(
    private readonly usersService: UsersService,
    private readonly codesService: CodesService,
    private readonly drawsService: DrawsService,
    private readonly textService: TelegramTextService,
    private readonly language: LanguageService,
    private readonly configService: ConfigService,
    @InjectBot() private readonly bot: Telegraf<BotContext>,
  ) {}

  @Start()
  async onStart(@Ctx() ctx: BotContext) {
    await this.ensureSession(ctx);
    const telegramId = String(ctx.from?.id);
    if (!telegramId) return;

    if (this.isAdmin(ctx)) {
      ctx.session.flow = null;
      await ctx.reply('Админ-меню', adminMenuKeyboard());
      return;
    }

    const existing = await this.usersService.findByTelegramId(telegramId);
    if (existing) {
      await ctx.reply(this.language.t('alreadyRegistered'), userMenuKeyboard());
      ctx.session.flow = null;
      return;
    }
    ctx.session.flow = 'registration';
    ctx.session.registration = { step: 'firstName', data: {} };
    await ctx.reply(this.language.t('greetings'));
    await ctx.replyWithPhoto({ source: 'src/img/image.png' }, { caption: this.language.t('askFirstName') });
  }

  @Command('help')
  async onHelp(@Ctx() ctx: BotContext) {
    await ctx.reply(this.textService.getHelp());
  }

  @Command('admin')
  async onAdminHelp(@Ctx() ctx: BotContext) {
    if (!this.isAdmin(ctx)) {
      await ctx.reply('Недостаточно прав.');
      return;
    }
    await ctx.reply(
      [
        'Админ-команды:',
        '/admin_draws — список розыгрышей',
        '/admin_create_draw <Название> | <ISO-дата> | <кол-во_победителей>',
        '/admin_run_draw <id> — запустить розыгрыш',
      ].join('\n'),
      adminMenuKeyboard(),
    );
  }

  @Command('admin_draws')
  async onAdminDraws(@Ctx() ctx: BotContext) {
    if (!this.isAdmin(ctx)) {
      await ctx.reply('Недостаточно прав.');
      return;
    }
    const draws = await this.drawsService.findAll();
    if (!draws.length) {
      await ctx.reply('Розыгрышей пока нет.', adminMenuKeyboard());
      return;
    }
    const lines = draws.map(
      (d) =>
        `${d.id} | ${d.name} | запланирован: ${d.scheduledAt.toISOString()} | победителей: ${d.winnersCount} | завершен: ${
          d.isCompleted ? 'да' : 'нет'
        }`,
    );
    await ctx.reply(lines.join('\n'), adminMenuKeyboard());
  }

  @Command('admin_create_draw')
  async onAdminCreateDraw(@Ctx() ctx: BotContext) {
    if (!this.isAdmin(ctx)) {
      await ctx.reply('Недостаточно прав.');
      return;
    }
    const text = (ctx.message as any)?.text || '';
    const cleaned = text.replace(/^\/admin_create_draw(@\S+)?\s*/i, '').trim();
    if (!cleaned) {
      await ctx.reply('Формат: /admin_create_draw Название | 2025-12-12T10:00:00Z | 3', adminMenuKeyboard());
      return;
    }
    await this.handleAdminCreateFromInput(ctx, cleaned);
  }

  @Command('admin_run_draw')
  async onAdminRunDraw(@Ctx() ctx: BotContext) {
    if (!this.isAdmin(ctx)) {
      await ctx.reply('Недостаточно прав.');
      return;
    }
    const text = (ctx.message as any)?.text || '';
    const [, id] = text.split(' ', 2);
    if (!id) {
      await ctx.reply('Формат: /admin_run_draw <drawId>', adminMenuKeyboard());
      return;
    }
    await this.handleAdminRunFromInput(ctx, id.trim());
  }

  @Command('rules')
  async onRules(@Ctx() ctx: BotContext) {
    await ctx.reply(this.textService.getRules());
  }

  @Command('mycodes')
  async onMyCodes(@Ctx() ctx: BotContext) {
    await this.showMyCodes(ctx);
  }

  @Hears('ℹ️ Правила акции')
  async onRulesButton(@Ctx() ctx: BotContext) {
    await ctx.reply(this.textService.getRules());
  }

  @Hears('📞 Связаться с нами')
  async onContact(@Ctx() ctx: BotContext) {
    await ctx.reply(this.textService.getContacts());
  }

  @Hears('📜 Мои коды')
  async onMyCodesButton(@Ctx() ctx: BotContext) {
    await this.showMyCodes(ctx);
  }

  @Hears('🎯 Участвовать')
  async onParticipate(@Ctx() ctx: BotContext) {
    const user = await this.getOrRegister(ctx);
    if (!user) return;
    ctx.session.flow = 'code';
    ctx.session.registration = { step: null, data: {} };
    await ctx.reply(this.language.t('sendCodePrompt'));
  }

  @Hears('🌐 Сменить язык')
  async onSwitchLanguage(@Ctx() ctx: BotContext) {
    const keyboard = this.isAdmin(ctx) ? adminMenuKeyboard() : userMenuKeyboard();
    await ctx.reply(this.language.t('languageSwitched'), keyboard);
  }

  // Админские кнопки
  @Hears('📋 Розыгрыши')
  async onAdminDrawsButton(@Ctx() ctx: BotContext) {
    if (!this.isAdmin(ctx)) return;
    await this.onAdminDraws(ctx);
  }

  @Hears('➕ Создать розыгрыш')
  async onAdminCreateButton(@Ctx() ctx: BotContext) {
    if (!this.isAdmin(ctx)) return;
    ctx.session.flow = 'admin_create_draw';
    await ctx.reply('Введите параметры: Название | 2025-12-12T10:00:00Z | 3', adminMenuKeyboard());
  }

  @Hears('▶️ Запустить розыгрыш')
  async onAdminRunButton(@Ctx() ctx: BotContext) {
    if (!this.isAdmin(ctx)) return;
    ctx.session.flow = 'admin_run_draw';
    await ctx.reply('Введите ID розыгрыша, который нужно запустить.', adminMenuKeyboard());
  }

  @Hears('ℹ️ Админ помощь')
  async onAdminHelpButton(@Ctx() ctx: BotContext) {
    if (!this.isAdmin(ctx)) return;
    await this.onAdminHelp(ctx);
  }

  @On('contact')
  async onContactShare(@Ctx() ctx: BotContext) {
    await this.ensureSession(ctx);
    if (ctx.session.flow !== 'registration') return;
    const step = ctx.session.registration.step;
    if (step !== 'phone') return;
    const phone = (ctx.message as any)?.contact?.phone_number;
    if (!phone) {
      await ctx.reply('Не удалось прочитать номер. Введите номер текстом.');
      return;
    }
    ctx.session.registration.data.phone = phone;
    ctx.session.registration.step = 'city';
    await ctx.reply(this.language.t('askCity'), Markup.removeKeyboard());
  }

  @On('text')
  async onText(@Ctx() ctx: BotContext, @Message('text') text: string) {
    await this.ensureSession(ctx);
    if (ctx.session.flow === 'registration') {
      await this.handleRegistrationStep(ctx, text);
      return;
    }
    if (ctx.session.flow === 'code') {
      await this.handleCodeSubmission(ctx, text);
      ctx.session.flow = null;
      return;
    }
    if (this.isAdmin(ctx)) {
      if (ctx.session.flow === 'admin_create_draw') {
        await this.handleAdminCreateFromInput(ctx, text);
        ctx.session.flow = null;
        return;
      }
      if (ctx.session.flow === 'admin_run_draw') {
        await this.handleAdminRunFromInput(ctx, text);
        ctx.session.flow = null;
        return;
      }
      await ctx.reply('Используйте админ-меню для действий.', adminMenuKeyboard());
      return;
    }
    await ctx.reply(this.language.t('unknownText'), userMenuKeyboard());
  }

  private async ensureSession(ctx: BotContext) {
    if (!ctx.session) {
      ctx.session = {
        flow: null,
        registration: { step: null, data: {} },
      };
    }
  }

  private isAdmin(ctx: BotContext): boolean {
    const allowed = this.configService.get<string[]>('admin.telegramIds') || [];
    const userId = ctx.from?.id ? String(ctx.from.id) : null;
    return !!userId && allowed.includes(userId);
  }

  private async handleRegistrationStep(ctx: BotContext, text: string) {
    const step = ctx.session.registration.step as RegistrationStep;
    if (step === 'firstName') {
      ctx.session.registration.data.firstName = text;
      ctx.session.registration.step = 'lastName';
      await ctx.reply(this.language.t('askLastName'));
      return;
    }
    if (step === 'lastName') {
      ctx.session.registration.data.lastName = text === '-' ? null : text;
      ctx.session.registration.step = 'phone';
      await ctx.reply(
        this.language.t('askPhone'),
        Markup.keyboard([Markup.button.contactRequest('Отправить контакт')]).resize(),
      );
      return;
    }
    if (step === 'phone') {
      ctx.session.registration.data.phone = text;
      ctx.session.registration.step = 'city';
      await ctx.reply(this.language.t('askCity'), Markup.removeKeyboard());
      return;
    }
    if (step === 'city') {
      ctx.session.registration.data.city = text;
      await this.finishRegistration(ctx);
      return;
    }
  }

  private async finishRegistration(ctx: BotContext) {
    const data = ctx.session.registration.data;
    const telegramId = String(ctx.from?.id);
    if (!telegramId || !data.firstName || !data.phone) {
      await ctx.reply('Не удалось завершить регистрацию, попробуйте снова.');
      return;
    }
    const dto: CreateUserDto = {
      telegramId,
      username: ctx.from?.username || null,
      firstName: data.firstName,
      lastName: data.lastName || null,
      phone: data.phone,
      city: data.city || null,
    };
    await this.usersService.create(dto);
    ctx.session.flow = null;
    ctx.session.registration = { step: null, data: {} };
    await ctx.replyWithPhoto(
      { source: 'src/img/image.png' },
      { caption: this.language.t('registered'), ...userMenuKeyboard() },
    );
  }

  private async getOrRegister(ctx: BotContext) {
    await this.ensureSession(ctx);
    const telegramId = String(ctx.from?.id);
    if (!telegramId) return null;
    const existing = await this.usersService.findByTelegramId(telegramId);
    if (existing) return existing;

    ctx.session.flow = 'registration';
    ctx.session.registration = { step: 'firstName', data: {} };
    await ctx.reply(this.language.t('askFirstName'));
    return null;
  }

  private async handleCodeSubmission(ctx: BotContext, text: string) {
    const telegramId = String(ctx.from?.id);
    if (!telegramId) return;
    const user = await this.usersService.findByTelegramId(telegramId);
    if (!user) {
      await ctx.reply('Сначала завершите регистрацию.', userMenuKeyboard());
      ctx.session.flow = 'registration';
      ctx.session.registration = { step: 'firstName', data: {} };
      await ctx.reply(this.language.t('askFirstName'));
      return;
    }

    const codeRegex = new RegExp(this.configService.get<string>('promoCodes.regex') || '^[A-Za-z0-9]{8,20}$');
    const value = text.trim();
    if (!codeRegex.test(value)) {
      await this.codesService.create({
        userId: user.id,
        value,
        isValid: false,
        rejectedReason: 'Invalid format',
      } as CreateCodeDto);
      await ctx.reply(this.language.t('codeRejectedFormat'), userMenuKeyboard());
      return;
    }

    const exists = await this.codesService.exists(value);
    if (exists) {
      await this.codesService.create({
        userId: user.id,
        value,
        isValid: false,
        rejectedReason: 'Already submitted',
      } as CreateCodeDto);
      await ctx.reply(this.language.t('codeRejectedExists'), userMenuKeyboard());
      return;
    }

    try {
      await this.codesService.create({
        userId: user.id,
        value,
        isValid: true,
      } as CreateCodeDto);
      await ctx.reply(this.language.t('codeAccepted'), userMenuKeyboard());
    } catch (err) {
      const isUniqueViolation =
        err instanceof QueryFailedError &&
        typeof err.message === 'string' &&
        err.message.includes('UQ_codes_value');
      if (isUniqueViolation) {
        await ctx.reply(this.language.t('codeRejectedExists'), userMenuKeyboard());
      } else {
        throw err;
      }
    }
  }

  private async showMyCodes(ctx: BotContext) {
    const telegramId = String(ctx.from?.id);
    if (!telegramId) return;
    const user = await this.usersService.findByTelegramId(telegramId);
    if (!user) {
      await ctx.reply('Сначала завершите регистрацию через /start.');
      return;
    }
    const codes = await this.codesService.findByUser(user.id);
    if (!codes.length) {
      await ctx.reply(this.language.t('myCodesEmpty'), userMenuKeyboard());
      return;
    }
    const lines = codes.map(
      (code) =>
        `${code.value} — ${code.isValid ? 'Принят' : `Отклонен: ${code.rejectedReason || 'нет причины'}`}`,
    );
    await ctx.reply([this.language.t('myCodesTitle'), ...lines].join('\n'), userMenuKeyboard());
  }

  private async handleAdminCreateFromInput(ctx: BotContext, text: string) {
    const cleaned = text.trim();
    const parts = (cleaned.includes('|') ? cleaned.split('|') : cleaned.split(/\s+/))
      .map((p: string) => p.trim())
      .filter((p: string) => p.length > 0);
    if (parts.length < 3) {
      await ctx.reply('Нужно три параметра: Название | ISO-дата | число победителей', adminMenuKeyboard());
      return;
    }
    const [name, scheduledAt, winnersCountRaw] = parts;
    const winnersCount = Number(winnersCountRaw);
    if (Number.isNaN(winnersCount) || winnersCount < 1) {
      await ctx.reply('Количество победителей должно быть числом >= 1.', adminMenuKeyboard());
      return;
    }
    try {
      const draw = await this.drawsService.create({
        name,
        scheduledAt,
        winnersCount,
      });
      await ctx.reply(
        `Розыгрыш создан: ${draw.id} (${draw.name}), время ${draw.scheduledAt.toISOString()}`,
        adminMenuKeyboard(),
      );
    } catch (e) {
      await ctx.reply(`Не удалось создать розыгрыш: ${(e as Error).message}`, adminMenuKeyboard());
    }
  }

  private async handleAdminRunFromInput(ctx: BotContext, text: string) {
    const id = text.trim();
    if (!id) {
      await ctx.reply('Формат: введите ID розыгрыша для запуска.', adminMenuKeyboard());
      return;
    }
    try {
      const res = await this.drawsService.runDraw(id);
      const winners = res.winners.filter((w) => w.isWinner);
      await ctx.reply(`Розыгрыш выполнен. Победителей: ${winners.length}.`, adminMenuKeyboard());
    } catch (e) {
      await ctx.reply(`Ошибка запуска розыгрыша: ${(e as Error).message}`, adminMenuKeyboard());
    }
  }
}
