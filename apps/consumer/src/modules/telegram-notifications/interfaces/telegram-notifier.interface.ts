export const TELEGRAM_NOTIFIER = Symbol('TELEGRAM_NOTIFIER');

export interface TelegramNotifier {
  sendMessage(chatId: string, message: string): Promise<void>;
}
