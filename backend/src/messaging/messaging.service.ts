import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { AgentsService } from '../agents/agents.service';
import { ChannelsService } from '../channels/channels.service';
import { ProvidersService } from '../providers/providers.service';
import { SendMessageDto } from './dto/messaging.dto';
import { MessageInput } from '../providers/interfaces/ai-provider.interface';

@Injectable()
export class MessagingService {
  private readonly logger = new Logger(MessagingService.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly agentsService: AgentsService,
    private readonly channelsService: ChannelsService,
    private readonly providersService: ProvidersService,
  ) {}

  async processMessage(userId: string, dto: SendMessageDto) {
    this.logger.log(`Processing message for agent: ${dto.agentId}`);

    // 1. Resolve Agent & Config
    const agent = await this.agentsService.findById(dto.agentId);
    
    // 2. Resolve Channel Adapter
    const channel = await this.channelsService.findById(dto.channelId);
    const adapter = this.channelsService.getAdapter(channel.type);

    // 3. Resolve AI Provider
    const provider = this.providersService.getProvider(agent.provider);

    // 4. Load Conversation History (last 10 messages)
    let conversation = await this.database.findConversationByAgentAndChannel(
      agent.id,
      channel.id,
      userId,
    );

    if (!conversation) {
      conversation = await this.database.createConversation(
        agent.id,
        channel.id,
        userId,
      );
    }

    const recentMessages = await this.database.findRecentMessages(conversation.id, 10);

    const history = recentMessages.flatMap((m: any) => [
      { role: 'user' as const, content: m.input_text },
      { role: 'assistant' as const, content: m.output_text },
    ]);

    // 5. Build AI Provider Input
    const input: MessageInput = {
      systemPrompt: agent.systemPrompt,
      userMessage: dto.text,
      history,
      model: agent.modelId,
      config: agent.config,
    };

    // 6. Call AI Provider
    const startTime = Date.now();
    let aiResponse;
    try {
      aiResponse = await provider.sendMessage(input);
    } catch (error: any) {
      this.logger.error(`AI Provider error: ${error.message}`);
      throw new BadRequestException(`AI flow failed: ${error.message}`);
    }
    const latencyMs = Date.now() - startTime;

    // 7. Save to Database
    const messageRecord = await this.database.createMessage({
      agentId: agent.id,
      channelId: channel.id,
      userId,
      conversationId: conversation.id,
      role: 'assistant',
      inputText: dto.text,
      outputText: aiResponse.text,
      tokensUsed: aiResponse.tokensUsed,
      latencyMs,
      metadata: {
        provider: provider.name,
        model: aiResponse.model,
        ...dto.metadata,
      },
    });

    // 8. Broadcast via Channel Adapter
    await adapter.sendMessage({
      agentId: agent.id,
      channelId: channel.id,
      userId,
      text: aiResponse.text,
      metadata: messageRecord.metadata,
    });

    return {
      message: this.mapMessage(messageRecord),
      conversationId: conversation.id,
    };
  }

  async getChatHistory(userId: string, conversationId: string) {
    // Verify conversation belongs to user
    const conversation = await this.database.findConversationById(conversationId);

    if (!conversation || conversation.userId !== userId) {
      throw new NotFoundException('Conversation not found or access denied');
    }

    const messages = await this.database.findMessagesByConversation(conversationId);

    return {
      conversation,
      messages,
    };
  }

  private mapMessage(message: any) {
    return {
      id: message.id,
      agentId: message.agent_id,
      channelId: message.channel_id,
      userId: message.user_id,
      conversationId: message.conversation_id,
      content: message.output_text || '',
      inputText: message.input_text,
      outputText: message.output_text,
      tokensUsed: message.tokens_used,
      latencyMs: message.latency_ms,
      metadata: typeof message.metadata === 'string' ? JSON.parse(message.metadata) : message.metadata,
      createdAt: message.created_at,
    };
  }
}
