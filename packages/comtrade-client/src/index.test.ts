import { ComtradeClient } from './index';
import axios from 'axios';
import { ComtradeCredentials } from './types';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('ComtradeClient', () => {
  let client: ComtradeClient;
  const mockCredentials: ComtradeCredentials = {
    primaryKey: 'test-primary-key',
    secondaryKey: 'test-secondary-key'
  };

  beforeEach(() => {
    client = new ComtradeClient(mockCredentials);
    jest.clearAllMocks();
  });

  describe('getTradeData', () => {
    it('should make a request with correct parameters', async () => {
      const mockResponse = {
        data: {
          data: [{ id: 1 }],
          count: 1,
          more: false
        },
        headers: {
          'x-ratelimit-remaining': '999',
          'x-ratelimit-reset': (Date.now() / 1000 + 3600).toString()
        }
      };

      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockResolvedValue(mockResponse)
      } as any);

      const params = {
        reporterCode: '842',
        partnerCode: '156',
        period: '2023'
      };

      const result = await client.getTradeData(params);
      
      expect(result).toEqual(mockResponse.data);
      expect(mockedAxios.create).toHaveBeenCalled();
    });

    it('should handle rate limits correctly', async () => {
      const mockResponse = {
        data: { error: 'Rate limit exceeded' },
        headers: {
          'x-ratelimit-remaining': '0',
          'x-ratelimit-reset': (Date.now() / 1000 + 3600).toString()
        },
        status: 429
      };

      mockedAxios.create.mockReturnValue({
        get: jest.fn().mockRejectedValue({ response: mockResponse })
      } as any);

      const params = { reporterCode: '842' };

      await expect(client.getTradeData(params)).rejects.toThrow();
    });
  });

  describe('caching', () => {
    it('should return cached data when available', async () => {
      const mockResponse = {
        data: {
          data: [{ id: 1 }],
          count: 1,
          more: false
        },
        headers: {
          'x-ratelimit-remaining': '999',
          'x-ratelimit-reset': (Date.now() / 1000 + 3600).toString()
        }
      };

      const axiosGet = jest.fn().mockResolvedValue(mockResponse);
      mockedAxios.create.mockReturnValue({ get: axiosGet } as any);

      const params = { reporterCode: '842' };

      // First call should make HTTP request
      await client.getTradeData(params);
      
      // Second call should use cache
      await client.getTradeData(params);

      expect(axiosGet).toHaveBeenCalledTimes(1);
    });
  });
});