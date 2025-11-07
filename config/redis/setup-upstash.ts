// setup-upstash.ts
import { RedisCache } from './cache';
import { RateLimiter, rateLimitConfigs } from './rate-limiter';

async function setupUpstash() {
  try {
    const cache = new RedisCache();

    // Configure Redis memory and eviction policy
    await cache.setEvictionPolicy('100mb', 'allkeys-lru');

    // Initialize API key rate limiters
    const rateLimiter = new RateLimiter();
    const primaryLimiter = rateLimiter.consume('primary-key', rateLimitConfigs.primary);
    const secondaryLimiter = rateLimiter.consume('secondary-key', rateLimitConfigs.secondary);

    // Log configuration results
    const stats = await cache.getStats();
    console.log('Upstash Redis configuration completed:');
    console.log('Memory Policy:', await cache.getMemoryUsage());
    console.log('Primary Key Rate Limit:', await primaryLimiter);
    console.log('Secondary Key Rate Limit:', await secondaryLimiter);
    console.log('Redis Stats:', stats);

    return true;
  } catch (error) {
    console.error('Failed to configure Upstash Redis:', error);
    return false;
  }
}

export default setupUpstash;