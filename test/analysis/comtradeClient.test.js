const ComtradeClient = require('../../analysis/comtradeClient');

describe('Comtrade Client', () => {
  let client;

  beforeEach(() => {
    client = new ComtradeClient({
      primaryKey: process.env.UN_COMTRADE_PRIMARY_KEY,
      secondaryKey: process.env.UN_COMTRADE_SECONDARY_KEY
    });
  });

  test('fetches trade records successfully', async () => {
    const records = await client.fetchRecords({
      hsCode: '1006',
      reporter: '356',
      year: 2023,
      month: 1,
      hsLevel: 6
    });
    expect(Array.isArray(records)).toBe(true);
    expect(records.length).toBeGreaterThan(0);
  });

  test('handles invalid HS code', async () => {
    await expect(client.fetchRecords({
      hsCode: 'invalid',
      reporter: '356',
      year: 2023,
      month: 1
    })).rejects.toThrow();
  });

  test('handles future dates', async () => {
    await expect(client.fetchRecords({
      hsCode: '1006',
      reporter: '356',
      year: 2030,
      month: 1
    })).rejects.toThrow();
  });

  test('handles invalid reporter', async () => {
    const records = await client.fetchRecords({
      hsCode: '1006',
      reporter: '999',
      year: 2023,
      month: 1
    });
    expect(records).toEqual([]);
  });
});