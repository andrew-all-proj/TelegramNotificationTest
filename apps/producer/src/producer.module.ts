import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import producerConfig from './infrastructure/config/producer.config';
import { NotificationsModule } from './modules/notifications/notifications.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      load: [producerConfig],
    }),
    NotificationsModule,
  ],
})
export class ProducerModule {}
