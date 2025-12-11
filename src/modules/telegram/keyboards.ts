import { Markup } from 'telegraf';

export const userMenuKeyboard = () =>
  Markup.keyboard([
    ['🎯 Участвовать', '📜 Мои коды'],
    ['ℹ️ Правила акции', '📞 Связаться с нами'],
    ['🌐 Сменить язык'],
  ]).resize();

export const adminMenuKeyboard = () =>
  Markup.keyboard([
    ['📋 Розыгрыши', '➕ Создать розыгрыш'],
    ['▶️ Запустить розыгрыш', 'ℹ️ Админ помощь'],
  ]).resize();
