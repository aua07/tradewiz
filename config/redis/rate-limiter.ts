import { RedisCache } from './cache';
import { Redis } from '@upstash/redis';

export interface RateLimitConfig {
  points: number; // Number of requests allowed
  duration: number; // Time window in seconds
  blockDuration?: number; // How long to block if limit is exceeded (seconds)
}

export interface RateLimitInfo {
  remaining: number; // Remaining points
  reset: number; // Timestamp when the limit resets
  isBlocked: boolean; // Whether the client is currently blocked
}

export class RateLimiter {
  private cache: RedisCache;
  private redis: Redis;

  constructor(private prefix: string = 'tradewiz:ratelimit:') {
    this.cache = new RedisCache(prefix);
    this.redis = global.redis!;
  }

  private getPointsKey(id: string): string {
    return `${id}:points`;
  }

  private getBlockKey(id: string): string {
    return `${id}:blocked`;
  }

  private getResetKey(id: string): string {
    return `${id}:reset`;
  }

  async consume(id: string, config: RateLimitConfig): Promise<RateLimitInfo> {
    const now = Math.floor(Date.now() / 1000);
    const pointsKey = this.getPointsKey(id);
    const blockKey = this.getBlockKey(id);
    const resetKey = this.getResetKey(id);

    // Check if client is blocked
    const isBlocked = await this.redis.get(blockKey);
    if (isBlocked) {
      const reset = await this.redis.get(resetKey) as number;
      return {
        remaining: 0,
        reset,
        isBlocked: true
      };
    }

    // Initialize or get current points
    const points = await this.redis.get(pointsKey) as number | null;
    const reset = await this.redis.get(resetKey) as number | null;

    // If no points record exists or window has expired
    if (!points || !reset || now >= reset) {
      await this.redis.set(pointsKey, config.points - 1);
      await this.redis.set(resetKey, now + config.duration);
      return {
        remaining: config.points - 1,
        reset: now + config.duration,
        isBlocked: false
      };
    }

    // If points are exhausted
    if (points <= 0) {
      // Block the client if blockDuration is set
      if (config.blockDuration) {
        await this.redis.set(blockKey, 1, { ex: config.blockDuration });
        await this.redis.set(resetKey, now + config.blockDuration);
        return {
          remaining: 0,
          reset: now + config.blockDuration,
          isBlocked: true
        };
      }
      return {
        remaining: 0,
        reset,
        isBlocked: false
      };
    }

    // Consume a point
    await this.redis.decr(pointsKey);
    return {
      remaining: points - 1,
      reset,
      isBlocked: false
    };
  }

  async getRateLimit(id: string): Promise<RateLimitInfo | null> {
    const [points, reset, isBlocked] = await Promise.all([
      this.redis.get(this.getPointsKey(id)),
      this.redis.get(this.getResetKey(id)),
      this.redis.get(this.getBlockKey(id))
    ]);

    if (!points || !reset) return null;

    return {
      remaining: points as number,
      reset: reset as number,
      isBlocked: !!isBlocked
    };
  }

  async clearRateLimit(id: string): Promise<void> {
    const multi = this.redis.multi();
    multi.del(this.getPointsKey(id));
    multi.del(this.getBlockKey(id));
    multi.del(this.getResetKey(id));
    await multi.exec();
  }
}

// Rate limit configurations for different API keys
export const rateLimitConfigs = {
  primary: {
    points: 1000,
    duration: 60 * 60, // 1 hour
    blockDuration: 60 * 60 // 1 hour block if exceeded
  },
  secondary: {
    points: 10,
    duration: 60 * 60, // 1 hour
    blockDuration: 60 * 60 * 24 // 24 hour block if exceeded
  }
};