import { createClient } from '@supabase/supabase-js';
import { NextApiRequest, NextApiResponse } from 'next';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
);

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const metric = req.body;

    // Store metric in Supabase
    const { error } = await supabase
      .from('performance_metrics')
      .insert([
        {
          ...metric,
          timestamp: new Date().toISOString(),
          user_id: req.headers['x-user-id'],
          session_id: req.headers['x-session-id'],
        },
      ]);

    if (error) throw error;

    res.status(200).json({ message: 'Metric recorded' });
  } catch (error) {
    console.error('Error recording metric:', error);
    res.status(500).json({ message: 'Failed to record metric' });
  }
}