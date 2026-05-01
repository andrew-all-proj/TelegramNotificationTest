import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import consumerConfig from './infrastructure/config/consumer.config';
import { TelegramNotificationsModule } from './modules/telegram-notifications/telegram-notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      load: [consumerConfig],
    }),
    TelegramNotificationsModule,
  ],
})
export class ConsumerModule {}
