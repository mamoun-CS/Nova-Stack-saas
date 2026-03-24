import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { AIProvider, AIResponse, MessageInput, Model } from '../interfaces/ai-provider.interface';

@Injectable()
export class AnthropicProvider implements AIProvider {
  readonly name = 'anthropic';
  private readonly logger = new Logger(AnthropicProvider.name);
  private readonly baseUrl = 'https://api.anthropic.com/v1';

  private get apiKey(): string {
    return process.env.ANTHROPIC_API_KEY || '';
  }

  async sendMessage(input: MessageInput): Promise<AIResponse> {
    const messages = [];
    if (input.history?.length) {
      messages.push(...input.history.map(m => ({ 
        role: m.role === 'assistant' ? 'assistant' : 'user', 
        content: m.content 
      })));
    }
    messages.push({ role: 'user', content: input.userMessage });

    try {
      const response = await axios.post(
        `${this.baseUrl}/messages`,
        {
          model: input.model || 'claude-3-5-sonnet-20240620',
          system: input.systemPrompt,
          messages,
          max_tokens: input.config?.max_tokens ?? 1024,
          temperature: input.config?.temperature ?? 0.7,
        },
        {
          headers: {
            'x-api-key': this.apiKey,
            'anthropic-version': '2023-06-01',
            'Content-Type': 'application/json',
          },
        },
      );

      return {
        text: response.data.content?.[0]?.text || '',
        tokensUsed: response.data.usage?.input_tokens + response.data.usage?.output_tokens,
        model: input.model,
      };
    } catch (error) {
      this.logger.error('Anthropic API error', error?.response?.data || error.message);
      throw error;
    }
  }

  async fetchModels(): Promise<Model[]> {
    // Anthropic doesn't have a dynamic models endpoint like OpenAI, so we hardcode the current ones
    return [
      { id: 'claude-3-5-sonnet-20240620', name: 'Claude 3.5 Sonnet', provider: 'anthropic' },
      { id: 'claude-3-opus-20240229', name: 'Claude 3 Opus', provider: 'anthropic' },
      { id: 'claude-3-haiku-20240307', name: 'Claude 3 Haiku', provider: 'anthropic' },
    ];
  }
}
