export default () => ({
  telegram: {
    token: process.env.TELEGRAM_BOT_TOKEN || '',
    language: process.env.DEFAULT_LANG || 'ru',
  },
  database: {
    url: process.env.DATABASE_URL || '',
    ssl: process.env.DATABASE_SSL === 'true',
  },
  draw: {
    cron: process.env.DRAW_CRON || '0 10 * * *',
    winnersCount: parseInt(process.env.DRAW_WINNERS || '1', 10),
  },
  admin: {
    token: process.env.ADMIN_TOKEN || 'changeme-admin-token',
    telegramIds:
      process.env.ADMIN_TELEGRAM_IDS?.split(',').map((id) => id.trim()) ||
      (process.env.ADMIN_TELEGRAM_ID ? [process.env.ADMIN_TELEGRAM_ID] : []),
  },
  rules: {
    text:
      process.env.RULES_TEXT ||
      'Правила акции: отправьте валидный промокод и ожидайте розыгрыш по расписанию.',
  },
  contacts: {
    text:
      process.env.CONTACTS_TEXT ||
      'Связаться с нами: @support_username или promo@example.com',
  },
  promoCodes: {
    regex: process.env.CODE_REGEX || '^[A-Za-z0-9]{8,20}$',
  },
});
