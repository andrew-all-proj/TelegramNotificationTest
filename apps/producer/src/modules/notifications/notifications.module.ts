import { Module } from '@nestjs/common';
import { RabbitmqPublisher } from '../../infrastructure/rabbitmq/rabbitmq.publisher';
import { NotificationsController } from './notifications.controller';
import { EVENT_PUBLISHER } from './interfaces/event-publisher.interface';
import { CreateNotificationService } from './services/create-notification.service';

@Module({
  controllers: [NotificationsController],
  providers: [
    CreateNotificationService,
    RabbitmqPublisher,
    {
      provide: EVENT_PUBLISHER,
      useExisting: RabbitmqPublisher,
    },
  ],
})
export class NotificationsModule {}
