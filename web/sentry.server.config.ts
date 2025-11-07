// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  
  // Adjust this value in production, or use tracesSampleRate for refinement
  tracesSampleRate: 1.0,

  // Set to 'production' in production environments
  environment: process.env.NODE_ENV,

  // Performance Monitoring
  integrations: [
    new Sentry.Integrations.Http({ tracing: true }),
    new Sentry.Integrations.Prisma({ tracing: true }),
  ],

  // Enable HTTP parameter collection (optional)
  sendDefaultPii: true,

  // Adjust this to filter out some errors
  beforeSend(event) {
    // Don't send events for 404s
    if (event.request?.url && event.exception?.values?.[0]?.type === 'NotFound') {
      return null;
    }
    return event;
  },
});