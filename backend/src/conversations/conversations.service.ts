import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class ConversationsService {
  private readonly logger = new Logger(ConversationsService.name);

  constructor(private readonly database: DatabaseService) {}

  async findById(id: string) {
    const conversation = await this.database.findConversationById(id);
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }
    return conversation;
  }

  async findByUser(userId: string) {
    return this.database.findConversationsByUser(userId);
  }

  async getMessages(conversationId: string) {
    // First verify conversation exists
    const conversation = await this.database.findConversationById(conversationId);
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    return this.database.findMessagesByConversation(conversationId);
  }
}
