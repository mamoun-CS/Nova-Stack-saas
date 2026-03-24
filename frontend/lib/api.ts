import axios, { AxiosError, AxiosRequestConfig } from 'axios';
import { 
  AuthResponse, 
  LoginDto, 
  RegisterDto, 
  UpdateProfileDto,
  UpdatePasswordDto,
  User,
  Agent, 
  CreateAgentDto, 
  UpdateAgentDto,
  Provider,
  Model,
  Channel,
  CreateChannelDto,
  UpdateChannelDto,
  Conversation,
  Message,
  SendMessageDto,
  SendMessageResponse
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests via interceptor (backup for explicit headers)
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('nova_token');
    console.log('[API Interceptor] Token from localStorage:', token ? token.substring(0, 20) + '...' : 'NOT FOUND');
    console.log('[API Interceptor] Token length:', token ? token.length : 0);
    if (token) {
      // Always set the Authorization header - don't rely on explicit headers
      config.headers['Authorization'] = `Bearer ${token}`;
      console.log('[API Interceptor] Added Authorization header:', config.headers['Authorization'].substring(0, 30) + '...');
    } else {
      console.warn('[API Interceptor] No token found in localStorage!');
    }
  }
  return config;
});

// Handle auth errors - don't auto-redirect, let components handle it
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // Only clear auth data if it's a 401, but don't redirect
    // Components should handle the redirect based on their own logic
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        // Clear the token but don't redirect - let the component decide
        // This prevents unwanted redirects after dashboard loads
        localStorage.removeItem('nova_token');
        localStorage.removeItem('nova_user');
        
        // Dispatch custom event so components can handle 401 if needed
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  login: async (data: LoginDto): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/login', data);
    return response.data;
  },

  register: async (data: RegisterDto): Promise<AuthResponse> => {
    const response = await api.post<AuthResponse>('/auth/register', data);
    return response.data;
  },

  getProfile: async () => {
    const response = await api.get('/auth/profile');
    return response.data;
  },
};

// Profile API
export interface ProfileResponse extends User {}

export const profileApi = {
  getProfile: async (): Promise<User> => {
    const response = await api.get<User>('/profile');
    return response.data;
  },

  updateProfile: async (data: Partial<UpdateProfileDto>): Promise<User> => {
    const response = await api.patch<User>('/profile', data);
    return response.data;
  },

  updatePassword: async (data: UpdatePasswordDto): Promise<{ message: string }> => {
    const response = await api.patch<{ message: string }>('/profile/password', data);
    return response.data;
  },

  updateAvatar: async (avatarUrl: string): Promise<User> => {
    const response = await api.patch<User>('/profile/avatar', { avatarUrl });
    return response.data;
  },
};

// Dashboard API
export interface DashboardStats {
  totalRuns: number;
  activeAgents: number;
  totalUsers: number;
  growthRate: number;
}

export interface DashboardAgent {
  id: string;
  name: string;
  description: string;
  status: 'ACTIVE' | 'INACTIVE' | 'DRAFT';
  provider: { name: string };
  model: { name: string };
  createdAt: string;
}

export interface DashboardOverview {
  stats: DashboardStats;
  recentAgents: DashboardAgent[];
}

export const dashboardApi = {
  getOverview: async (): Promise<DashboardOverview> => {
    const response = await api.get<DashboardOverview>('/dashboard/overview');
    return response.data;
  },
};

// Helper to get auth header for direct inclusion in requests
const getAuthHeader = (): string | null => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('nova_token');
    console.log('[getAuthHeader] Token:', token ? token.substring(0, 20) + '...' : 'NOT FOUND');
    console.log('[getAuthHeader] Token length:', token ? token.length : 0);
    return token;
  }
  console.log('[getAuthHeader] Not in browser context');
  return null;
};

// Agents API
export const agentsApi = {
  getAll: async (): Promise<Agent[]> => {
    // Token is added by interceptor - no need to manually add
    const response = await api.get<Agent[]>('/agents');
    return response.data;
  },

  getAllForTest: async (): Promise<Agent[]> => {
    const response = await api.get<Agent[]>('/agents/all-for-test');
    return response.data;
  },

  getById: async (id: string): Promise<Agent> => {
    const response = await api.get<Agent>(`/agents/${id}`);
    return response.data;
  },

  create: async (data: CreateAgentDto): Promise<Agent> => {
    const response = await api.post<Agent>('/agents', data);
    return response.data;
  },

  update: async (id: string, data: UpdateAgentDto): Promise<Agent> => {
    const response = await api.patch<Agent>(`/agents/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/agents/${id}`);
  },

  generateToken: async (id: string): Promise<{ token: string }> => {
    const response = await api.post<{ token: string }>(`/agents/${id}/generate-token`);
    return response.data;
  },
};

// Providers API
export const providersApi = {
  getAll: async (): Promise<Provider[]> => {
    // Token is added by interceptor - no need to manually add
    const response = await api.get<Provider[]>('/providers');
    return response.data;
  },

  getModels: async (provider: string): Promise<Model[]> => {
    const response = await api.get<Model[]>(`/models?provider=${provider}`);
    return response.data;
  },
};

// Channels API
export const channelsApi = {
  getAll: async (): Promise<Channel[]> => {
    const response = await api.get<Channel[]>('/channels');
    return response.data;
  },

  create: async (data: CreateChannelDto): Promise<Channel> => {
    const response = await api.post<Channel>('/channels', data);
    return response.data;
  },

  update: async (id: string, data: UpdateChannelDto): Promise<Channel> => {
    const response = await api.patch<Channel>(`/channels/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/channels/${id}`);
  },
};

// Conversations API
export const conversationsApi = {
  getAll: async (): Promise<Conversation[]> => {
    const response = await api.get<Conversation[]>('/conversations');
    return response.data;
  },

  getById: async (id: string): Promise<Conversation> => {
    const response = await api.get<Conversation>(`/conversations/${id}`);
    return response.data;
  },

  getMessages: async (conversationId: string): Promise<Message[]> => {
    const response = await api.get<Message[]>(`/conversations/${conversationId}/messages`);
    return response.data;
  },
};

// Messaging API
export const messagingApi = {
  send: async (data: SendMessageDto): Promise<SendMessageResponse> => {
    const response = await api.post<SendMessageResponse>('/messaging/send', data);
    return response.data;
  },
};

export default api;
