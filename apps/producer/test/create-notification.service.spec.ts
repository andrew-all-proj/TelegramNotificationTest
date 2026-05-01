import { TELEGRAM_NOTIFICATION_CREATED } from '@app/common';
import { CreateNotificationService } from '../src/modules/notifications/services/create-notification.service';
import { EventPublisher } from '../src/modules/notifications/interfaces/event-publisher.interface';

describe(CreateNotificationService.name, () => {
  it('creates and publishes a telegram notification event', async () => {
    const publisher: jest.Mocked<EventPublisher> = {
      publish: jest.fn().mockResolvedValue(undefined),
    };
    const service = new CreateNotificationService(publisher);

    const event = await service.execute({
      chatId: '42',
      message: 'hello',
    });

    expect(event).toMatchObject({
      type: TELEGRAM_NOTIFICATION_CREATED,
      payload: {
        chatId: '42',
        message: 'hello',
      },
    });
    expect(event.eventId).toEqual(expect.any(String));
    expect(new Date(event.createdAt).toString()).not.toBe('Invalid Date');
    expect(publisher.publish).toHaveBeenCalledWith(event);
  });
});
