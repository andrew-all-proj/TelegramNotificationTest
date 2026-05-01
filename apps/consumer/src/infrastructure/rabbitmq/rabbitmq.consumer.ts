import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import {
  Channel,
  ChannelModel,
  ConsumeMessage,
  Options,
  connect,
} from 'amqplib';
import { isTelegramNotificationCreatedEvent } from '@app/common';
import consumerConfig from '../config/consumer.config';
import {
  ProcessTelegramNotificationService,
  TemporaryNotificationError,
} from '../../modules/telegram-notifications/services/process-telegram-notification.service';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@Injectable()
export class RabbitmqConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitmqConsumer.name);
  private connection?: ChannelModel;
  private channel?: Channel;
  private shuttingDown = false;

  constructor(
    @Inject(consumerConfig.KEY)
    private readonly config: ConfigType<typeof consumerConfig>,
    private readonly processNotification: ProcessTelegramNotificationService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.connectAndConsume();
  }

  async onModuleDestroy(): Promise<void> {
    this.shuttingDown = true;
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }

  private async connectAndConsume(): Promise<void> {
    while (!this.shuttingDown) {
      try {
        const connection = await connect(this.config.rabbitmq.url);
        const channel = await connection.createChannel();

        connection.on('close', () => {
          this.logger.warn('RabbitMQ connection closed');
          this.connection = undefined;
          this.channel = undefined;
          if (!this.shuttingDown) {
            void this.connectAndConsume();
          }
        });

        connection.on('error', (error) => {
          this.logger.error(`RabbitMQ connection error: ${String(error)}`);
        });

        await this.assertTopology(channel);
        await channel.prefetch(this.config.rabbitmq.prefetch);
        await channel.consume(
          this.config.rabbitmq.queue,
          (message) => {
            if (message) {
              void this.handleMessage(channel, message);
            }
          },
          { noAck: false },
        );

        this.connection = connection;
        this.channel = channel;
        this.logger.log(`Consuming queue ${this.config.rabbitmq.queue}`);
        return;
      } catch (error) {
        this.logger.warn(
          `RabbitMQ consumer connection failed: ${String(error)}`,
        );
        await wait(this.config.rabbitmq.reconnectDelayMs);
      }
    }
  }

  private async assertTopology(channel: Channel): Promise<void> {
    const {
      exchange,
      routingKey,
      queue,
      retryExchange,
      retryQueue,
      dlx,
      dlq,
      retryDelayMs,
    } = this.config.rabbitmq;

    await channel.assertExchange(exchange, 'topic', { durable: true });
    await channel.assertExchange(retryExchange, 'topic', { durable: true });
    await channel.assertExchange(dlx, 'topic', { durable: true });

    await channel.assertQueue(queue, {
      durable: true,
      arguments: {
        'x-dead-letter-exchange': dlx,
        'x-dead-letter-routing-key': routingKey,
      },
    });

    await channel.assertQueue(retryQueue, {
      durable: true,
      arguments: {
        'x-message-ttl': retryDelayMs,
        'x-dead-letter-exchange': exchange,
        'x-dead-letter-routing-key': routingKey,
      },
    });

    await channel.assertQueue(dlq, { durable: true });
    await channel.bindQueue(queue, exchange, routingKey);
    await channel.bindQueue(retryQueue, retryExchange, routingKey);
    await channel.bindQueue(dlq, dlx, routingKey);
  }

  private async handleMessage(
    channel: Channel,
    message: ConsumeMessage,
  ): Promise<void> {
    try {
      const event = JSON.parse(message.content.toString('utf8'));

      if (!isTelegramNotificationCreatedEvent(event)) {
        this.logger.warn('Invalid event schema, routing message to DLQ');
        channel.nack(message, false, false);
        return;
      }

      await this.processNotification.execute(event);
      channel.ack(message);
    } catch (error) {
      await this.handleFailure(channel, message, error);
    }
  }

  private async handleFailure(
    channel: Channel,
    message: ConsumeMessage,
    error: unknown,
  ): Promise<void> {
    const retryCount = Number(message.properties.headers?.['x-retry-count'] ?? 0);

    if (retryCount >= this.config.rabbitmq.maxRetries) {
      this.logger.error(
        `Max retries exceeded, routing message to DLQ: ${String(error)}`,
      );
      channel.nack(message, false, false);
      return;
    }

    if (!(error instanceof TemporaryNotificationError) && retryCount === 0) {
      this.logger.warn(`Message processing failed: ${String(error)}`);
    }

    const headers = {
      ...message.properties.headers,
      'x-retry-count': retryCount + 1,
    };
    const options: Options.Publish = {
      contentType: message.properties.contentType ?? 'application/json',
      deliveryMode: 2,
      messageId: message.properties.messageId,
      timestamp: Math.floor(Date.now() / 1000),
      headers,
    };

    channel.publish(
      this.config.rabbitmq.retryExchange,
      this.config.rabbitmq.routingKey,
      message.content,
      options,
    );
    channel.ack(message);
  }
}
