import { RateLimitInfo } from './types';

export class RateLimiter {
  private primaryKeyLimits: RateLimitInfo;
  private secondaryKeyLimits: RateLimitInfo;
  private usePrimaryKey: boolean = true;

  constructor() {
    // Initialize with default limits
    this.primaryKeyLimits = {
      remaining: 1000,
      reset: new Date(Date.now() + 3600000), // 1 hour from now
      total: 1000
    };

    this.secondaryKeyLimits = {
      remaining: 10,
      reset: new Date(Date.now() + 3600000),
      total: 10
    };
  }

  public updateLimits(isPrimary: boolean, headers: Record<string, string>) {
    const limits = isPrimary ? this.primaryKeyLimits : this.secondaryKeyLimits;
    
    // Update remaining requests
    if (headers['x-ratelimit-remaining']) {
      limits.remaining = parseInt(headers['x-ratelimit-remaining'], 10);
    }

    // Update reset time
    if (headers['x-ratelimit-reset']) {
      limits.reset = new Date(parseInt(headers['x-ratelimit-reset'], 10) * 1000);
    }
  }

  public shouldUsePrimaryKey(): boolean {
    // If primary key has requests remaining, use it
    if (this.primaryKeyLimits.remaining > 0) {
      return true;
    }

    // If primary key is exhausted but will reset sooner than secondary key
    if (this.primaryKeyLimits.reset < this.secondaryKeyLimits.reset) {
      return true;
    }

    // Fall back to secondary key if it has requests available
    return false;
  }

  public async waitForReset(): Promise<void> {
    const now = Date.now();
    const primaryReset = this.primaryKeyLimits.reset.getTime();
    const secondaryReset = this.secondaryKeyLimits.reset.getTime();

    // Wait for the sooner reset
    const waitTime = Math.min(primaryReset, secondaryReset) - now;
    if (waitTime > 0) {
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }

  public canMakeRequest(): boolean {
    return this.primaryKeyLimits.remaining > 0 || this.secondaryKeyLimits.remaining > 0;
  }

  public getCurrentLimits(): { primary: RateLimitInfo; secondary: RateLimitInfo } {
    return {
      primary: { ...this.primaryKeyLimits },
      secondary: { ...this.secondaryKeyLimits }
    };
  }
}