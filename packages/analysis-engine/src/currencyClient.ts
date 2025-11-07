import { ApiError } from './errors';

export interface RateResponse {
  success: boolean;
  timestamp: number;
  base: string;
  date: string;
  rates: Record<string, number>;
}

export class CurrencyClient {
  private baseUrl = 'https://api.exchangerate.host';
  private cache: Record<string, RateResponse> = {};
  private retryDelayMs = 1000;
  private maxRetries = 3;

  async getRate(date: string): Promise<RateResponse> {
    if (this.cache[date]) {
      return this.cache[date];
    }

    let retries = 0;
    while (retries < this.maxRetries) {
      try {
        const response = await fetch(`${this.baseUrl}/${date}?base=USD`);
        if (!response.ok) {
          throw new ApiError('Exchange rate API request failed', {
            status: response.status,
            statusText: response.statusText
          });
        }

        const data = await response.json() as RateResponse;
        if (!data.success) {
          throw new ApiError('Exchange rate API returned error', { data });
        }

        this.cache[date] = data;
        return data;
      } catch (err) {
        retries++;
        if (retries === this.maxRetries) {
          throw new ApiError('Failed to fetch exchange rates after retries', {
            error: err instanceof Error ? err.message : String(err)
          });
        }
        await new Promise(resolve => setTimeout(resolve, this.retryDelayMs * Math.pow(2, retries)));
      }
    }

    throw new ApiError('Failed to fetch exchange rates', { maxRetries: this.maxRetries });
  }

  async convertToUSD(amount: number, fromCurrency = 'USD', date: string): Promise<number | null> {
    if (!amount || amount <= 0 || !fromCurrency) {
      return null;
    }

    if (fromCurrency === 'USD') {
      return amount;
    }

    try {
      const rateData = await this.getRate(date);
      const rate = rateData.rates[fromCurrency];
      if (!rate) {
        throw new ApiError('Currency not found in exchange rates', { currency: fromCurrency });
      }

      // Rate is relative to USD as base, so we divide
      return amount / rate;
    } catch (err) {
      console.error('Currency conversion failed:', err);
      return null;
    }
  }
}