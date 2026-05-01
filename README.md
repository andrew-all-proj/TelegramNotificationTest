# Telegram Notification Microservices

Монорепозиторий с двумя независимыми NestJS сервисами:

- `apps/producer` публикует события через HTTP API.
- `apps/consumer` читает события из RabbitMQ, проверяет идемпотентность в Redis и отправляет сообщения через Telegram Bot API.
- `libs/common` содержит контракты событий, RabbitMQ routing defaults и общие helpers конфигурации. Библиотека может быть вынесена в отдельный npm пакет или репозиторий.

Поток данных:

```text
Producer HTTP API -> RabbitMQ -> Consumer -> Redis idempotency -> Telegram Bot API
```

## Запуск через Docker

1. Создайте `.env`:

```bash
cp .env.example .env
```

2. Укажите реальный `TELEGRAM_BOT_TOKEN`.

3. Запустите инфраструктуру и сервисы:

```bash
docker compose up --build
```

Доступные адреса:

- Producer API: `http://localhost:3000`
- Swagger: `http://localhost:3000/docs`
- RabbitMQ Management UI: `http://localhost:15672` (`guest` / `guest`)
- Redis: `localhost:6379`

## API

```bash
curl -X POST http://localhost:3000/notifications \
  -H 'Content-Type: application/json' \
  -d '{"chatId":"123456789","message":"Hello world"}'
```

Ответ содержит опубликованное событие:

```json
{
  "eventId": "uuid",
  "type": "TELEGRAM_NOTIFICATION_CREATED",
  "payload": {
    "chatId": "123456789",
    "message": "Hello world"
  },
  "createdAt": "2026-05-01T11:00:00.000Z"
}
```

## Архитектура

Сервисы не импортируют код друг друга. Единственная общая зависимость - `libs/common`, где описаны контракт события `TelegramNotificationCreatedEvent`, RabbitMQ exchange/routing/queue defaults и небольшие env helpers.

Shared contracts:

- `libs/common/src/events` - event schema и type guards.
- `libs/common/src/rabbitmq` - имена exchange, routing key, queue, retry queue и DLQ.
- `libs/common/src/config` - безопасный парсинг env-значений.

Producer:

- `modules/notifications/notifications.controller.ts` принимает `POST /notifications`.
- `modules/notifications/services/CreateNotificationService` формирует `eventId`, `createdAt` и доменное событие.
- `RabbitmqPublisher` публикует JSON в durable topic exchange через confirm channel.

Consumer:

- `RabbitmqConsumer` поднимает topology RabbitMQ: main queue, retry queue и DLQ.
- `modules/telegram-notifications/services/ProcessTelegramNotificationService` выполняет идемпотентную обработку.
- `RedisIdempotencyStore` хранит processing lock и processed marker по `eventId`.
- `TelegramHttpNotifier` вызывает `sendMessage` Telegram Bot API.

RabbitMQ retry/DLQ:

- Временная ошибка публикует сообщение в retry exchange с заголовком `x-retry-count`.
- Retry queue держит сообщение `RABBITMQ_PROCESSING_RETRY_DELAY_MS`, затем возвращает его в основной exchange.
- После `RABBITMQ_MAX_RETRIES` сообщение отправляется в DLQ через `nack(requeue=false)`.
- Некорректная схема события сразу уходит в DLQ.

## Локальная разработка

```bash
npm install
npm run start:dev:producer
npm run start:dev:consumer
```

Для локального запуска нужны RabbitMQ и Redis. Их можно поднять отдельно:

```bash
docker compose up rabbitmq redis -d
```

## Тесты

```bash
npm test
```

Тесты покрывают формирование события producer и идемпотентное поведение consumer service.

## Разделение на отдельные репозитории

Проект уже разделен по границам:

- `apps/producer` можно вынести в `producer-service`.
- `apps/consumer` можно вынести в `consumer-service`.
- `libs/common` можно опубликовать как npm-пакет с event schema, RabbitMQ routing defaults и общими helpers конфигурации.

При разделении нужно заменить path alias `@app/common` на версионированную npm-зависимость, не меняя бизнес-логику сервисов.
