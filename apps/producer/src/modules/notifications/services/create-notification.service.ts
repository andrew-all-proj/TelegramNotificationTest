import { Inject, Injectable } from '@nestjs/common';
import {
  TELEGRAM_NOTIFICATION_CREATED,
  TelegramNotificationCreatedEvent,
} from '@app/common';
import { randomUUID } from 'crypto';
import { CreateNotificationDto } from '../dto/create-notification.dto';
import {
  EVENT_PUBLISHER,
  EventPublisher,
} from '../interfaces/event-publisher.interface';

@Injectable()
export class CreateNotificationService {
  constructor(
    @Inject(EVENT_PUBLISHER)
    private readonly eventPublisher: EventPublisher,
  ) {}

  async execute(
    input: CreateNotificationDto,
  ): Promise<TelegramNotificationCreatedEvent> {
    const event: TelegramNotificationCreatedEvent = {
      eventId: randomUUID(),
      type: TELEGRAM_NOTIFICATION_CREATED,
      payload: {
        chatId: input.chatId,
        message: input.message,
      },
      createdAt: new Date().toISOString(),
    };

    await this.eventPublisher.publish(event);
    return event;
  }
}
