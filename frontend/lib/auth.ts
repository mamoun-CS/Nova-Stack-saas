'use client';

import { User } from './types';

const TOKEN_KEY = 'nova_token';
const USER_KEY = 'nova_user';

export const auth = {
  getToken: (): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken: (token: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(TOKEN_KEY, token);
  },

  removeToken: (): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(TOKEN_KEY);
  },

  getUser: (): User | null => {
    if (typeof window === 'undefined') return null;
    const userStr = localStorage.getItem(USER_KEY);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  },

  setUser: (user: User): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  removeUser: (): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(USER_KEY);
  },

  isAuthenticated: (): boolean => {
    return !!auth.getToken();
  },

  logout: (): void => {
    auth.removeToken();
    auth.removeUser();
    if (typeof window !== 'undefined') {
      window.location.href = '/login';
    }
  },

  login: (token: string, user: User): void => {
    console.log('[auth.login] Storing token, length:', token.length);
    console.log('[auth.login] Token preview:', token.substring(0, 20) + '...');
    console.log('[auth.login] Token full:', token);
    auth.setToken(token);
    auth.setUser(user);
    
    // Verify storage
    const storedToken = localStorage.getItem(TOKEN_KEY);
    console.log('[auth.login] Token stored successfully:', !!storedToken);
    console.log('[auth.login] Stored token matches:', storedToken === token);
    if (storedToken) {
      console.log('[auth.login] Stored token value:', storedToken.substring(0, 20) + '...');
    }
  },
};

export default auth;
