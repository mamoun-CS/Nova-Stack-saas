import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { AIProvider, AIResponse, MessageInput, Model } from '../interfaces/ai-provider.interface';

@Injectable()
export class OpenAIProvider implements AIProvider {
  readonly name = 'openai';
  private readonly logger = new Logger(OpenAIProvider.name);
  private readonly baseUrl = 'https://api.openai.com/v1';

  private get apiKey(): string {
    return process.env.OPENAI_API_KEY || '';
  }

  async sendMessage(input: MessageInput): Promise<AIResponse> {
    const messages = [];
    if (input.systemPrompt) messages.push({ role: 'system', content: input.systemPrompt });
    if (input.history?.length) messages.push(...input.history);
    messages.push({ role: 'user', content: input.userMessage });

    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: input.model || 'gpt-4o',
          messages,
          temperature: input.config?.temperature ?? 0.7,
          max_tokens: input.config?.max_tokens ?? 1024,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const choice = response.data.choices?.[0];
      return {
        text: choice?.message?.content || '',
        tokensUsed: response.data.usage?.total_tokens,
        model: input.model,
      };
    } catch (error) {
      this.logger.error('OpenAI API error', error?.response?.data || error.message);
      throw error;
    }
  }

  async fetchModels(): Promise<Model[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      });

      const chatModels = ['gpt-4o', 'gpt-4-turbo', 'gpt-4', 'gpt-3.5-turbo'];
      return (response.data.data || [])
        .filter((m: any) => chatModels.some((cm) => m.id.startsWith(cm)))
        .map((m: any) => ({
          id: m.id,
          name: m.id,
          provider: 'openai',
          metadata: {},
        }));
    } catch (error) {
      this.logger.error('Failed to fetch OpenAI models', error.message);
      return [
        { id: 'gpt-4o', name: 'GPT-4o', provider: 'openai' },
        { id: 'gpt-4-turbo', name: 'GPT-4 Turbo', provider: 'openai' },
        { id: 'gpt-3.5-turbo', name: 'GPT-3.5 Turbo', provider: 'openai' },
      ];
    }
  }
}
