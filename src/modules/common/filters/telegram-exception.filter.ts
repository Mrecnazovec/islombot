import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import { TelegrafException } from 'nestjs-telegraf';

@Catch()
export class TelegrafExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(TelegrafExceptionFilter.name);

  async catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.getArgs()[0];
    const telegrafCtx = ctx?.telegrafContext || ctx;

    const message =
      exception instanceof HttpException
        ? exception.message
        : exception instanceof Error
        ? exception.message
        : 'Unknown error';

    this.logger.error(message, (exception as any)?.stack);

    // For Telegram updates, respond with a friendly text.
    if (telegrafCtx?.reply) {
      await telegrafCtx.reply('Произошла ошибка, попробуйте чуть позже.');
      return;
    }

    // For HTTP or other contexts, bubble up to the default Nest handlers.
    if (exception instanceof Error) throw exception;
    throw new Error(message);
  }
}
