import { ComtradeClient } from '../comtradeClient';
import { mockTradeData, mockTariffData, mockMetadata } from '../__mocks__/comtradeData';

describe('Comtrade Client', () => {
  let client;

  beforeEach(() => {
    client = new ComtradeClient({
      primaryKey: 'test-primary-key',
      secondaryKey: 'test-secondary-key'
    });
    
    jest.spyOn(global, 'fetch').mockImplementation((url) => {
      if (url.includes('/data/v1/get')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockTradeData)
        });
      } else if (url.includes('/data/v1/getTariffline')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockTariffData)
        });
      } else if (url.includes('/data/v1/getMetadata')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(mockMetadata)
        });
      }
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Trade Data Fetching', () => {
    test('fetches trade data successfully', async () => {
      const params = {
        period: '202201',
        reporter: 'USA',
        partner: 'CHN',
        cmdCode: '0123'
      };
      
      const data = await client.getTradeData(params);
      expect(data).toBeDefined();
      expect(data.dataset).toHaveLength(mockTradeData.dataset.length);
    });

    test('handles missing parameters', async () => {
      await expect(client.getTradeData({}))
        .rejects.toThrow('Missing required parameters');
    });
  });

  describe('Tariff Line Data', () => {
    test('fetches tariff line data successfully', async () => {
      const params = {
        period: '202201',
        reporter: 'USA',
        hsCode: '0123'
      };
      
      const data = await client.getTariffData(params);
      expect(data).toBeDefined();
      expect(data.tariffLines).toBeDefined();
    });
  });

  describe('Metadata', () => {
    test('fetches metadata successfully', async () => {
      const data = await client.getMetadata('reporters');
      expect(data).toBeDefined();
      expect(data.results).toBeDefined();
    });
  });

  describe('Rate Limiting', () => {
    test('switches to secondary key when primary limit reached', async () => {
      // Simulate rate limit headers
      global.fetch.mockImplementationOnce(() => Promise.resolve({
        ok: true,
        headers: new Headers({
          'x-rate-limit-remaining': '0'
        }),
        json: () => Promise.resolve(mockTradeData)
      }));

      const params = {
        period: '202201',
        reporter: 'USA'
      };

      await client.getTradeData(params);
      expect(client.currentKey).toBe('test-secondary-key');
    });

    test('handles both keys being rate limited', async () => {
      // Mock both keys being rate limited
      global.fetch
        .mockImplementationOnce(() => Promise.resolve({
          ok: true,
          headers: new Headers({
            'x-rate-limit-remaining': '0'
          }),
          json: () => Promise.resolve({})
        }))
        .mockImplementationOnce(() => Promise.resolve({
          ok: true,
          headers: new Headers({
            'x-rate-limit-remaining': '0'
          }),
          json: () => Promise.resolve({})
        }));

      const params = {
        period: '202201',
        reporter: 'USA'
      };

      await expect(client.getTradeData(params))
        .rejects.toThrow('All API keys rate limited');
    });
  });

  describe('Error Handling', () => {
    test('handles network errors', async () => {
      global.fetch.mockImplementationOnce(() =>
        Promise.reject(new Error('Network error'))
      );

      await expect(client.getTradeData({
        period: '202201',
        reporter: 'USA'
      })).rejects.toThrow('Network error');
    });

    test('handles API errors', async () => {
      global.fetch.mockImplementationOnce(() =>
        Promise.resolve({
          ok: false,
          status: 400,
          json: () => Promise.resolve({
            error: 'Invalid parameters'
          })
        })
      );

      await expect(client.getTradeData({
        period: '202201',
        reporter: 'USA'
      })).rejects.toThrow('API Error: Invalid parameters');
    });
  });
});