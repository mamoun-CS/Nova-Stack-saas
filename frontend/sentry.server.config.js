import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN || '',
  
  // Performance Monitoring
  tracesSampleRate: 1.0,
  
  // Environment
  environment: process.env.NODE_ENV,
  
  // Release tracking
  release: process.env.npm_package_version,
  
  // Filter common errors
  beforeSend(event, hint) {
    const error = hint.originalException;
    
    // Don't send timeout errors for SSG pages
    if (error && error.message && error.message.includes('SSG')) {
      return null;
    }
    
    return event;
  },
});
