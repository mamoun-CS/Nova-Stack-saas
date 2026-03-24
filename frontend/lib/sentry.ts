// Frontend Sentry configuration
// This file exports Sentry utilities for manual error capturing

import * as Sentry from '@sentry/nextjs';

/**
 * Capture an exception with optional additional context
 */
export function captureException(error: Error, context?: Record<string, unknown>): void {
  Sentry.captureException(error, {
    extra: context,
  });
}

/**
 * Capture a message with optional severity level
 */
export function captureMessage(
  message: string,
  level: Sentry.SeverityLevel = 'info'
): void {
  Sentry.captureMessage(message, level);
}

/**
 * Add user context to Sentry
 */
export function setUser(user: { id: string; email?: string; username?: string } | null): void {
  Sentry.setUser(user);
}

/**
 * Add custom tags to Sentry
 */
export function setTags(tags: Record<string, string>): void {
  Object.entries(tags).forEach(([key, value]) => {
    Sentry.setTag(key, value);
  });
}

/**
 * Add custom extra data to Sentry
 */
export function setExtra(key: string, value: unknown): void {
  Sentry.setExtra(key, value);
}

/**
 * Initialize Sentry performance monitoring
 * Call this in client-side code to start tracing
 */
export function startPerformance(transactionName: string): void {
  Sentry.startSpan({ name: transactionName }, () => {
    // Span automatically ends when callback completes
  });
}

/**
 * Custom error class for API errors
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
