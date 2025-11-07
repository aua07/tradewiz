const CurrencyClient = require('../../analysis/currencyClient');
const { TimeoutError } = require('../../analysis/errors');

describe('Currency Client', () => {
  let client;
  
  beforeEach(() => {
    client = new CurrencyClient();
  });

  test('converts USD to EUR', async () => {
    const amount = 100;
    const from = 'USD';
    const to = 'EUR';
    
    const result = await client.convert(amount, from, to);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  test('converts EUR to USD', async () => {
    const amount = 100;
    const from = 'EUR';
    const to = 'USD';
    
    const result = await client.convert(amount, from, to);
    expect(typeof result).toBe('number');
    expect(result).toBeGreaterThan(0);
  });

  test('handles invalid currency codes', async () => {
    const amount = 100;
    const from = 'USD';
    const to = 'INVALID';
    
    await expect(client.convert(amount, from, to))
      .rejects
      .toThrow();
  });

  test('handles zero amount', async () => {
    const amount = 0;
    const from = 'USD';
    const to = 'EUR';
    
    const result = await client.convert(amount, from, to);
    expect(result).toBe(0);
  });

  test('handles negative amounts', async () => {
    const amount = -100;
    const from = 'USD';
    const to = 'EUR';
    
    const result = await client.convert(amount, from, to);
    expect(result).toBeLessThan(0);
  });

  test('handles API timeout', async () => {
    // Set a very short timeout to force failure
    const shortTimeoutClient = new CurrencyClient({ timeout: 1 });
    
    await expect(shortTimeoutClient.convert(100, 'USD', 'EUR'))
      .rejects
      .toThrow(TimeoutError);
  });

  test('caches exchange rates', async () => {
    const amount = 100;
    const from = 'USD';
    const to = 'EUR';
    
    // First call should hit the API
    const result1 = await client.convert(amount, from, to);
    
    // Second call should use cached rate
    const result2 = await client.convert(amount, from, to);
    
    expect(result1).toBe(result2);
  });

  test('refreshes stale cache', async () => {
    const shortCacheClient = new CurrencyClient({ cacheDuration: 1 });
    const amount = 100;
    const from = 'USD';
    const to = 'EUR';
    
    // First conversion
    const result1 = await shortCacheClient.convert(amount, from, to);
    
    // Wait for cache to expire
    await new Promise(resolve => setTimeout(resolve, 1100));
    
    // Second conversion should hit API again
    const result2 = await shortCacheClient.convert(amount, from, to);
    
    // Results might be slightly different due to rate changes
    expect(typeof result2).toBe('number');
    expect(result2).toBeGreaterThan(0);
  });
});