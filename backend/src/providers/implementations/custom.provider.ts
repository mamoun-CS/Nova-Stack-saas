import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { AIProvider, AIResponse, MessageInput, Model } from '../interfaces/ai-provider.interface';

@Injectable()
export class CustomProvider implements AIProvider {
  readonly name = 'custom';
  private readonly logger = new Logger(CustomProvider.name);

  async sendMessage(input: MessageInput): Promise<AIResponse> {
    const baseUrl = input.config?.custom_api_url;
    const apiKey = input.config?.custom_api_key;

    if (!baseUrl) {
      throw new Error('Custom provider requires custom_api_url in config');
    }

    const messages = [];
    if (input.systemPrompt) messages.push({ role: 'system', content: input.systemPrompt });
    if (input.history?.length) messages.push(...input.history);
    messages.push({ role: 'user', content: input.userMessage });

    try {
      // Assuming OpenAI API compatibility format for custom endpoints
      const response = await axios.post(
        `${baseUrl}/chat/completions`,
        {
          model: input.model || 'default',
          messages,
          temperature: input.config?.temperature ?? 0.7,
        },
        {
          headers: {
            ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
            'Content-Type': 'application/json',
          },
        },
      );

      return {
        text: response.data.choices?.[0]?.message?.content || '',
        tokensUsed: response.data.usage?.total_tokens,
        model: input.model,
      };
    } catch (error) {
      this.logger.error('Custom API error', error?.response?.data || error.message);
      throw error;
    }
  }

  async fetchModels(): Promise<Model[]> {
    return [
      { id: 'custom-model', name: 'Custom User Model', provider: 'custom' }
    ];
  }
}
