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
  SendMessageResponse,
  RefreshTokenResponse,
  RefreshTokenDto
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

// Track if a token refresh is in progress to prevent multiple simultaneous requests
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: Error | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Handle auth errors - attempt token refresh on 401
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
    
    // Only handle 401 errors
    if (error.response?.status !== 401) {
      return Promise.reject(error);
    }
    
    // If we've already tried to refresh, don't try again
    if (originalRequest._retry) {
      // Clear auth data and redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('nova_token');
        localStorage.removeItem('nova_refresh_token');
        localStorage.removeItem('nova_user');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
    
    // Get the refresh token
    const refreshToken = typeof window !== 'undefined' 
      ? localStorage.getItem('nova_refresh_token') 
      : null;
    
    if (!refreshToken) {
      // No refresh token, redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('nova_token');
        localStorage.removeItem('nova_user');
        window.location.href = '/login';
      }
      return Promise.reject(error);
    }
    
    // If a refresh is already in progress, queue this request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers!['Authorization'] = `Bearer ${token}`;
        return api(originalRequest);
      }).catch((err) => {
        return Promise.reject(err);
      });
    }
    
    // Mark the original request as retried
    originalRequest._retry = true;
    isRefreshing = true;
    
    try {
      console.log('[API Interceptor] Attempting token refresh...');
      const response = await api.post<RefreshTokenResponse>('/auth/refresh', {
        refreshToken,
      });
      
      const { accessToken, refreshToken: newRefreshToken } = response.data;
      
      console.log('[API Interceptor] Token refresh successful');
      
      // Update stored tokens
      if (typeof window !== 'undefined') {
        localStorage.setItem('nova_token', accessToken);
        localStorage.setItem('nova_refresh_token', newRefreshToken);
      }
      
      // Update the authorization header
      originalRequest.headers!['Authorization'] = `Bearer ${accessToken}`;
      
      // Process queued requests
      processQueue(null, accessToken);
      
      // Retry the original request
      return api(originalRequest);
    } catch (refreshError) {
      console.error('[API Interceptor] Token refresh failed:', refreshError);
      
      // Process queued requests with error
      processQueue(refreshError as Error, null);
      
      // Clear auth data and redirect to login
      if (typeof window !== 'undefined') {
        localStorage.removeItem('nova_token');
        localStorage.removeItem('nova_refresh_token');
        localStorage.removeItem('nova_user');
        window.location.href = '/login';
      }
      
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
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

  refreshToken: async (refreshToken: string): Promise<RefreshTokenResponse> => {
    const response = await api.post<RefreshTokenResponse>('/auth/refresh', { refreshToken });
    return response.data;
  },

  logout: async (): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/logout');
    return response.data;
  },

  // Email verification
  verifyEmail: async (token: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/verify-email', { token });
    return response.data;
  },

  resendVerification: async (email: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/resend-verification', { email });
    return response.data;
  },

  // Password reset
  forgotPassword: async (email: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/forgot-password', { email });
    return response.data;
  },

  resetPassword: async (token: string, newPassword: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/auth/reset-password', { token, newPassword });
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

// API Keys Types
export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  permissions: string[];
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface CreateApiKeyDto {
  name: string;
  permissions: string[];
  expiresAt?: string;
}

export interface UpdateApiKeyDto {
  name?: string;
  permissions?: string[];
}

export const apiKeysApi = {
  getAll: async (): Promise<ApiKey[]> => {
    const response = await api.get<ApiKey[]>('/api-keys');
    return response.data;
  },

  getById: async (id: string): Promise<ApiKey> => {
    const response = await api.get<ApiKey>(`/api-keys/${id}`);
    return response.data;
  },

  create: async (data: CreateApiKeyDto): Promise<{ key: string; apiKey: ApiKey }> => {
    const response = await api.post<{ key: string; apiKey: ApiKey }>('/api-keys', data);
    return response.data;
  },

  update: async (id: string, data: UpdateApiKeyDto): Promise<ApiKey> => {
    const response = await api.patch<ApiKey>(`/api-keys/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/api-keys/${id}`);
  },

  getPermissions: async (): Promise<string[]> => {
    const response = await api.get<string[]>('/api-keys/permissions/list');
    return response.data;
  },
};

// Webhooks Types
export interface Webhook {
  id: string;
  url: string;
  events: string[];
  secret: string;
  active: boolean;
  createdAt: string;
  lastTriggeredAt: string | null;
}

export interface CreateWebhookDto {
  url: string;
  events: string[];
}

export interface UpdateWebhookDto {
  url?: string;
  events?: string[];
  active?: boolean;
}

export const webhooksApi = {
  getAll: async (): Promise<Webhook[]> => {
    const response = await api.get<Webhook[]>('/webhooks');
    return response.data;
  },

  create: async (data: CreateWebhookDto): Promise<Webhook> => {
    const response = await api.post<Webhook>('/webhooks', data);
    return response.data;
  },

  update: async (id: string, data: UpdateWebhookDto): Promise<Webhook> => {
    const response = await api.patch<Webhook>(`/webhooks/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/webhooks/${id}`);
  },

  test: async (id: string): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>(`/webhooks/${id}/test`);
    return response.data;
  },
};

// Billing Types
export interface Plan {
  id: string;
  name: string;
  price: number;
  interval: string;
  features: Record<string, any>;
  limits: Record<string, any>;
}

export interface Subscription {
  id: string;
  planId: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
}

export interface Invoice {
  id: string;
  stripeInvoiceId: string;
  amount: number;
  status: string;
  pdfUrl: string;
  createdAt: string;
}

export interface Usage {
  agentId: string;
  date: string;
  messagesCount: number;
  tokensUsed: number;
}

export const billingApi = {
  getPlans: async (): Promise<Plan[]> => {
    const response = await api.get<Plan[]>('/billing/plans');
    return response.data;
  },

  getSubscription: async (): Promise<Subscription | null> => {
    const response = await api.get<Subscription | null>('/billing/subscription');
    return response.data;
  },

  createCheckoutSession: async (priceId: string): Promise<{ sessionId: string; url: string }> => {
    const response = await api.post<{ sessionId: string; url: string }>('/billing/create-checkout-session', { priceId });
    return response.data;
  },

  createPortalSession: async (): Promise<{ url: string }> => {
    const response = await api.post<{ url: string }>('/billing/create-portal-session');
    return response.data;
  },

  cancelSubscription: async (): Promise<{ message: string }> => {
    const response = await api.post<{ message: string }>('/billing/cancel-subscription');
    return response.data;
  },

  getInvoices: async (): Promise<Invoice[]> => {
    const response = await api.get<Invoice[]>('/billing/invoices');
    return response.data;
  },

  getUsage: async (): Promise<Usage[]> => {
    const response = await api.get<Usage[]>('/billing/usage');
    return response.data;
  },

  getLimits: async (type: string): Promise<Record<string, any>> => {
    const response = await api.get<Record<string, any>>(`/billing/limits/${type}`);
    return response.data;
  },
};

// Analytics Types
export interface AnalyticsData {
  totalMessages: number;
  averageResponseTime: number;
  tokenUsage: number;
  errorRate: number;
  topQueries: Array<{ query: string; count: number }>;
  messagesOverTime: Array<{ date: string; count: number }>;
  responseTimeOverTime: Array<{ date: string; avgTime: number }>;
}

export const analyticsApi = {
  getAnalytics: async (agentId?: string, period?: string): Promise<AnalyticsData> => {
    const params = new URLSearchParams();
    if (agentId) params.append('agentId', agentId);
    if (period) params.append('period', period);
    const response = await api.get<AnalyticsData>(`/analytics?${params.toString()}`);
    return response.data;
  },

  getUserAnalytics: async (period?: string): Promise<AnalyticsData> => {
    const params = new URLSearchParams();
    if (period) params.append('period', period);
    const response = await api.get<AnalyticsData>(`/analytics/user?${params.toString()}`);
    return response.data;
  },
};

// Audit Logs Types
export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues: Record<string, any> | null;
  newValues: Record<string, any> | null;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
}

export const auditLogsApi = {
  getAll: async (filters?: { action?: string; entityType?: string; startDate?: string; endDate?: string }): Promise<AuditLog[]> => {
    const params = new URLSearchParams();
    if (filters?.action) params.append('action', filters.action);
    if (filters?.entityType) params.append('entityType', filters.entityType);
    if (filters?.startDate) params.append('startDate', filters.startDate);
    if (filters?.endDate) params.append('endDate', filters.endDate);
    const response = await api.get<AuditLog[]>(`/audit-logs?${params.toString()}`);
    return response.data;
  },
};

export default api;
