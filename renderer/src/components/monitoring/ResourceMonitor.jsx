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

export function ResourceMonitor() {
  const [metrics, setMetrics] = useState({
    redis: {
      usage: 0,
      limit: 100, // MB
      history: []
    },
    api: {
      quota: {
        used: 0,
        limit: 1000,
        resetAt: null
      },
      history: []
    },
    cache: {
      hits: 0,
      misses: 0,
      ratio: 0,
      history: []
    }
  });

  // Fetch metrics every 30 seconds
  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const response = await fetch('/api/monitoring/resources');
        if (response.ok) {
          const data = await response.json();
          setMetrics(prev => ({
            redis: {
              ...data.redis,
              history: [...prev.redis.history, data.redis].slice(-30)
            },
            api: {
              ...data.api,
              history: [...prev.api.history, data.api].slice(-30)
            },
            cache: {
              ...data.cache,
              history: [...prev.cache.history, data.cache].slice(-30)
            }
          }));
        }
      } catch (error) {
        console.error('Failed to fetch resource metrics:', error);
      }
    };

    fetchMetrics(); // Initial fetch
    const interval = setInterval(fetchMetrics, 30000);
    
    return () => clearInterval(interval);
  }, []);

  // Chart configuration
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
      <h2 className="text-xl font-bold mb-4">Resource Monitoring</h2>
      
      {/* Redis Usage */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-2">Redis Usage</h3>
        <div className="flex justify-between mb-2">
          <span>Current: {metrics.redis.usage}MB</span>
          <span>Limit: {metrics.redis.limit}MB</span>
        </div>
        <div className="h-48">
          <Chart
            type="line"
            options={chartOptions}
            data={{
              labels: metrics.redis.history.map((_, i) => i),
              datasets: [{
                label: 'Redis Usage (MB)',
                data: metrics.redis.history.map(h => h.usage),
                borderColor: 'rgb(75, 192, 192)',
                tension: 0.1
              }]
            }}
          />
        </div>
      </div>

      {/* API Quota */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-2">API Quota</h3>
        <div className="flex justify-between mb-2">
          <span>Used: {metrics.api.quota.used}</span>
          <span>Limit: {metrics.api.quota.limit}</span>
          {metrics.api.quota.resetAt && (
            <span>Resets at: {new Date(metrics.api.quota.resetAt).toLocaleTimeString()}</span>
          )}
        </div>
        <div className="h-48">
          <Chart
            type="line"
            options={chartOptions}
            data={{
              labels: metrics.api.history.map((_, i) => i),
              datasets: [{
                label: 'API Requests',
                data: metrics.api.history.map(h => h.quota.used),
                borderColor: 'rgb(54, 162, 235)',
                tension: 0.1
              }]
            }}
          />
        </div>
      </div>

      {/* Cache Performance */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-lg font-semibold mb-2">Cache Performance</h3>
        <div className="flex justify-between mb-2">
          <span>Hits: {metrics.cache.hits}</span>
          <span>Misses: {metrics.cache.misses}</span>
          <span>Hit Ratio: {(metrics.cache.ratio * 100).toFixed(1)}%</span>
        </div>
        <div className="h-48">
          <Chart
            type="line"
            options={chartOptions}
            data={{
              labels: metrics.cache.history.map((_, i) => i),
              datasets: [{
                label: 'Cache Hit Ratio (%)',
                data: metrics.cache.history.map(h => h.ratio * 100),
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