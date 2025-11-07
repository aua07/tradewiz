import { ApiError } from './errors';
import type { ComtradeOptions, ComtradeRecord } from './types';

export class ComtradeClient {
  private baseUrl = 'https://comtradeapi.un.org/data/v1';
  private retryDelayMs = 1000;
  private maxRetries = 3;
  private monthlyQuota = 100000;
  private quotaUsed = 0;
  private lastResetTime = Date.now();

  constructor(private config: { primaryKey: string | null; secondaryKey: string | null }) {
    // Reset quota counter daily
    setInterval(() => {
      if (Date.now() - this.lastResetTime >= 86400000) { // 24 hours in ms
        this.quotaUsed = 0;
        this.lastResetTime = Date.now();
      }
    }, 3600000); // Check every hour
  }

  private get activeKey(): string | null {
    // Use primary key first, fall back to secondary
    return this.config.primaryKey || this.config.secondaryKey;
  }

  private async makeRequest(endpoint: string, params: Record<string, string>): Promise<any> {
    if (this.quotaUsed >= this.monthlyQuota) {
      throw new ApiError('Monthly API quota exceeded', { quota: this.monthlyQuota });
    }

    const url = new URL(`${this.baseUrl}/${endpoint}`);
    Object.entries(params).forEach(([key, value]) => {
      if (value) url.searchParams.append(key, value);
    });

    let retries = 0;
    while (retries < this.maxRetries) {
      try {
        const headers: Record<string, string> = {
          'Accept': 'application/json',
        };

        if (this.activeKey) {
          headers['Ocp-Apim-Subscription-Key'] = this.activeKey;
        }

        const response = await fetch(url.toString(), { headers });

        if (!response.ok) {
          const error = await response.json().catch(() => ({ message: response.statusText }));
          throw new ApiError('UN Comtrade API request failed', {
            status: response.status,
            error
          });
        }

        const data = await response.json();
        this.quotaUsed += 1;
        return data;
      } catch (err) {
        retries++;
        if (retries === this.maxRetries) {
          throw new ApiError('UN Comtrade API failed after retries', {
            error: err instanceof Error ? err.message : String(err)
          });
        }
        await new Promise(resolve => setTimeout(resolve, this.retryDelayMs * Math.pow(2, retries)));
      }
    }

    throw new ApiError('UN Comtrade API request failed', { maxRetries: this.maxRetries });
  }

  async fetchRecords({ 
    hsCode, 
    reporter = '0', 
    partner = '0', 
    year, 
    month, 
    hsLevel = 6,
    max = 500 
  }: ComtradeOptions): Promise<ComtradeRecord[]> {
    const params: Record<string, string> = {
      reporterCode: reporter,
      partnerCode: partner,
      period: `${year}${String(month).padStart(2, '0')}`,
      cmdCode: hsCode.slice(0, hsLevel),
      flowCode: 'M',  // Imports only
      maxRecords: String(max),
      includeDesc: 'True',
    };

    try {
      const result = await this.makeRequest('get/C/A/HS', params);

      if (!result.data || !Array.isArray(result.data)) {
        throw new ApiError('Invalid response format from UN Comtrade', { result });
      }

      return result.data as ComtradeRecord[];
    } catch (err) {
      throw new ApiError('Failed to fetch UN Comtrade records', {
        error: err instanceof Error ? err.message : String(err)
      });
    }
  }
}