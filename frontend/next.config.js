/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
};

// Sentry Next.js configuration
const withSentryConfig = require('@sentry/nextjs').withSentryConfig;

module.exports = withSentryConfig(nextConfig, {
  silent: true,
  org: 'novastack',
  project: 'nova-stack-frontend',
  widenClientFileUpload: true,
  hideSourceMaps: true,
  disableLogger: true,
});
