import { registerAs } from '@nestjs/config';
import {
  getEnvNumber,
  getEnvString,
  NOTIFICATION_RABBITMQ_DEFAULTS,
} from '@app/common';

export default registerAs('consumer', () => ({
  rabbitmq: {
    url: getEnvString('RABBITMQ_URL', NOTIFICATION_RABBITMQ_DEFAULTS.url),
    exchange: getEnvString(
      'RABBITMQ_EXCHANGE',
      NOTIFICATION_RABBITMQ_DEFAULTS.exchange,
    ),
    routingKey: getEnvString(
      'RABBITMQ_ROUTING_KEY',
      NOTIFICATION_RABBITMQ_DEFAULTS.routingKey,
    ),
    queue: getEnvString(
      'RABBITMQ_QUEUE',
      NOTIFICATION_RABBITMQ_DEFAULTS.queue,
    ),
    retryExchange: getEnvString(
      'RABBITMQ_RETRY_EXCHANGE',
      NOTIFICATION_RABBITMQ_DEFAULTS.retryExchange,
    ),
    retryQueue: getEnvString(
      'RABBITMQ_RETRY_QUEUE',
      NOTIFICATION_RABBITMQ_DEFAULTS.retryQueue,
    ),
    dlx: getEnvString('RABBITMQ_DLX', NOTIFICATION_RABBITMQ_DEFAULTS.dlx),
    dlq: getEnvString('RABBITMQ_DLQ', NOTIFICATION_RABBITMQ_DEFAULTS.dlq),
    prefetch: getEnvNumber(
      'RABBITMQ_PREFETCH',
      NOTIFICATION_RABBITMQ_DEFAULTS.prefetch,
    ),
    maxRetries: getEnvNumber(
      'RABBITMQ_MAX_RETRIES',
      NOTIFICATION_RABBITMQ_DEFAULTS.maxRetries,
    ),
    retryDelayMs: getEnvNumber(
      'RABBITMQ_PROCESSING_RETRY_DELAY_MS',
      NOTIFICATION_RABBITMQ_DEFAULTS.processingRetryDelayMs,
    ),
    reconnectDelayMs: getEnvNumber(
      'RABBITMQ_RECONNECT_DELAY_MS',
      NOTIFICATION_RABBITMQ_DEFAULTS.reconnectDelayMs,
    ),
  },
  redis: {
    url: getEnvString('REDIS_URL', 'redis://localhost:6379'),
    processingTtlSeconds: getEnvNumber(
      'IDEMPOTENCY_LOCK_TTL_SECONDS',
      300,
    ),
    processedTtlSeconds: getEnvNumber(
      'IDEMPOTENCY_PROCESSED_TTL_SECONDS',
      2_592_000,
    ),
  },
  telegram: {
    botToken: getEnvString('TELEGRAM_BOT_TOKEN', ''),
    apiBaseUrl: getEnvString(
      'TELEGRAM_API_BASE_URL',
      'https://api.telegram.org',
    ),
  },
}));
