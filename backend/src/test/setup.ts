/**
 * Test utilities and configuration
 * Provides helpers for testing
 */

/**
 * Test configuration constants
 */
export const TEST_CONFIG = {
  // Test user credentials
  testUser: {
    email: 'test@example.com',
    password: 'Test@123456',
    name: 'Test User',
  },
  
  // JWT test configuration
  jwt: {
    secret: 'BESTWEB',
    expiresIn: '7d',
  },
  
  // API endpoints
  api: {
    prefix: '/api',
    auth: '/api/auth',
    profile: '/api/profile',
    agents: '/api/agents',
  },
};

/**
 * Helper to generate random test data
 */
export function generateRandomEmail(): string {
  return `test_${Math.random().toString(36).substring(7)}@example.com`;
}

/**
 * Helper to generate UUID
 */
export function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Wait for a specified duration
 */
export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Create mock user object
 */
export function createMockUser(overrides = {}) {
  return {
    id: generateUUID(),
    email: 'test@example.com',
    name: 'Test User',
    password: 'hashed_password',
    avatar: null,
    emailVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

/**
 * Create mock JWT payload
 */
export function createMockJwtPayload(overrides = {}) {
  return {
    sub: generateUUID(),
    email: 'test@example.com',
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
    ...overrides,
  };
}
