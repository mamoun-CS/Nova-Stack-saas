import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN || '',
  
  // Performance Monitoring
  tracesSampleRate: 1.0,
  
  // Session Replay
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
  
  // Environment
  environment: process.env.NODE_ENV,
  
  // Release tracking
  release: process.env.npm_package_version,
  
  // Integration options
  integrations: [
    Sentry.replayIntegration(),
    Sentry.browserTracingIntegration(),
  ],
  
  // Filter out common non-error events
  beforeSend(event, hint) {
    const error = hint.originalException;
    
    // Don't send network errors for non-API calls (they're expected)
    if (error && error.message && error.message.includes('Failed to fetch')) {
      return null;
    }
    
    return event;
  },
});
