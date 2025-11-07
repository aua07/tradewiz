const AnalysisEngine = require('../../analysis/analysisEngine');
const { ValidationError } = require('../../analysis/errors');

describe('Analysis Engine', () => {
  let engine;
  const mockDb = {
    getPriceStats: jest.fn(),
    savePriceStats: jest.fn(),
    saveInvoice: jest.fn()
  };
  
  beforeEach(() => {
    engine = new AnalysisEngine({
      db: mockDb,
      appDataPath: process.env.APPDATA,
      keys: {
        primary: process.env.UN_COMTRADE_PRIMARY_KEY,
        secondary: process.env.UN_COMTRADE_SECONDARY_KEY
      }
    });
  });

  test('validates invoice input', async () => {
    const invalidInvoice = {
      quantity: -1,
      declared_value: 1000
    };

    await expect(engine.analyzeInvoice(invalidInvoice))
      .rejects
      .toThrow(ValidationError);
  });

  test('analyzes valid invoice', async () => {
    const validInvoice = {
      reporter: '356',
      hs_code: '1006',
      quantity: 1000,
      quantity_unit: 'kg',
      declared_value: 1000,
      declared_currency: 'USD',
      shipment_date: '2023-01-01'
    };

    const result = await engine.analyzeInvoice(validInvoice);
    expect(result).toHaveProperty('record');
    expect(result).toHaveProperty('pfm');
    expect(result).toHaveProperty('pcm');
    expect(result).toHaveProperty('composite');
  }, 30000);

  test('handles zero quantity', async () => {
    const zeroQuantityInvoice = {
      reporter: '356',
      hs_code: '1006',
      quantity: 0,
      quantity_unit: 'kg',
      declared_value: 1000,
      declared_currency: 'USD'
    };

    await expect(engine.analyzeInvoice(zeroQuantityInvoice))
      .rejects
      .toThrow(ValidationError);
  });

  test('handles missing currency', async () => {
    const noCurrencyInvoice = {
      reporter: '356',
      hs_code: '1006',
      quantity: 1000,
      quantity_unit: 'kg',
      declared_value: 1000
    };

    const result = await engine.analyzeInvoice(noCurrencyInvoice);
    expect(result.record.declared_currency).toBe('USD');
  });

  test('handles unknown units', async () => {
    const unknownUnitInvoice = {
      reporter: '356',
      hs_code: '1006',
      quantity: 1000,
      quantity_unit: 'unknown',
      declared_value: 1000,
      declared_currency: 'USD'
    };

    await expect(engine.analyzeInvoice(unknownUnitInvoice))
      .rejects
      .toThrow(ValidationError);
  });
});