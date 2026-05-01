export const NOTIFICATION_RABBITMQ_DEFAULTS = {
  url: 'amqp://guest:guest@localhost:5672',
  exchange: 'notifications.events',
  routingKey: 'telegram.notification.created',
  queue: 'telegram.notifications',
  retryExchange: 'notifications.retry',
  retryQueue: 'telegram.notifications.retry',
  dlx: 'notifications.dlx',
  dlq: 'telegram.notifications.dlq',
  prefetch: 10,
  maxRetries: 5,
  publishRetries: 5,
  publishRetryDelayMs: 1000,
  processingRetryDelayMs: 5000,
  reconnectDelayMs: 3000,
} as const;

export type NotificationRabbitmqDefaults =
  typeof NOTIFICATION_RABBITMQ_DEFAULTS;
