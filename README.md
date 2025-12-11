# Promo Telegram Bot (NestJS + Telegraf + PostgreSQL)

Promo-бот на NestJS для приёма промокодов, регистрации участников и запуска розыгрышей.

## Стек
- NestJS 10, TypeScript
- nestjs-telegraf (Telegraf внутри Nest)
- PostgreSQL + TypeORM
- @nestjs/schedule для крон-задач

## Запуск локально
1. Установите зависимости
   ```bash
   npm install
   ```
2. Создайте файл `.env` (возьмите за основу `.env.example`):
   ```bash
   TELEGRAM_BOT_TOKEN=...
   DATABASE_URL=postgres://postgres:postgres@localhost:5432/islom_bot
   DRAW_CRON=0 10 * * *
   DRAW_WINNERS=1
   ADMIN_TOKEN=changeme-admin-token
   ```
3. Поднимите PostgreSQL (пример docker-compose):
   ```yaml
   version: '3.8'
   services:
     db:
       image: postgres:15
       restart: unless-stopped
       environment:
         POSTGRES_USER: postgres
         POSTGRES_PASSWORD: postgres
         POSTGRES_DB: islom_bot
       ports:
         - "5432:5432"
   ```
4. Примените миграции:
   ```bash
   npm run build
   npm run migration:run
   ```
5. Запустите бота:
   ```bash
   npm run start:dev
   ```

## Миграции
- `npm run migration:generate -- src/migrations/<name>` — сгенерировать миграцию (использует `src/database/data-source.ts`).
- `npm run migration:run` — применить миграции.
- `npm run migration:revert` — откатить последнюю миграцию.

## Админ HTTP API
- Заголовок авторизации: `x-admin-token: <ADMIN_TOKEN>`.
- `POST /admin/draws` — создать розыгрыш `{ "name": "...", "scheduledAt": "2026-02-01T10:00:00Z", "winnersCount": 3 }`.
- `POST /admin/draws/:id/run` — вручную запустить розыгрыш.
- `GET /admin/draws` — список розыгрышей.

## Основная логика бота
- `/start` — регистрация (имя, фамилия опционально, телефон через кнопку, город). Если пользователь уже зарегистрирован, сразу показывает главное меню.
- Главное меню (reply keyboard): «Участвовать», «Мои коды», «Правила акции», «Связаться с нами», «Сменить язык».
- «Участвовать» — запросить промокод, проверить формат (regex из `CODE_REGEX`), уникальность, сохранить в БД как валидный/невалидный с причиной.
- «Мои коды» — показать список кодов и статус (принят/отклонён).
- `/rules` или кнопка — текст правил из конфигурации.
- `/help` — краткая справка.
- `/mycodes` — альтернатива кнопке.
- «Связаться с нами» — текст из конфигурации.
- Розыгрыш: каждый валидный код = один «билет». Сервис Draws выбирает случайных победителей (N = `winnersCount` у Draw), сохраняет в `draw_entries` и отправляет победителям сообщение.

## Архитектура
- `modules/telegram` — хендлеры Telegraf, клавиатуры, локализация.
- `modules/users` — регистрация и хранение пользователей.
- `modules/codes` — приём и проверка промокодов.
- `modules/draws` — сущности розыгрышей, сервис выбора победителей, админ-контроллер.
- `modules/common` — конфигурация, тексты, фильтр ошибок.

## Переменные окружения
- `TELEGRAM_BOT_TOKEN` — токен бота.
- `DATABASE_URL` — строка подключения PostgreSQL.
- `DATABASE_SSL` — `true/false`.
- `DRAW_CRON` — крон-выражение для запуска проверки розыгрышей (упрощённо используется ежедневная задача).
- `DRAW_WINNERS` — дефолтное число победителей.
- `ADMIN_TOKEN` — токен для HTTP-эндпоинтов `/admin`.
- `RULES_TEXT`, `CONTACTS_TEXT` — тексты для команд.
- `CODE_REGEX` — регулярка для валидации промокодов (по умолчанию `^[A-Za-z0-9]{8,20}$`).
