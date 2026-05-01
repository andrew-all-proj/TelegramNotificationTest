export const TELEGRAM_NOTIFICATION_CREATED =
  'TELEGRAM_NOTIFICATION_CREATED' as const;

export interface TelegramNotificationPayload {
  chatId: string;
  message: string;
}

export interface TelegramNotificationCreatedEvent {
  eventId: string;
  type: typeof TELEGRAM_NOTIFICATION_CREATED;
  payload: TelegramNotificationPayload;
  createdAt: string;
}

export type DomainEvent = TelegramNotificationCreatedEvent;

export function isTelegramNotificationCreatedEvent(
  value: unknown,
): value is TelegramNotificationCreatedEvent {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const candidate = value as Partial<TelegramNotificationCreatedEvent>;
  return (
    typeof candidate.eventId === 'string' &&
    candidate.type === TELEGRAM_NOTIFICATION_CREATED &&
    typeof candidate.createdAt === 'string' &&
    typeof candidate.payload?.chatId === 'string' &&
    typeof candidate.payload?.message === 'string'
  );
}
