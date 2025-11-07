import { CurrencyClient } from '../currencyClient';
import { mockExchangeRates } from '../__mocks__/exchangeRates';

describe('Currency Client', () => {
  let currencyClient;

  beforeEach(() => {
    currencyClient = new CurrencyClient();
    jest.spyOn(global, 'fetch').mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockExchangeRates)
      })
    );
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Exchange Rate Fetching', () => {
    test('fetches current exchange rates', async () => {
      const rates = await currencyClient.getCurrentRates(['USD', 'EUR', 'GBP']);
      
      expect(rates).toBeDefined();
      expect(rates.USD).toBeDefined();
      expect(rates.EUR).toBeDefined();
      expect(rates.GBP).toBeDefined();
    });

    test('fetches historical exchange rates', async () => {
      const date = '2023-01-01';
      const rates = await currencyClient.getHistoricalRates(date, ['USD', 'EUR']);
      
      expect(rates).toBeDefined();
      expect(rates[date]).toBeDefined();
      expect(rates[date].USD).toBeDefined();
      expect(rates[date].EUR).toBeDefined();
    });
  });

  describe('Currency Conversion', () => {
    test('converts between currencies', async () => {
      const amount = 100;
      const from = 'USD';
      const to = 'EUR';
      
      const result = await currencyClient.convert(amount, from, to);
      expect(result).toBeDefined();
      expect(typeof result).toBe('number');
    });

    test('handles invalid currency codes', async () => {
      const amount = 100;
      const from = 'USD';
      const to = 'INVALID';
      
      await expect(currencyClient.convert(amount, from, to))
        .rejects.toThrow('Invalid currency code');
    });
  });

  describe('Rate Limiting', () => {
    test('implements rate limiting', async () => {
      const promises = Array(11).fill(null).map(() =>
        currencyClient.getCurrentRates(['USD', 'EUR'])
      );
      
      await expect(Promise.all(promises))
        .rejects.toThrow('Rate limit exceeded');
    });

    test('resets rate limit after window', async () => {
      jest.useFakeTimers();
      
      await currencyClient.getCurrentRates(['USD', 'EUR']);
      jest.advanceTimersByTime(60000); // Advance 1 minute
      
      const result = await currencyClient.getCurrentRates(['USD', 'EUR']);
      expect(result).toBeDefined();
      
      jest.useRealTimers();
    });
  });

  describe('Error Handling', () => {
    test('handles API errors', async () => {
      global.fetch.mockImplementationOnce(() =>
        Promise.reject(new Error('API Error'))
      );
      
      await expect(currencyClient.getCurrentRates(['USD', 'EUR']))
        .rejects.toThrow('API Error');
    });

    test('handles network errors', async () => {
      global.fetch.mockImplementationOnce(() =>
        Promise.resolve({ ok: false, status: 500 })
      );
      
      await expect(currencyClient.getCurrentRates(['USD', 'EUR']))
        .rejects.toThrow('HTTP error');
    });
  });
});