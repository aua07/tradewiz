import { Redis } from '@upstash/redis';
import { compress, decompress } from '../utils/compression';

export class RedisCache {
  constructor(connectionString: string) {
    this.redis = new Redis({
      url: connectionString,
      automaticDeserialization: false // We'll handle serialization manually
    });
  }

  private readonly redis: Redis;
  private readonly PREFIX = 'tradewiz:comtrade:';
  private readonly DEFAULT_TTL = 24 * 60 * 60; // 24 hours in seconds

  async set(key: string, value: any, ttl = this.DEFAULT_TTL): Promise<void> {
    const compressedValue = await compress(JSON.stringify(value));
    const prefixedKey = this.PREFIX + key;
    
    await this.redis.set(prefixedKey, compressedValue, {
      ex: ttl
    });
  }

  async get(key: string): Promise<any | null> {
    const prefixedKey = this.PREFIX + key;
    const compressedValue = await this.redis.get<string>(prefixedKey);
    
    if (!compressedValue) return null;
    
    const decompressedValue = await decompress(compressedValue);
    return JSON.parse(decompressedValue);
  }

  async delete(key: string): Promise<void> {
    const prefixedKey = this.PREFIX + key;
    await this.redis.del(prefixedKey);
  }

  async clearAll(): Promise<void> {
    const keys = await this.redis.keys(this.PREFIX + '*');
    if (keys.length > 0) {
      await this.redis.del(...keys);
    }
  }

  async getStats(): Promise<{
    totalKeys: number;
    memoryUsage: number;
    hitRate: number;
  }> {
    const info = await this.redis.info();
    const keys = await this.redis.keys(this.PREFIX + '*');
    
    return {
      totalKeys: keys.length,
      memoryUsage: parseInt(info['used_memory']),
      hitRate: parseInt(info['keyspace_hits']) / 
        (parseInt(info['keyspace_hits']) + parseInt(info['keyspace_misses']))
    };
  }

  async setWithTags(key: string, value: any, tags: string[]): Promise<void> {
    await this.set(key, value);
    
    // Store key-tag relationships
    for (const tag of tags) {
      const tagKey = `${this.PREFIX}tag:${tag}`;
      await this.redis.sadd(tagKey, key);
    }
  }

  async invalidateByTags(tags: string[]): Promise<void> {
    for (const tag of tags) {
      const tagKey = `${this.PREFIX}tag:${tag}`;
      const keys = await this.redis.smembers(tagKey);
      
      if (keys.length > 0) {
        await Promise.all([
          this.redis.del(...keys.map(k => this.PREFIX + k)),
          this.redis.del(tagKey)
        ]);
      }
    }
  }
}