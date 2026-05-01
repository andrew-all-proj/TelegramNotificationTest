import { Inject, Injectable, Logger } from '@nestjs/common';
import { TelegramNotificationCreatedEvent } from '@app/common';
import {
  IDEMPOTENCY_STORE,
  IdempotencyStore,
} from '../interfaces/idempotency-store.interface';
import {
  TELEGRAM_NOTIFIER,
  TelegramNotifier,
} from '../interfaces/telegram-notifier.interface';

export class TemporaryNotificationError extends Error {}

@Injectable()
export class ProcessTelegramNotificationService {
  private readonly logger = new Logger(ProcessTelegramNotificationService.name);

  constructor(
    @Inject(IDEMPOTENCY_STORE)
    private readonly idempotencyStore: IdempotencyStore,
    @Inject(TELEGRAM_NOTIFIER)
    private readonly telegramNotifier: TelegramNotifier,
  ) {}

  async execute(event: TelegramNotificationCreatedEvent): Promise<void> {
    const reservation = await this.idempotencyStore.reserve(event.eventId);

    if (reservation.status === 'already_processed') {
      this.logger.log(`Skipping already processed event ${event.eventId}`);
      return;
    }

    if (reservation.status === 'already_processing') {
      throw new TemporaryNotificationError(
        `Event ${event.eventId} is already being processed`,
      );
    }

    try {
      await this.telegramNotifier.sendMessage(
        event.payload.chatId,
        event.payload.message,
      );
      await this.idempotencyStore.markProcessed(event.eventId);
    } catch (error) {
      await this.idempotencyStore.release(event.eventId);
      throw error;
    }
  }
}
