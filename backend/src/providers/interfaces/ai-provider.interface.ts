/**
 * Core interfaces for the multi-provider AI abstraction layer.
 * Every AI provider must implement AIProvider.
 */

export interface Model {
  id: string;
  name: string;
  provider: string;
  contextLength?: number;
  metadata?: Record<string, any>;
}

export interface MessageInput {
  systemPrompt?: string;
  userMessage: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  config?: {
    temperature?: number;
    max_tokens?: number;
    [key: string]: any;
  };
  model: string;
}

export interface AIResponse {
  text: string;
  tokensUsed?: number;
  model: string;
}

export interface AIProvider {
  readonly name: string;
  sendMessage(input: MessageInput): Promise<AIResponse>;
  fetchModels(): Promise<Model[]>;
}
