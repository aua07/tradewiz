// This file configures the initialization of Sentry on the client.
// The config you add here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Adjust this value in production, or use tracesSampleRate for refinement
  tracesSampleRate: 1.0,

  // Performance Monitoring
  integrations: [
    new Sentry.Integrations.BrowserTracing({
      // Set sampling rate for performance monitoring
      tracePropagationTargets: ['localhost', /^https:\/\/[^/]+\.tradewiz\.org/],
    }),
    new Sentry.Integrations.Feedback({
      // Enable user feedback for errors
      buttonText: 'Report feedback',
    }),
  ],

  // Session Replay for error reproduction (optional)
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,
});