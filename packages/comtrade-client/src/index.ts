import axios, { AxiosInstance, AxiosResponse } from 'axios';
import axiosRetry from 'axios-retry';
import { ComtradeCredentials, ComtradeParams, ComtradeResponse, CacheConfig } from './types';
import { TradeFlowData, TariffLineData, MetadataResponse } from './models/trade-data';
import { TradeDataTransformer } from './models/trade-data-transformer';
import { RateLimiter } from './rate-limiter';
import { ApiKeyManager } from './security/api-key-manager';

export class ComtradeClient {
  private readonly baseUrl: string = 'https://comtradeapi.un.org/data/v1';
  private readonly axios: AxiosInstance;
  private readonly rateLimiter: RateLimiter;
  private credentials: ComtradeCredentials;
  private cache: Map<string, { data: any; timestamp: number }>;
  private cacheConfig: CacheConfig;

  constructor(credentials: ComtradeCredentials, cacheConfig?: Partial<CacheConfig>) {
    this.credentials = credentials;
    this.rateLimiter = new RateLimiter();
    this.cache = new Map();
    
    // Default cache configuration
    this.cacheConfig = {
      ttl: 24 * 60 * 60 * 1000, // 24 hours
      maxSize: 100 * 1024 * 1024, // 100MB
      ...cacheConfig
    };

    // Initialize axios instance with retry logic
    this.axios = axios.create({
      baseURL: this.baseUrl,
      timeout: 30000
    });

    // Configure retry behavior
    axiosRetry(this.axios, {
      retries: 3,
      retryDelay: axiosRetry.exponentialDelay,
      retryCondition: (error) => {
        // Retry on network errors and 5xx responses
        return axiosRetry.isNetworkOrIdempotentRequestError(error) ||
          (error.response?.status ?? 0) >= 500;
      }
    });
  }

  private getCacheKey(endpoint: string, params: ComtradeParams): string {
    return `${endpoint}:${JSON.stringify(params)}`;
  }

  private setCacheEntry(key: string, data: any): void {
    // Clear old entries if cache is too large
    while (this.getCacheSize() > this.cacheConfig.maxSize) {
      const oldestKey = Array.from(this.cache.keys())[0];
      this.cache.delete(oldestKey);
    }

    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  private getCacheEntry(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    // Check if entry is expired
    if (Date.now() - entry.timestamp > this.cacheConfig.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  private getCacheSize(): number {
    return Array.from(this.cache.values())
      .reduce((size, entry) => size + JSON.stringify(entry.data).length, 0);
  }

  private async makeRequest(endpoint: string, params: ComtradeParams): Promise<ComtradeResponse> {
    const cacheKey = this.getCacheKey(endpoint, params);
    const cachedData = this.getCacheEntry(cacheKey);
    if (cachedData) return cachedData;

    // Wait if we can't make a request
    while (!this.rateLimiter.canMakeRequest()) {
      await this.rateLimiter.waitForReset();
    }

    // Determine which key to use
    const usePrimaryKey = this.rateLimiter.shouldUsePrimaryKey();
    const apiKey = usePrimaryKey ? this.credentials.primaryKey : this.credentials.secondaryKey;

    try {
      const response: AxiosResponse = await this.axios.get(endpoint, {
        params,
        headers: {
          'Ocp-Apim-Subscription-Key': apiKey
        }
      });

      // Update rate limits from response headers
      this.rateLimiter.updateLimits(usePrimaryKey, response.headers);

      // Cache the response
      this.setCacheEntry(cacheKey, response.data);

      return response.data;
    } catch (error: any) {
      if (error.response?.headers) {
        this.rateLimiter.updateLimits(usePrimaryKey, error.response.headers);
      }
      throw error;
    }
  }

  public async getTradeData(params: ComtradeParams): Promise<TradeFlowData[]> {
    const response = await this.makeRequest('/get', params);
    return response.data.map(item => TradeDataTransformer.transformTradeFlow(item));
  }

  public async getTarifflineData(params: ComtradeParams): Promise<TariffLineData[]> {
    const response = await this.makeRequest('/getTariffline', params);
    return response.data.map(item => TradeDataTransformer.transformTariffLine(item));
  }

  public async getMetadata(): Promise<MetadataResponse> {
    const response = await this.makeRequest('/getMetadata', {});
    return response.data;
  }

  public async getPriceAnalysis(params: ComtradeParams): Promise<{
    statistics: ReturnType<typeof TradeDataTransformer.calculatePriceStatistics>;
    data: TradeFlowData[];
  }> {
    const tradeData = await this.getTradeData(params);
    const validData = tradeData.filter(data => 
      TradeDataTransformer.validateTradeData(data).isValid
    );

    return {
      statistics: TradeDataTransformer.calculatePriceStatistics(validData),
      data: validData
    };
  }

  public async analyzeTrade(invoice: {
    commodityCode: string;
    reporterCountry: string;
    partnerCountry: string;
    period: string;
    value: number;
    quantity: number;
  }): Promise<{
    priceAnalysis: ReturnType<typeof TradeDataTransformer.calculatePriceStatistics>;
    isOutlier: boolean;
    confidence: number;
  }> {
    const params: ComtradeParams = {
      cmdCode: invoice.commodityCode,
      reporterCode: invoice.reporterCountry,
      partnerCode: invoice.partnerCountry,
      period: invoice.period
    };

    const { statistics, data } = await this.getPriceAnalysis(params);
    const invoiceUnitValue = invoice.value / invoice.quantity;

    // Calculate z-score for price deviation
    const zScore = (invoiceUnitValue - statistics.mean) / statistics.stdDev;
    const isOutlier = Math.abs(zScore) > 2; // More than 2 standard deviations
    
    // Calculate confidence score (0-1)
    const confidence = Math.min(
      1,
      Math.max(0, 1 - (Math.abs(zScore) - 2) / 4)
    );

    return {
      priceAnalysis: statistics,
      isOutlier,
      confidence
    };
  }

  public getRateLimitStatus() {
    return this.rateLimiter.getCurrentLimits();
  }

  public clearCache(): void {
    this.cache.clear();
  }

  public updateCredentials(credentials: ComtradeCredentials): void {
    this.credentials = credentials;
  }
}