import redis from './client';
import pako from 'pako';
import { Redis } from '@upstash/redis';

export interface CacheConfig {
  ttl?: number; // Time to live in seconds
  compress?: boolean; // Whether to compress the data
}

export type RedisValue = string | number | boolean | object | null | Buffer | Uint8Array;

const DEFAULT_TTL = 60 * 60 * 24; // 24 hours
const COMPRESSION_THRESHOLD = 1024; // 1KB

export class RedisCache {
  constructor(private prefix: string = 'tradewiz:') {}

  private getKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  private shouldCompress(data: string): boolean {
    return data.length > COMPRESSION_THRESHOLD;
  }

  private compress(data: string): Uint8Array {
    const uint8Array = new TextEncoder().encode(data);
    return pako.deflate(uint8Array);
  }

  private decompress(data: Uint8Array): string {
    const inflated = pako.inflate(data);
    return new TextDecoder().decode(inflated);
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const redisKey = this.getKey(key);
      const data = await redis.get(redisKey);
      
      if (!data) return null;

      // Check if data is compressed (Uint8Array)
      if (data instanceof Uint8Array) {
        const decompressed = this.decompress(data);
        return JSON.parse(decompressed);
      }

      return data as T;
    } catch (error) {
      console.error('Redis get error:', error);
      return null;
    }
  }

  async set<T>(key: string, value: T, config?: CacheConfig): Promise<void> {
    try {
      const redisKey = this.getKey(key);
      const stringValue = JSON.stringify(value);
      
      // Determine if we should compress the data
      const shouldCompress = config?.compress ?? this.shouldCompress(stringValue);
      const dataToStore = shouldCompress ? this.compress(stringValue) : value;
      
      const ttl = config?.ttl ?? DEFAULT_TTL;
      await redis.set(redisKey, dataToStore, { ex: ttl });
    } catch (error) {
      console.error('Redis set error:', error);
    }
  }

  async delete(key: string): Promise<void> {
    try {
      const redisKey = this.getKey(key);
      await redis.del(redisKey);
    } catch (error) {
      console.error('Redis delete error:', error);
    }
  }

  async clear(pattern: string = '*'): Promise<void> {
    try {
      const keys = await redis.keys(`${this.prefix}${pattern}`);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      console.error('Redis clear error:', error);
    }
  }

  // Get multiple values at once
  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    try {
      const redisKeys = keys.map(key => this.getKey(key));
      const values = await redis.mget(...redisKeys);
      
      return values.map((value: RedisValue) => {
        if (!value) return null;
        
        // Check if value is compressed
        if (value instanceof Uint8Array || value instanceof Buffer) {
          const decompressed = this.decompress(new Uint8Array(value));
          return JSON.parse(decompressed);
        }
        
        return value as T;
      });
    } catch (error) {
      console.error('Redis mget error:', error);
      return keys.map(() => null);
    }
  }

  // Set multiple values at once
  async mset<T>(entries: { key: string; value: T }[], config?: CacheConfig): Promise<void> {
    try {
      const ttl = config?.ttl ?? DEFAULT_TTL;
      const multi = redis.multi();
      
      for (const { key, value } of entries) {
        const redisKey = this.getKey(key);
        const stringValue = JSON.stringify(value);
        
        // Determine if we should compress the data
        const shouldCompress = config?.compress ?? this.shouldCompress(stringValue);
        const dataToStore = shouldCompress ? this.compress(stringValue) : value;
        
        multi.set(redisKey, dataToStore, { ex: ttl });
      }
      
      await multi.exec();
    } catch (error) {
      console.error('Redis mset error:', error);
    }
  }

  // Add data eviction policies
  async setEvictionPolicy(maxMemory: string = '100mb', policy: string = 'allkeys-lru'): Promise<void> {
    try {
      await redis.config_set('maxmemory', maxMemory);
      await redis.config_set('maxmemory-policy', policy);
    } catch (error) {
      console.error('Redis set eviction policy error:', error);
    }
  }

  // Add monitoring methods
  async getStats(): Promise<{ [key: string]: string | number }> {
    try {
      const info = await redis.info();
      return info;
    } catch (error) {
      console.error('Redis get stats error:', error);
      return {};
    }
  }

  async getMemoryUsage(): Promise<number> {
    try {
      const info = await this.getStats();
      return parseInt(info['used_memory'] as string, 10);
    } catch (error) {
      console.error('Redis get memory usage error:', error);
      return 0;
    }
  }

  async getKeyCount(): Promise<number> {
    try {
      const info = await this.getStats();
      return parseInt(info['keys'] as string, 10);
    } catch (error) {
      console.error('Redis get key count error:', error);
      return 0;
    }
  }
}