import { Injectable, Logger } from '@nestjs/common';
import { ChannelAdapter, MessagePayload } from '../interfaces/channel-adapter.interface';

@Injectable()
export class TelegramAdapter implements ChannelAdapter {
  readonly type = 'telegram';
  private readonly logger = new Logger(TelegramAdapter.name);

  async sendMessage(payload: MessagePayload): Promise<void> {
    this.logger.log(`[Telegram] Sending message: ${payload.text}`);
    // Implement Telegram Bot API send message here
  }

  async receiveMessage(data: any): Promise<void> {
    // Process incoming telegram webhook
  }
}
