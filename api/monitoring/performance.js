import { supabase } from '../../lib/supabaseClient';

async function getAnalysisPerformance() {
  try {
    const { data: metrics, error } = await supabase
      .from('analysis_events')
      .select('duration')
      .gte('timestamp', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    if (!metrics || metrics.length === 0) {
      return {
        avgDuration: 0,
        p95Duration: 0,
        successRate: 100,
      };
    }

    const durations = metrics.map(m => m.duration).filter(Boolean);
    const successful = metrics.filter(m => m.status === 'completed').length;

    // Calculate average duration
    const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;

    // Calculate 95th percentile
    const sorted = [...durations].sort((a, b) => a - b);
    const p95Index = Math.floor(sorted.length * 0.95);
    const p95Duration = sorted[p95Index] || 0;

    // Calculate success rate
    const successRate = (successful / metrics.length) * 100;

    return {
      avgDuration,
      p95Duration,
      successRate,
    };
  } catch (error) {
    console.error('Failed to get analysis performance metrics:', error);
    return {
      avgDuration: 0,
      p95Duration: 0,
      successRate: 100,
    };
  }
}

async function getResourceTiming() {
  try {
    // This would normally come from a client-side measurement
    // For the API endpoint, we'll return placeholder data
    return {
      domComplete: 0,
      loadEventEnd: 0,
    };
  } catch (error) {
    console.error('Failed to get resource timing metrics:', error);
    return {
      domComplete: 0,
      loadEventEnd: 0,
    };
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const [analysisPerformance, resourceTiming] = await Promise.all([
      getAnalysisPerformance(),
      getResourceTiming()
    ]);

    return res.status(200).json({
      analysisPerformance,
      resourceTiming
    });
  } catch (error) {
    console.error('Failed to get performance metrics:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}