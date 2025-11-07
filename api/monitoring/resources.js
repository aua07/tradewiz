import { supabase } from '../../lib/supabaseClient';

async function getRedisMetrics() {
  try {
    const { redis } = await import('@upstash/redis');
    const client = redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });

    const info = await client.info();
    const usedMemory = info.used_memory / 1024 / 1024; // Convert to MB
    const maxMemory = 100; // Free tier limit is 100MB

    return {
      usage: Math.round(usedMemory * 100) / 100,
      limit: maxMemory
    };
  } catch (error) {
    console.error('Failed to get Redis metrics:', error);
    return {
      usage: 0,
      limit: 100
    };
  }
}

async function getApiQuota() {
  try {
    const { data, error } = await supabase
      .from('api_usage')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(1)
      .single();

    if (error) throw error;

    return {
      quota: {
        used: data.requests_count || 0,
        limit: 1000, // UN COMTRADE Primary key limit
        resetAt: data.reset_at
      }
    };
  } catch (error) {
    console.error('Failed to get API quota:', error);
    return {
      quota: {
        used: 0,
        limit: 1000,
        resetAt: null
      }
    };
  }
}

async function getCacheMetrics() {
  try {
    const { data, error } = await supabase
      .from('cache_stats')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(1)
      .single();

    if (error) throw error;

    const hits = data.hits || 0;
    const misses = data.misses || 0;
    const total = hits + misses;

    return {
      hits,
      misses,
      ratio: total > 0 ? hits / total : 0
    };
  } catch (error) {
    console.error('Failed to get cache metrics:', error);
    return {
      hits: 0,
      misses: 0,
      ratio: 0
    };
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  try {
    const [redis, api, cache] = await Promise.all([
      getRedisMetrics(),
      getApiQuota(),
      getCacheMetrics()
    ]);

    return res.status(200).json({
      redis,
      api,
      cache
    });
  } catch (error) {
    console.error('Failed to get resource metrics:', error);
    return res.status(500).json({ message: 'Internal server error' });
  }
}