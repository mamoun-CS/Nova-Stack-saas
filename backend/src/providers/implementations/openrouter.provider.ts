import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { AIProvider, AIResponse, MessageInput, Model } from '../interfaces/ai-provider.interface';

@Injectable()
export class OpenRouterProvider implements AIProvider {
  readonly name = 'openrouter';
  private readonly logger = new Logger(OpenRouterProvider.name);
  private readonly baseUrl = 'https://openrouter.ai/api/v1';

  private get apiKey(): string {
    return process.env.OPENROUTER_API_KEY || '';
  }

  async sendMessage(input: MessageInput): Promise<AIResponse> {
    const messages = [];

    if (input.systemPrompt) {
      messages.push({ role: 'system', content: input.systemPrompt });
    }

    if (input.history?.length) {
      messages.push(...input.history);
    }

    messages.push({ role: 'user', content: input.userMessage });

    const start = Date.now();
    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: input.model,
          messages,
          temperature: input.config?.temperature ?? 0.7,
          max_tokens: input.config?.max_tokens ?? 1024,
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://novastack.ai',
            'X-Title': 'Nova Stack',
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
      this.logger.error('OpenRouter API error', error?.response?.data || error.message);
      throw error;
    }
  }

  async fetchModels(): Promise<Model[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/models`, {
        headers: { Authorization: `Bearer ${this.apiKey}` },
      });

      return (response.data.data || []).map((m: any) => ({
        id: m.id,
        name: m.name || m.id,
        provider: 'openrouter',
        contextLength: m.context_length,
        metadata: {
          pricing: m.pricing,
          description: m.description,
        },
      }));
    } catch (error) {
      this.logger.error('Failed to fetch OpenRouter models', error.message);
      return [];
    }
  }
}
