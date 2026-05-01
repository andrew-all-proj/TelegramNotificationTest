import { HttpService } from '@nestjs/axios';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import consumerConfig from '../config/consumer.config';
import { TelegramNotifier } from '../../modules/telegram-notifications/interfaces/telegram-notifier.interface';

@Injectable()
export class TelegramHttpNotifier implements TelegramNotifier {
  constructor(
    private readonly httpService: HttpService,
    @Inject(consumerConfig.KEY)
    private readonly config: ConfigType<typeof consumerConfig>,
  ) {}

  async sendMessage(chatId: string, message: string): Promise<void> {
    if (!this.config.telegram.botToken) {
      throw new Error('TELEGRAM_BOT_TOKEN is required');
    }

    const url = `${this.config.telegram.apiBaseUrl}/bot${this.config.telegram.botToken}/sendMessage`;
    await firstValueFrom(
      this.httpService.post(url, {
        chat_id: chatId,
        text: message,
      }),
    );
  }
}
