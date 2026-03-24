export interface MessagePayload {
  agentId: string;
  channelId: string;
  userId: string;
  text: string;
  metadata?: Record<string, any>;
}

export interface ChannelAdapter {
  readonly type: string;
  
  /**
   * Send a message OUT to the channel (e.g., via webhook or API)
   */
  sendMessage(payload: MessagePayload): Promise<void>;

  /**
   * Handle an INCOMING message from the channel (e.g., matching a webhook payload)
   * This typically passes the data to the Messaging service.
   */
  receiveMessage(data: any): Promise<void>;
}
