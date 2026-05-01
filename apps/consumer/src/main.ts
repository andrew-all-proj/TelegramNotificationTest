import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConsumerModule } from './consumer.module';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(ConsumerModule);
  const logger = new Logger('ConsumerBootstrap');
  logger.log('Consumer service started');

  process.on('SIGTERM', () => void app.close());
  process.on('SIGINT', () => void app.close());
}

void bootstrap();
