import { Injectable, NotFoundException } from '@nestjs/common';
import { AIProvider } from './interfaces/ai-provider.interface';
import { OpenRouterProvider } from './implementations/openrouter.provider';
import { OpenAIProvider } from './implementations/openai.provider';
import { AnthropicProvider } from './implementations/anthropic.provider';
import { GeminiProvider } from './implementations/gemini.provider';
import { CustomProvider } from './implementations/custom.provider';

@Injectable()
export class ProvidersService {
  private readonly providers: Map<string, AIProvider> = new Map();

  constructor(
    private readonly openRouter: OpenRouterProvider,
    private readonly openAI: OpenAIProvider,
    private readonly anthropic: AnthropicProvider,
    private readonly gemini: GeminiProvider,
    private readonly custom: CustomProvider,
  ) {
    this.registerProvider(this.openRouter);
    this.registerProvider(this.openAI);
    this.registerProvider(this.anthropic);
    this.registerProvider(this.gemini);
    this.registerProvider(this.custom);
  }

  private registerProvider(provider: AIProvider) {
    this.providers.set(provider.name, provider);
  }

  getProvider(name: string): AIProvider {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new NotFoundException(`AI Provider '${name}' not found or not supported.`);
    }
    return provider;
  }

  getAllProviders(): string[] {
    return Array.from(this.providers.keys());
  }
}
