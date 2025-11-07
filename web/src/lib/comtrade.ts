export interface ComtradeResponse {
  dataset: string[];
  count: number;
  data: any[];
}

export type ComtradeEndpoint = 'get' | 'getTariffline' | 'getMetadata';

export class ComtradeClient {
  private static instance: ComtradeClient;
  private baseUrl = 'https://comtrade.un.org/api/data/v1';
  private primaryKey: string;
  private secondaryKey: string;
  private requestCount: { [key: string]: number } = {};
  private lastRequestTime: { [key: string]: number } = {};

  private constructor() {
    this.primaryKey = process.env.NEXT_PUBLIC_COMTRADE_PRIMARY_KEY!;
    this.secondaryKey = process.env.NEXT_PUBLIC_COMTRADE_SECONDARY_KEY!;
  }

  public static getInstance(): ComtradeClient {
    if (!ComtradeClient.instance) {
      ComtradeClient.instance = new ComtradeClient();
    }
    return ComtradeClient.instance;
  }

  private async checkRateLimit(key: string): Promise<void> {
    const now = Date.now();
    const hourAgo = now - 60 * 60 * 1000;
    
    if (this.lastRequestTime[key] && this.lastRequestTime[key] > hourAgo) {
      const limit = key === this.primaryKey ? 1000 : 10;
      if (this.requestCount[key] >= limit) {
        const waitTime = 60 * 60 * 1000 - (now - this.lastRequestTime[key]);
        throw new Error(`Rate limit exceeded for key ${key}. Please wait ${Math.ceil(waitTime / 1000)} seconds.`);
      }
    } else {
      this.requestCount[key] = 0;
      this.lastRequestTime[key] = now;
    }
  }

  private async makeRequest(endpoint: ComtradeEndpoint, params: any): Promise<ComtradeResponse> {
    const key = this.requestCount[this.primaryKey] >= 1000 ? this.secondaryKey : this.primaryKey;
    await this.checkRateLimit(key);

    const queryParams = new URLSearchParams({
      ...params,
      subscription_key: key,
    });

    const response = await fetch(`${this.baseUrl}/${endpoint}?${queryParams}`);
    
    if (!response.ok) {
      throw new Error(`COMTRADE API error: ${response.statusText}`);
    }

    this.requestCount[key] = (this.requestCount[key] || 0) + 1;
    return response.json();
  }

  async getTradeData(params: {
    reporterCode: string;
    partnerCode?: string;
    period: string;
    cmdCode: string;
  }): Promise<ComtradeResponse> {
    return this.makeRequest('get', {
      type: 'C',
      freq: 'A',
      px: 'HS',
      ps: params.period,
      r: params.reporterCode,
      p: params.partnerCode || 'all',
      cc: params.cmdCode,
    });
  }

  async getTariffData(params: {
    reporterCode: string;
    period: string;
    cmdCode: string;
  }): Promise<ComtradeResponse> {
    return this.makeRequest('getTariffline', {
      type: 'C',
      freq: 'A',
      px: 'H5',
      ps: params.period,
      r: params.reporterCode,
      cc: params.cmdCode,
    });
  }

  async getMetadata(type: 'reporter' | 'partner' | 'commodity'): Promise<ComtradeResponse> {
    return this.makeRequest('getMetadata', {
      category: type,
    });
  }
}