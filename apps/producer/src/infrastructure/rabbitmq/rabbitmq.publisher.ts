import {
  Inject,
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { ChannelModel, ConfirmChannel, connect } from 'amqplib';
import { DomainEvent } from '@app/common';
import producerConfig from '../config/producer.config';
import { EventPublisher } from '../../modules/notifications/interfaces/event-publisher.interface';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

@Injectable()
export class RabbitmqPublisher
  implements EventPublisher, OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(RabbitmqPublisher.name);
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;

  constructor(
    @Inject(producerConfig.KEY)
    private readonly config: ConfigType<typeof producerConfig>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.connectWithRetry();
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
  }

  async publish(event: DomainEvent): Promise<void> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.config.rabbitmq.publishRetries; attempt++) {
      try {
        const channel = await this.getChannel();
        const body = Buffer.from(JSON.stringify(event));

        await new Promise<void>((resolve, reject) => {
          channel.publish(
            this.config.rabbitmq.exchange,
            this.config.rabbitmq.routingKey,
            body,
            {
              contentType: 'application/json',
              deliveryMode: 2,
              messageId: event.eventId,
              timestamp: Math.floor(Date.now() / 1000),
            },
            (error) => (error ? reject(error) : resolve()),
          );
        });
        return;
      } catch (error) {
        lastError = error;
        this.logger.warn(`RabbitMQ publish attempt ${attempt} failed`);
        await this.resetConnection();
        await wait(this.config.rabbitmq.retryDelayMs);
      }
    }

    throw lastError;
  }

  private async getChannel(): Promise<ConfirmChannel> {
    if (!this.channel) {
      await this.connectWithRetry();
    }

    return this.channel as ConfirmChannel;
  }

  private async connectWithRetry(): Promise<void> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.config.rabbitmq.publishRetries; attempt++) {
      try {
        const connection = await connect(this.config.rabbitmq.url);
        const channel = await connection.createConfirmChannel();

        connection.on('close', () => {
          this.logger.warn('RabbitMQ connection closed');
          this.channel = undefined;
          this.connection = undefined;
        });

        connection.on('error', (error) => {
          this.logger.error({ error }, 'RabbitMQ connection error');
        });

        await channel.assertExchange(this.config.rabbitmq.exchange, 'topic', {
          durable: true,
        });

        this.connection = connection;
        this.channel = channel;
        return;
      } catch (error) {
        lastError = error;
        this.logger.warn(
          `RabbitMQ connection attempt ${attempt} failed, retrying`,
        );
        await wait(this.config.rabbitmq.retryDelayMs);
      }
    }

    throw lastError;
  }

  private async resetConnection(): Promise<void> {
    await this.channel?.close().catch(() => undefined);
    await this.connection?.close().catch(() => undefined);
    this.channel = undefined;
    this.connection = undefined;
  }
}
