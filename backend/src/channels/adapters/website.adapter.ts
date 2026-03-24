import { Injectable, Logger } from '@nestjs/common';
import { ChannelAdapter, MessagePayload } from '../interfaces/channel-adapter.interface';

@Injectable()
export class WebsiteAdapter implements ChannelAdapter {
  readonly type = 'website';
  private readonly logger = new Logger(WebsiteAdapter.name);

  async sendMessage(payload: MessagePayload): Promise<void> {
    this.logger.log(`[Website Widget] Sending message to User ${payload.userId}`);
    // For a real website widget (e.g. via WebSocket), you would emit an event here.
    // For REST, the HTTP response itself usually carries the reply back.
    // We just return success.
  }

  async receiveMessage(data: any): Promise<void> {
    // Process incoming REST/WebSocket payload and route to Messaging module.
    // Handled directly by the Messaging module in this simple architecture.
  }
}
