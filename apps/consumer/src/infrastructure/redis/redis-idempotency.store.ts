import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import Redis from 'ioredis';
import consumerConfig from '../config/consumer.config';
import {
  IdempotencyStore,
  ProcessingReservation,
} from '../../modules/telegram-notifications/interfaces/idempotency-store.interface';

@Injectable()
export class RedisIdempotencyStore
  implements IdempotencyStore, OnModuleDestroy
{
  private readonly redis: Redis;

  constructor(
    @Inject(consumerConfig.KEY)
    private readonly config: ConfigType<typeof consumerConfig>,
  ) {
    this.redis = new Redis(this.config.redis.url);
  }

  async onModuleDestroy(): Promise<void> {
    this.redis.disconnect();
  }

  async reserve(eventId: string): Promise<ProcessingReservation> {
    const processed = await this.redis.exists(this.processedKey(eventId));
    if (processed) {
      return { status: 'already_processed' };
    }

    const reserved = await this.redis.set(
      this.processingKey(eventId),
      '1',
      'EX',
      this.config.redis.processingTtlSeconds,
      'NX',
    );

    return reserved ? { status: 'reserved' } : { status: 'already_processing' };
  }

  async markProcessed(eventId: string): Promise<void> {
    await this.redis
      .multi()
      .set(
        this.processedKey(eventId),
        '1',
        'EX',
        this.config.redis.processedTtlSeconds,
      )
      .del(this.processingKey(eventId))
      .exec();
  }

  async release(eventId: string): Promise<void> {
    await this.redis.del(this.processingKey(eventId));
  }

  private processedKey(eventId: string): string {
    return `notifications:processed:${eventId}`;
  }

  private processingKey(eventId: string): string {
    return `notifications:processing:${eventId}`;
  }
}
