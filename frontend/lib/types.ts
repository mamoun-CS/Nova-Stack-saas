// User and Auth Types
export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  avatarUrl?: string;
  role: string;
  twoFactorEnabled?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: User;
}

export interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface RegisterDto {
  email: string;
  password: string;
  name: string;
}

export interface RefreshTokenDto {
  refreshToken: string;
}

export interface UpdateProfileDto {
  name?: string;
  email?: string;
  phone?: string;
}

export interface UpdatePasswordDto {
  currentPassword: string;
  newPassword: string;
}

// Agent Types
export interface Agent {
  id: string;
  name: string;
  description: string;
  purpose: string;
  systemPrompt: string;
  provider: string;
  modelId: string;
  config: AgentConfig;
  token?: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgentConfig {
  temperature?: number;
  max_tokens?: number;
}

export interface CreateAgentDto {
  name: string;
  description: string;
  purpose: string;
  systemPrompt: string;
  provider: string;
  modelId: string;
  config?: AgentConfig;
}

export interface UpdateAgentDto extends Partial<CreateAgentDto> {}

// Provider and Model Types
export interface Provider {
  id: string;
  name: string;
  models: Model[];
}

export interface Model {
  id: string;
  name: string;
  provider: string;
}

// Channel Types
export interface Channel {
  id: string;
  type: ChannelType;
  name: string;
  config: ChannelConfig;
  enabled?: boolean;
  userId?: string;
  createdAt: string;
  updatedAt?: string;
}

export type ChannelType = 
  | 'website' 
  | 'telegram' 
  | 'whatsapp' 
  | 'messenger' 
  | 'instagram' 
  | 'twitter' 
  | 'linkedin' 
  | 'tiktok' 
  | 'snapchat' 
  | 'youtube' 
  | 'threads';

export interface ChannelConfig {
  [key: string]: string | number | boolean;
}

export interface CreateChannelDto {
  type: ChannelType;
  name: string;
  config: ChannelConfig;
  enabled?: boolean;
}

export interface UpdateChannelDto extends Partial<CreateChannelDto> {}

// Conversation and Message Types
export interface Conversation {
  id: string;
  channelId: string;
  channelType: ChannelType;
  externalId: string;
  userId: string;
  agentId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata?: MessageMetadata;
  createdAt: string;
}

export interface MessageMetadata {
  tokens?: number;
  latency?: number;
  model?: string;
}

export interface SendMessageDto {
  agentId: string;
  channelId: string;
  conversationId?: string;
  text: string;
  userId?: string;
}

export interface SendMessageResponse {
  message: Message;
  conversationId: string;
}
