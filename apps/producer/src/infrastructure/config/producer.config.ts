import { registerAs } from '@nestjs/config';
import {
  getEnvNumber,
  getEnvString,
  NOTIFICATION_RABBITMQ_DEFAULTS,
} from '@app/common';

export default registerAs('producer', () => ({
  port: getEnvNumber('PRODUCER_PORT', 3000),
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
    publishRetries: getEnvNumber(
      'RABBITMQ_PUBLISH_RETRIES',
      NOTIFICATION_RABBITMQ_DEFAULTS.publishRetries,
    ),
    retryDelayMs: getEnvNumber(
      'RABBITMQ_PUBLISH_RETRY_DELAY_MS',
      NOTIFICATION_RABBITMQ_DEFAULTS.publishRetryDelayMs,
    ),
  },
}));
