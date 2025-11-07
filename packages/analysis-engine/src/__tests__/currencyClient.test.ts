import { CurrencyClient } from '../currencyClient';
import { ApiError } from '../errors';

describe('CurrencyClient', () => {
  let client: CurrencyClient;

  beforeEach(() => {
    // Reset fetch mock
    global.fetch = jest.fn();
    // Create new client for each test
    client = new CurrencyClient();
  });

  describe('getRate', () => {
    it('should fetch exchange rates successfully', async () => {
      const mockResponse = {
        success: true,
        base: 'USD',
        date: '2025-11-07',
        rates: {
          EUR: 0.85,
          GBP: 0.73,
          JPY: 110.5
        }
      };

      (fetch as jest.Mock).mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      }));

      const rates = await client.getRate('2025-11-07');
      expect(rates).toEqual(mockResponse);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringContaining('2025-11-07'),
        expect.any(Object)
      );
    });

    it('should use cached rates for same date', async () => {
      const mockResponse = {
        success: true,
        base: 'USD',
        date: '2025-11-07',
        rates: { EUR: 0.85 }
      };

      (fetch as jest.Mock).mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      }));

      // First call - should fetch
      await client.getRate('2025-11-07');
      // Second call - should use cache
      await client.getRate('2025-11-07');

      expect(fetch).toHaveBeenCalledTimes(1);
    });

    it('should retry on network failure', async () => {
      (fetch as jest.Mock)
        .mockImplementationOnce(() => Promise.reject(new Error('Network error')))
        .mockImplementationOnce(() => Promise.resolve({
          ok: true,
          json: () => Promise.resolve({
            success: true,
            base: 'USD',
            rates: {}
          })
        }));

      await client.getRate('2025-11-07');
      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('should throw after max retries', async () => {
      (fetch as jest.Mock).mockImplementation(() => 
        Promise.reject(new Error('Network error'))
      );

      await expect(client.getRate('2025-11-07')).rejects.toThrow(ApiError);
      expect(fetch).toHaveBeenCalledTimes(3); // Default max retries
    });
  });

  describe('convertToUSD', () => {
    it('should convert other currencies to USD', async () => {
      (fetch as jest.Mock).mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          success: true,
          base: 'USD',
          date: '2025-11-07',
          rates: {
            EUR: 0.85,
            GBP: 0.73,
            JPY: 110.5
          }
        })
      }));

      const amountUSD = await client.convertToUSD(100, 'EUR', '2025-11-07');
      // EUR rate is 0.85, so 100 EUR = 117.65 USD
      expect(amountUSD).toBeCloseTo(117.65, 2);
    });

    it('should return same amount for USD', async () => {
      const amount = await client.convertToUSD(100, 'USD', '2025-11-07');
      expect(amount).toBe(100);
      expect(fetch).not.toHaveBeenCalled();
    });

    it('should handle invalid inputs', async () => {
      expect(await client.convertToUSD(0, 'EUR', '2025-11-07')).toBeNull();
      expect(await client.convertToUSD(-100, 'EUR', '2025-11-07')).toBeNull();
      expect(await client.convertToUSD(100, '', '2025-11-07')).toBeNull();
    });

    it('should handle unknown currencies', async () => {
      (fetch as jest.Mock).mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          success: true,
          base: 'USD',
          rates: {} // Empty rates
        })
      }));

      const result = await client.convertToUSD(100, 'UNKNOWN', '2025-11-07');
      expect(result).toBeNull();
    });
  });
});