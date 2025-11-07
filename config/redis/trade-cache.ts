import { RedisCache } from './cache';

export interface TradeCacheOptions {
  ttl?: number; // Time to live in seconds
  compress?: boolean; // Whether to compress large datasets
}

const DEFAULT_TRADE_DATA_TTL = 60 * 60 * 24; // 24 hours
const DEFAULT_METADATA_TTL = 60 * 60 * 24 * 7; // 7 days

export class TradeDataCache {
  private cache: RedisCache;

  constructor() {
    this.cache = new RedisCache('tradewiz:trade:');
  }

  // Cache key generators
  private getTradeDataKey(hsCode: string, reporter: string, year: number, month: number): string {
    return `data:${hsCode}:${reporter}:${year}:${month}`;
  }

  private getTariffDataKey(hsCode: string, reporter: string, year: number, month: number): string {
    return `tariff:${hsCode}:${reporter}:${year}:${month}`;
  }

  private getMetadataKey(type: 'reporter' | 'partner' | 'commodity'): string {
    return `metadata:${type}`;
  }

  private getPriceStatsKey(hsCode: string, reporter: string, year: number, month: number): string {
    return `stats:${hsCode}:${reporter}:${year}:${month}`;
  }

  // Trade data methods
  async getTradeData<T>(hsCode: string, reporter: string, year: number, month: number): Promise<T | null> {
    const key = this.getTradeDataKey(hsCode, reporter, year, month);
    return this.cache.get<T>(key);
  }

  async setTradeData<T>(
    hsCode: string,
    reporter: string,
    year: number,
    month: number,
    data: T,
    options: TradeCacheOptions = {}
  ): Promise<void> {
    const key = this.getTradeDataKey(hsCode, reporter, year, month);
    await this.cache.set(key, data, {
      ttl: options.ttl || DEFAULT_TRADE_DATA_TTL,
      compress: options.compress
    });
  }

  // Tariff data methods
  async getTariffData<T>(hsCode: string, reporter: string, year: number, month: number): Promise<T | null> {
    const key = this.getTariffDataKey(hsCode, reporter, year, month);
    return this.cache.get<T>(key);
  }

  async setTariffData<T>(
    hsCode: string,
    reporter: string,
    year: number,
    month: number,
    data: T,
    options: TradeCacheOptions = {}
  ): Promise<void> {
    const key = this.getTariffDataKey(hsCode, reporter, year, month);
    await this.cache.set(key, data, {
      ttl: options.ttl || DEFAULT_TRADE_DATA_TTL,
      compress: options.compress
    });
  }

  // Metadata methods
  async getMetadata<T>(type: 'reporter' | 'partner' | 'commodity'): Promise<T | null> {
    const key = this.getMetadataKey(type);
    return this.cache.get<T>(key);
  }

  async setMetadata<T>(
    type: 'reporter' | 'partner' | 'commodity',
    data: T,
    options: TradeCacheOptions = {}
  ): Promise<void> {
    const key = this.getMetadataKey(type);
    await this.cache.set(key, data, {
      ttl: options.ttl || DEFAULT_METADATA_TTL,
      compress: options.compress
    });
  }

  // Price statistics methods
  async getPriceStats<T>(hsCode: string, reporter: string, year: number, month: number): Promise<T | null> {
    const key = this.getPriceStatsKey(hsCode, reporter, year, month);
    return this.cache.get<T>(key);
  }

  async setPriceStats<T>(
    hsCode: string,
    reporter: string,
    year: number,
    month: number,
    data: T,
    options: TradeCacheOptions = {}
  ): Promise<void> {
    const key = this.getPriceStatsKey(hsCode, reporter, year, month);
    await this.cache.set(key, data, {
      ttl: options.ttl || DEFAULT_TRADE_DATA_TTL,
      compress: options.compress
    });
  }

  // Bulk operations
  async bulkGetTradeData<T>(queries: Array<{ hsCode: string; reporter: string; year: number; month: number }>): Promise<(T | null)[]> {
    const keys = queries.map(q => this.getTradeDataKey(q.hsCode, q.reporter, q.year, q.month));
    return this.cache.mget<T>(keys);
  }

  async bulkSetTradeData<T>(
    entries: Array<{
      hsCode: string;
      reporter: string;
      year: number;
      month: number;
      data: T;
    }>,
    options: TradeCacheOptions = {}
  ): Promise<void> {
    const mappedEntries = entries.map(entry => ({
      key: this.getTradeDataKey(entry.hsCode, entry.reporter, entry.year, entry.month),
      value: entry.data
    }));
    await this.cache.mset(mappedEntries, {
      ttl: options.ttl || DEFAULT_TRADE_DATA_TTL,
      compress: options.compress
    });
  }

  // Cache management
  async clearTradeData(): Promise<void> {
    await this.cache.clear('data:*');
  }

  async clearTariffData(): Promise<void> {
    await this.cache.clear('tariff:*');
  }

  async clearMetadata(): Promise<void> {
    await this.cache.clear('metadata:*');
  }

  async clearPriceStats(): Promise<void> {
    await this.cache.clear('stats:*');
  }

  async clearAll(): Promise<void> {
    await this.cache.clear();
  }

  // Monitoring
  async getStats(): Promise<{ [key: string]: string | number }> {
    return this.cache.getStats();
  }

  async getMemoryUsage(): Promise<number> {
    return this.cache.getMemoryUsage();
  }

  async getKeyCount(): Promise<number> {
    return this.cache.getKeyCount();
  }
}