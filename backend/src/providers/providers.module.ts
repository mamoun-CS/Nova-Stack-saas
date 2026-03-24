import { Module } from '@nestjs/common';
import { ProvidersService } from './providers.service';
import { ProvidersController } from './providers.controller';
import { OpenRouterProvider } from './implementations/openrouter.provider';
import { OpenAIProvider } from './implementations/openai.provider';
import { AnthropicProvider } from './implementations/anthropic.provider';
import { GeminiProvider } from './implementations/gemini.provider';
import { CustomProvider } from './implementations/custom.provider';

@Module({
  controllers: [ProvidersController],
  providers: [
    ProvidersService,
    OpenRouterProvider,
    OpenAIProvider,
    AnthropicProvider,
    GeminiProvider,
    CustomProvider,
  ],
  exports: [ProvidersService],
})
export class ProvidersModule {}
