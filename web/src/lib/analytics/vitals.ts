import * as Sentry from '@sentry/nextjs';
import { type NextWebVitalsMetric } from 'next/app';

export function reportWebVitals(metric: NextWebVitalsMetric) {
  // Report to Sentry
  Sentry.addBreadcrumb({
    category: 'web-vital',
    message: `${metric.name} = ${metric.value}`,
    level: 'info',
  });

  // Report to Vercel Analytics
  if (process.env.NEXT_PUBLIC_VERCEL_ANALYTICS) {
    const analyticsId = process.env.NEXT_PUBLIC_VERCEL_ANALYTICS_ID;
    if (analyticsId) {
      fetch(`/vitals`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          dsn: analyticsId,
          id: metric.id,
          page: window.location.pathname,
          href: window.location.href,
          event_name: metric.name,
          value: metric.value.toString(),
          speed: getConnectionSpeed(),
        }),
      });
    }
  }

  // Log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log('Web Vital:', metric.name, metric.value);
  }
}

function getConnectionSpeed() {
  if ('connection' in navigator) {
    // @ts-ignore
    const connection = navigator.connection;
    if (connection && connection.effectiveType) {
      return connection.effectiveType;
    }
  }
  return 'unknown';
}