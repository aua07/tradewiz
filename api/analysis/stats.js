import { supabase } from '../../lib/supabaseClient';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    // Get total analyses count
    const { count: total } = await supabase
      .from('analysis_events')
      .select('*', { count: 'exact' });

    // Get in-progress analyses
    const { count: inProgress } = await supabase
      .from('analysis_events')
      .select('*', { count: 'exact' })
      .eq('status', 'in_progress');

    // Get completed analyses
    const { count: completed } = await supabase
      .from('analysis_events')
      .select('*', { count: 'exact' })
      .eq('status', 'completed');

    // Get failed analyses
    const { count: failed } = await supabase
      .from('analysis_events')
      .select('*', { count: 'exact' })
      .eq('status', 'failed');

    return res.status(200).json({
      total: total || 0,
      inProgress: inProgress || 0,
      completed: completed || 0,
      failed: failed || 0
    });
  } catch (error) {
    console.error('Error fetching analysis stats:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}