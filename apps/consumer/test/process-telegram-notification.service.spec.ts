import {
  TELEGRAM_NOTIFICATION_CREATED,
  TelegramNotificationCreatedEvent,
} from '@app/common';
import {
  IdempotencyStore,
  ProcessingReservation,
} from '../src/modules/telegram-notifications/interfaces/idempotency-store.interface';
import { TelegramNotifier } from '../src/modules/telegram-notifications/interfaces/telegram-notifier.interface';
import {
  ProcessTelegramNotificationService,
  TemporaryNotificationError,
} from '../src/modules/telegram-notifications/services/process-telegram-notification.service';

describe(ProcessTelegramNotificationService.name, () => {
  const event: TelegramNotificationCreatedEvent = {
    eventId: 'event-1',
    type: TELEGRAM_NOTIFICATION_CREATED,
    payload: {
      chatId: '42',
      message: 'hello',
    },
    createdAt: new Date().toISOString(),
  };

  function createService(reservation: ProcessingReservation) {
    const store: jest.Mocked<IdempotencyStore> = {
      reserve: jest.fn().mockResolvedValue(reservation),
      markProcessed: jest.fn().mockResolvedValue(undefined),
      release: jest.fn().mockResolvedValue(undefined),
    };
    const notifier: jest.Mocked<TelegramNotifier> = {
      sendMessage: jest.fn().mockResolvedValue(undefined),
    };

    return {
      store,
      notifier,
      service: new ProcessTelegramNotificationService(store, notifier),
    };
  }

  it('sends telegram message and marks event as processed', async () => {
    const { store, notifier, service } = createService({ status: 'reserved' });

    await service.execute(event);

    expect(notifier.sendMessage).toHaveBeenCalledWith('42', 'hello');
    expect(store.markProcessed).toHaveBeenCalledWith('event-1');
    expect(store.release).not.toHaveBeenCalled();
  });

  it('skips already processed events', async () => {
    const { store, notifier, service } = createService({
      status: 'already_processed',
    });

    await service.execute(event);

    expect(notifier.sendMessage).not.toHaveBeenCalled();
    expect(store.markProcessed).not.toHaveBeenCalled();
  });

  it('releases reservation when sending fails', async () => {
    const { store, notifier, service } = createService({ status: 'reserved' });
    notifier.sendMessage.mockRejectedValueOnce(new Error('telegram failed'));

    await expect(service.execute(event)).rejects.toThrow('telegram failed');
    expect(store.release).toHaveBeenCalledWith('event-1');
  });

  it('treats concurrent processing as temporary failure', async () => {
    const { service } = createService({ status: 'already_processing' });

    await expect(service.execute(event)).rejects.toBeInstanceOf(
      TemporaryNotificationError,
    );
  });
});
