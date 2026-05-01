import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { RedisIdempotencyStore } from '../../infrastructure/redis/redis-idempotency.store';
import { RabbitmqConsumer } from '../../infrastructure/rabbitmq/rabbitmq.consumer';
import { TelegramHttpNotifier } from '../../infrastructure/telegram/telegram-http.notifier';
import { IDEMPOTENCY_STORE } from './interfaces/idempotency-store.interface';
import { TELEGRAM_NOTIFIER } from './interfaces/telegram-notifier.interface';
import { ProcessTelegramNotificationService } from './services/process-telegram-notification.service';

@Module({
  imports: [HttpModule],
  providers: [
    ProcessTelegramNotificationService,
    RedisIdempotencyStore,
    TelegramHttpNotifier,
    RabbitmqConsumer,
    {
      provide: IDEMPOTENCY_STORE,
      useExisting: RedisIdempotencyStore,
    },
    {
      provide: TELEGRAM_NOTIFIER,
      useExisting: TelegramHttpNotifier,
    },
  ],
})
export class TelegramNotificationsModule {}
