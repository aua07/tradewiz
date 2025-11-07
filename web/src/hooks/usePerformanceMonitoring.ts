import { useEffect } from 'react';
import * as Sentry from '@sentry/nextjs';

interface CustomMetric {
  name: string;
  value: number;
  unit?: 'ms' | 'bytes' | 'count';
  tags?: Record<string, string>;
}

export function usePerformanceMonitoring(pageId: string) {
  useEffect(() => {
    // Create Performance Observer for key metrics
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        // Report to Sentry
        Sentry.addBreadcrumb({
          category: 'performance',
          message: `${entry.name}: ${entry.duration}ms`,
          level: 'info',
        });

        // Report to custom metrics API
        trackCustomMetric({
          name: entry.name,
          value: entry.duration,
          unit: 'ms',
          tags: {
            pageId,
            entryType: entry.entryType,
          },
        });
      });
    });

    // Observe various performance entry types
    observer.observe({
      entryTypes: ['paint', 'largest-contentful-paint', 'layout-shift'],
    });

    // Track memory usage if available
    if ('memory' in performance) {
      const trackMemory = () => {
        const memory = (performance as any).memory;
        if (memory) {
          trackCustomMetric({
            name: 'heap-size',
            value: memory.usedJSHeapSize,
            unit: 'bytes',
            tags: { pageId },
          });
        }
      };

      // Track memory every 30 seconds
      const memoryInterval = setInterval(trackMemory, 30000);
      trackMemory(); // Initial tracking

      return () => {
        clearInterval(memoryInterval);
        observer.disconnect();
      };
    }

    return () => observer.disconnect();
  }, [pageId]);

  // Track page load timing
  useEffect(() => {
    window.addEventListener('load', () => {
      const timing = performance.timing;
      const pageLoadTime = timing.loadEventEnd - timing.navigationStart;

      trackCustomMetric({
        name: 'page-load-time',
        value: pageLoadTime,
        unit: 'ms',
        tags: { pageId },
      });
    });
  }, [pageId]);
}

// Track custom metrics
async function trackCustomMetric(metric: CustomMetric) {
  try {
    // Send to API endpoint
    await fetch('/api/metrics', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(metric),
    });

    // Report to Sentry for monitoring
    Sentry.addBreadcrumb({
      category: 'metric',
      message: `${metric.name}: ${metric.value}${metric.unit || ''}`,
      level: 'info',
    });

    // Log in development
    if (process.env.NODE_ENV === 'development') {
      console.log('Custom Metric:', metric);
    }
  } catch (error) {
    console.error('Failed to track metric:', error);
    Sentry.captureException(error);
  }
}