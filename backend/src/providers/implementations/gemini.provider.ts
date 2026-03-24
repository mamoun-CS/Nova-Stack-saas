import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { AIProvider, AIResponse, MessageInput, Model } from '../interfaces/ai-provider.interface';

@Injectable()
export class GeminiProvider implements AIProvider {
  readonly name = 'gemini';
  private readonly logger = new Logger(GeminiProvider.name);
  private readonly baseUrl = 'https://generativelanguage.googleapis.com/v1beta';

  private get apiKey(): string {
    return process.env.GEMINI_API_KEY || '';
  }

  async sendMessage(input: MessageInput): Promise<AIResponse> {
    const contents = [];
    if (input.history?.length) {
      contents.push(...input.history.map(m => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      })));
    }
    contents.push({ role: 'user', parts: [{ text: input.userMessage }] });

    const payload: any = { contents };
    if (input.systemPrompt) {
      payload.systemInstruction = { parts: [{ text: input.systemPrompt }] };
    }
    
    if (input.config?.temperature !== undefined || input.config?.max_tokens !== undefined) {
      payload.generationConfig = {
        temperature: input.config?.temperature,
        maxOutputTokens: input.config?.max_tokens,
      };
    }

    try {
      const model = input.model || 'gemini-1.5-pro';
      const response = await axios.post(
        `${this.baseUrl}/models/${model}:generateContent?key=${this.apiKey}`,
        payload,
        { headers: { 'Content-Type': 'application/json' } }
      );

      const text = response.data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      return {
        text,
        tokensUsed: response.data.usageMetadata?.totalTokenCount,
        model: input.model,
      };
    } catch (error) {
      this.logger.error('Gemini API error', error?.response?.data || error.message);
      throw error;
    }
  }

  async fetchModels(): Promise<Model[]> {
    try {
      const response = await axios.get(`${this.baseUrl}/models?key=${this.apiKey}`);
      return (response.data.models || [])
        .filter((m: any) => m.supportedGenerationMethods.includes('generateContent'))
        .map((m: any) => ({
          id: m.name.replace('models/', ''),
          name: m.displayName || m.name.replace('models/', ''),
          provider: 'gemini',
          metadata: { version: m.version },
        }));
    } catch (error) {
      this.logger.error('Failed to fetch Gemini models', error.message);
      return [
        { id: 'gemini-1.5-pro', name: 'Gemini 1.5 Pro', provider: 'gemini' },
        { id: 'gemini-1.5-flash', name: 'Gemini 1.5 Flash', provider: 'gemini' },
      ];
    }
  }
}
