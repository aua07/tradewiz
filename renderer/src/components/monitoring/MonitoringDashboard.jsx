import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';

export function MonitoringDashboard() {
  const [analysisStats, setAnalysisStats] = useState({
    total: 0,
    inProgress: 0,
    completed: 0,
    failed: 0
  });

  const [realtimeData, setRealtimeData] = useState({
    currentOperations: [],
    recentEvents: []
  });

  useEffect(() => {
    // Subscribe to analysis events
    const subscription = supabase
      .channel('analysis-events')
      .on('broadcast', { event: 'analysis_update' }, (payload) => {
        setRealtimeData(prev => ({
          ...prev,
          recentEvents: [payload, ...prev.recentEvents].slice(0, 100)
        }));
      })
      .subscribe();

    // Fetch initial stats
    fetchAnalysisStats();

    // Clean up subscription
    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const fetchAnalysisStats = async () => {
    try {
      const response = await fetch('/api/analysis/stats');
      if (response.ok) {
        const stats = await response.json();
        setAnalysisStats(stats);
      }
    } catch (error) {
      console.error('Failed to fetch analysis stats:', error);
    }
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Analysis Monitoring Dashboard</h1>
      
      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-gray-500">Total Analyses</h3>
          <p className="text-3xl font-bold">{analysisStats.total}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-gray-500">In Progress</h3>
          <p className="text-3xl font-bold text-blue-600">{analysisStats.inProgress}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-gray-500">Completed</h3>
          <p className="text-3xl font-bold text-green-600">{analysisStats.completed}</p>
        </div>
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-gray-500">Failed</h3>
          <p className="text-3xl font-bold text-red-600">{analysisStats.failed}</p>
        </div>
      </div>

      {/* Recent Events Table */}
      <div className="bg-white rounded-lg shadow p-4">
        <h2 className="text-xl font-bold mb-4">Recent Events</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr>
                <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Time
                </th>
                <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Event Type
                </th>
                <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Details
                </th>
              </tr>
            </thead>
            <tbody>
              {realtimeData.recentEvents.map((event, index) => (
                <tr key={index} className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {new Date(event.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {event.type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                      event.status === 'success' ? 'bg-green-100 text-green-800' :
                      event.status === 'error' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {event.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {event.message}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}