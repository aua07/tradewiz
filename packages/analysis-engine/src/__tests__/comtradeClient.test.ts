import { ComtradeClient } from '../comtradeClient';
import { ApiError } from '../errors';

describe('ComtradeClient', () => {
  let client: ComtradeClient;
  
  beforeEach(() => {
    // Reset fetch mock
    global.fetch = jest.fn();
    // Create new client for each test
    client = new ComtradeClient({
      primaryKey: 'test-primary-key',
      secondaryKey: 'test-secondary-key'
    });
  });

  describe('fetchRecords', () => {
    it('should fetch trade records successfully', async () => {
      const mockResponse = {
        data: [
          {
            TradeQuantity: 1000,
            TradeValue: 50000,
            QuantityUnit: 'KG',
            CurrencyCode: 'USD',
          }
        ]
      };

      (fetch as jest.Mock).mockImplementationOnce(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      }));

      const records = await client.fetchRecords({
        hsCode: '847130',
        reporter: '156',
        year: 2025,
        month: 11
      });

      expect(records).toHaveLength(1);
      expect(records[0]).toEqual(mockResponse.data[0]);
      expect(fetch).toHaveBeenCalledWith(
        expect.stringMatching(/comtradeapi\.un\.org.*847130/),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Ocp-Apim-Subscription-Key': 'test-primary-key'
          })
        })
      );
    });

    it('should retry on failure', async () => {
      (fetch as jest.Mock)
        .mockImplementationOnce(() => Promise.reject(new Error('Network error')))
        .mockImplementationOnce(() => Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: [] })
        }));

      await client.fetchRecords({
        hsCode: '847130',
        reporter: '156',
        year: 2025,
        month: 11
      });

      expect(fetch).toHaveBeenCalledTimes(2);
    });

    it('should throw ApiError after max retries', async () => {
      (fetch as jest.Mock).mockImplementation(() => 
        Promise.reject(new Error('Network error'))
      );

      await expect(client.fetchRecords({
        hsCode: '847130',
        reporter: '156',
        year: 2025,
        month: 11
      })).rejects.toThrow(ApiError);

      expect(fetch).toHaveBeenCalledTimes(3); // Default max retries
    });

    it('should handle API error responses', async () => {
      (fetch as jest.Mock).mockImplementationOnce(() => Promise.resolve({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        json: () => Promise.resolve({ message: 'Rate limit exceeded' })
      }));

      await expect(client.fetchRecords({
        hsCode: '847130',
        reporter: '156',
        year: 2025,
        month: 11
      })).rejects.toThrow(ApiError);
    });

    it('should use secondary key when primary key quota is exhausted', async () => {
      // First call with primary key fails with 429
      (fetch as jest.Mock)
        .mockImplementationOnce(() => Promise.resolve({
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
          json: () => Promise.resolve({ message: 'Rate limit exceeded' })
        }))
        // Second call with secondary key succeeds
        .mockImplementationOnce(() => Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ data: [] })
        }));

      await client.fetchRecords({
        hsCode: '847130',
        reporter: '156',
        year: 2025,
        month: 11
      });

      expect(fetch).toHaveBeenCalledTimes(2);
      expect(fetch).toHaveBeenLastCalledWith(
        expect.any(String),
        expect.objectContaining({
          headers: expect.objectContaining({
            'Ocp-Apim-Subscription-Key': 'test-secondary-key'
          })
        })
      );
    });

    it('should enforce monthly quota limits', async () => {
      const mockSuccessResponse = {
        ok: true,
        json: () => Promise.resolve({ data: [] })
      };

      (fetch as jest.Mock).mockImplementation(() => Promise.resolve(mockSuccessResponse));
      
      // Make many requests to hit quota
      for (let i = 0; i < 100001; i++) {
        if (i < 100000) {
          await client.fetchRecords({
            hsCode: '847130',
            reporter: '156',
            year: 2025,
            month: 11
          });
        } else {
          await expect(client.fetchRecords({
            hsCode: '847130',
            reporter: '156',
            year: 2025,
            month: 11
          })).rejects.toThrow('Monthly API quota exceeded');
        }
      }
    });
  });
});