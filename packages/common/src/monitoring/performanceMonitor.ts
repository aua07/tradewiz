import { WebVitalsMetric } from './types';

class PerformanceMonitor {
  private metrics: Map<string, number[]>;
  private observers: Map<string, PerformanceObserver>;
  private customMetrics: Map<string, any[]>;

  constructor() {
    this.metrics = new Map();
    this.observers = new Map();
    this.customMetrics = new Map();
    this.initializeWebVitals();
    this.initializePerformanceObservers();
  }

  private initializeWebVitals(): void {
    // Initialize Core Web Vitals monitoring
    import('web-vitals').then(({ onCLS, onFID, onLCP, onTTFB, onFCP }) => {
      onCLS(this.handleWebVital);
      onFID(this.handleWebVital);
      onLCP(this.handleWebVital);
      onTTFB(this.handleWebVital);
      onFCP(this.handleWebVital);
    });
  }

  private handleWebVital = (metric: WebVitalsMetric): void => {
    const metricValues = this.metrics.get(metric.name) || [];
    metricValues.push(metric.value);
    this.metrics.set(metric.name, metricValues);
    this.reportMetric(metric);
  };

  private initializePerformanceObservers(): void {
    // Resource timing
    if (PerformanceObserver.supportedEntryTypes.includes('resource')) {
      const resourceObserver = new PerformanceObserver(this.handleResourceTiming);
      resourceObserver.observe({ entryTypes: ['resource'] });
      this.observers.set('resource', resourceObserver);
    }

    // Long tasks
    if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
      const longTaskObserver = new PerformanceObserver(this.handleLongTask);
      longTaskObserver.observe({ entryTypes: ['longtask'] });
      this.observers.set('longtask', longTaskObserver);
    }

    // Navigation timing
    if (PerformanceObserver.supportedEntryTypes.includes('navigation')) {
      const navigationObserver = new PerformanceObserver(this.handleNavigation);
      navigationObserver.observe({ entryTypes: ['navigation'] });
      this.observers.set('navigation', navigationObserver);
    }

    // Paint timing
    if (PerformanceObserver.supportedEntryTypes.includes('paint')) {
      const paintObserver = new PerformanceObserver(this.handlePaint);
      paintObserver.observe({ entryTypes: ['paint'] });
      this.observers.set('paint', paintObserver);
    }
  }

  private handleResourceTiming = (list: PerformanceObserverEntryList): void => {
    const entries = list.getEntries();
    entries.forEach(entry => {
      const resourceMetric = {
        name: entry.name,
        type: entry.entryType,
        startTime: entry.startTime,
        duration: entry.duration,
        transferSize: (entry as PerformanceResourceTiming).transferSize,
        decodedBodySize: (entry as PerformanceResourceTiming).decodedBodySize,
      };
      this.recordCustomMetric('resource', resourceMetric);
    });
  };

  private handleLongTask = (list: PerformanceObserverEntryList): void => {
    const entries = list.getEntries();
    entries.forEach(entry => {
      this.recordCustomMetric('longtask', {
        duration: entry.duration,
        startTime: entry.startTime,
      });
    });
  };

  private handleNavigation = (list: PerformanceObserverEntryList): void => {
    const entries = list.getEntries();
    entries.forEach(entry => {
      const navEntry = entry as PerformanceNavigationTiming;
      const navigationMetric = {
        dnsTime: navEntry.domainLookupEnd - navEntry.domainLookupStart,
        tcpTime: navEntry.connectEnd - navEntry.connectStart,
        ttfb: navEntry.responseStart - navEntry.requestStart,
        domLoad: navEntry.domContentLoadedEventEnd - navEntry.navigationStart,
        windowLoad: navEntry.loadEventEnd - navEntry.navigationStart,
      };
      this.recordCustomMetric('navigation', navigationMetric);
    });
  };

  private handlePaint = (list: PerformanceObserverEntryList): void => {
    const entries = list.getEntries();
    entries.forEach(entry => {
      this.recordCustomMetric('paint', {
        name: entry.name,
        startTime: entry.startTime,
      });
    });
  };

  public recordCustomMetric(name: string, value: any): void {
    const metrics = this.customMetrics.get(name) || [];
    metrics.push({
      value,
      timestamp: Date.now(),
    });
    this.customMetrics.set(name, metrics);
    this.reportCustomMetric(name, value);
  }

  public getMetricsSummary(): Record<string, any> {
    const summary: Record<string, any> = {};

    // Web Vitals summary
    this.metrics.forEach((values, metric) => {
      summary[metric] = {
        average: this.calculateAverage(values),
        median: this.calculateMedian(values),
        p95: this.calculatePercentile(values, 95),
        latest: values[values.length - 1],
      };
    });

    // Custom metrics summary
    this.customMetrics.forEach((values, metric) => {
      summary[`custom_${metric}`] = {
        count: values.length,
        latest: values[values.length - 1],
      };
    });

    return summary;
  }

  public async analyzeCacheEffectiveness(): Promise<Record<string, number>> {
    const resources = performance.getEntriesByType('resource');
    let totalRequests = 0;
    let cachedRequests = 0;

    resources.forEach(entry => {
      const resource = entry as PerformanceResourceTiming;
      totalRequests++;
      if (resource.transferSize === 0 && resource.decodedBodySize > 0) {
        cachedRequests++;
      }
    });

    return {
      totalRequests,
      cachedRequests,
      cacheHitRate: (cachedRequests / totalRequests) * 100,
    };
  }

  private calculateAverage(values: number[]): number {
    return values.reduce((a, b) => a + b, 0) / values.length;
  }

  private calculateMedian(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[middle - 1] + sorted[middle]) / 2
      : sorted[middle];
  }

  private calculatePercentile(values: number[], percentile: number): number {
    const sorted = [...values].sort((a, b) => a - b);
    const index = Math.ceil((percentile / 100) * sorted.length) - 1;
    return sorted[index];
  }

  private async reportMetric(metric: WebVitalsMetric): Promise<void> {
    try {
      await fetch('/api/metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: metric.name,
          value: metric.value,
          id: metric.id,
          timestamp: Date.now(),
        }),
      });
    } catch (error) {
      console.error('Failed to report metric:', error);
    }
  }

  private async reportCustomMetric(name: string, value: any): Promise<void> {
    try {
      await fetch('/api/metrics/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          value,
          timestamp: Date.now(),
        }),
      });
    } catch (error) {
      console.error('Failed to report custom metric:', error);
    }
  }

  public destroy(): void {
    this.observers.forEach(observer => observer.disconnect());
    this.observers.clear();
    this.metrics.clear();
    this.customMetrics.clear();
  }
}

export const performanceMonitor = new PerformanceMonitor();