import { useEffect, useState } from 'react';
import { Chart } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

// Web Vitals thresholds
const THRESHOLDS = {
  LCP: 2500, // Largest Contentful Paint (ms)
  FID: 100,  // First Input Delay (ms)
  CLS: 0.1,  // Cumulative Layout Shift
  FCP: 1800, // First Contentful Paint (ms)
  TTFB: 800  // Time to First Byte (ms)
};

export function PerformanceMonitor() {
  const [metrics, setMetrics] = useState({
    webVitals: {
      lcp: 0,
      fid: 0,
      cls: 0,
      fcp: 0,
      ttfb: 0
    },
    analysisPerformance: {
      avgDuration: 0,
      p95Duration: 0,
      successRate: 100,
      history: []
    },
    resourceTiming: {
      domComplete: 0,
      loadEventEnd: 0,
      history: []
    }
  });

  useEffect(() => {
    // Report Web Vitals metrics
    import('web-vitals').then(({ onCLS, onFCP, onFID, onLCP, onTTFB }) => {
      onCLS(metric => updateWebVitals('cls', metric.value));
      onFCP(metric => updateWebVitals('fcp', metric.value));
      onFID(metric => updateWebVitals('fid', metric.value));
      onLCP(metric => updateWebVitals('lcp', metric.value));
      onTTFB(metric => updateWebVitals('ttfb', metric.value));
    });

    // Fetch performance metrics periodically
    const fetchMetrics = async () => {
      try {
        const response = await fetch('/api/monitoring/performance');
        if (response.ok) {
          const data = await response.json();
          setMetrics(prev => ({
            ...prev,
            analysisPerformance: {
              ...data.analysisPerformance,
              history: [...prev.analysisPerformance.history, data.analysisPerformance].slice(-30)
            },
            resourceTiming: {
              ...data.resourceTiming,
              history: [...prev.resourceTiming.history, data.resourceTiming].slice(-30)
            }
          }));
        }
      } catch (error) {
        console.error('Failed to fetch performance metrics:', error);
      }
    };

    fetchMetrics();
    const interval = setInterval(fetchMetrics, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const updateWebVitals = (metric, value) => {
    setMetrics(prev => ({
      ...prev,
      webVitals: {
        ...prev.webVitals,
        [metric]: value
      }
    }));
  };

  const getStatusColor = (metric, value) => {
    const threshold = THRESHOLDS[metric.toUpperCase()];
    if (!threshold) return 'text-gray-600';
    return value <= threshold ? 'text-green-600' : 'text-red-600';
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true
      }
    }
  };

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-xl font-bold mb-4">Performance Monitoring</h2>

      {/* Web Vitals */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-4">Web Vitals</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center">
            <div className={`text-2xl font-bold ${getStatusColor('lcp', metrics.webVitals.lcp)}`}>
              {metrics.webVitals.lcp.toFixed(1)}ms
            </div>
            <div className="text-sm text-gray-500">LCP</div>
          </div>
          <div className="text-center">
            <div className={`text-2xl font-bold ${getStatusColor('fid', metrics.webVitals.fid)}`}>
              {metrics.webVitals.fid.toFixed(1)}ms
            </div>
            <div className="text-sm text-gray-500">FID</div>
          </div>
          <div className="text-center">
            <div className={`text-2xl font-bold ${getStatusColor('cls', metrics.webVitals.cls)}`}>
              {metrics.webVitals.cls.toFixed(3)}
            </div>
            <div className="text-sm text-gray-500">CLS</div>
          </div>
          <div className="text-center">
            <div className={`text-2xl font-bold ${getStatusColor('fcp', metrics.webVitals.fcp)}`}>
              {metrics.webVitals.fcp.toFixed(1)}ms
            </div>
            <div className="text-sm text-gray-500">FCP</div>
          </div>
          <div className="text-center">
            <div className={`text-2xl font-bold ${getStatusColor('ttfb', metrics.webVitals.ttfb)}`}>
              {metrics.webVitals.ttfb.toFixed(1)}ms
            </div>
            <div className="text-sm text-gray-500">TTFB</div>
          </div>
        </div>
      </div>

      {/* Analysis Performance */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-2">Analysis Performance</h3>
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <span className="text-gray-500">Avg Duration:</span>
            <span className="ml-2 font-bold">{metrics.analysisPerformance.avgDuration.toFixed(1)}ms</span>
          </div>
          <div>
            <span className="text-gray-500">P95 Duration:</span>
            <span className="ml-2 font-bold">{metrics.analysisPerformance.p95Duration.toFixed(1)}ms</span>
          </div>
          <div>
            <span className="text-gray-500">Success Rate:</span>
            <span className="ml-2 font-bold">{metrics.analysisPerformance.successRate.toFixed(1)}%</span>
          </div>
        </div>
        <div className="h-48">
          <Chart
            type="line"
            options={chartOptions}
            data={{
              labels: metrics.analysisPerformance.history.map((_, i) => i),
              datasets: [{
                label: 'Average Duration (ms)',
                data: metrics.analysisPerformance.history.map(h => h.avgDuration),
                borderColor: 'rgb(75, 192, 192)',
                tension: 0.1
              }]
            }}
          />
        </div>
      </div>

      {/* Resource Timing */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-2">Resource Timing</h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <span className="text-gray-500">DOM Complete:</span>
            <span className="ml-2 font-bold">{metrics.resourceTiming.domComplete}ms</span>
          </div>
          <div>
            <span className="text-gray-500">Load Complete:</span>
            <span className="ml-2 font-bold">{metrics.resourceTiming.loadEventEnd}ms</span>
          </div>
        </div>
        <div className="h-48">
          <Chart
            type="line"
            options={chartOptions}
            data={{
              labels: metrics.resourceTiming.history.map((_, i) => i),
              datasets: [{
                label: 'Page Load Time (ms)',
                data: metrics.resourceTiming.history.map(h => h.loadEventEnd),
                borderColor: 'rgb(153, 102, 255)',
                tension: 0.1
              }]
            }}
          />
        </div>
      </div>
    </div>
  );
}