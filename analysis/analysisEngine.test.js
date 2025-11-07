// analysis/analysisEngine.test.js
const AnalysisEngine = require('./analysisEngine');
const { ValidationError, ApiError, DataError } = require('./errors');

// Mock DB
class MockDB {
  constructor() {
    this.priceStats = new Map();
    this.invoices = new Map();
  }

  async getPriceStats(id) {
    return this.priceStats.get(id);
  }

  async savePriceStats(stats) {
    this.priceStats.set(stats.id, stats);
  }

  async saveInvoice(invoice) {
    this.invoices.set(invoice.id, invoice);
  }

  async migrate() {
    return true;
  }
}

describe('AnalysisEngine', () => {
  let engine;
  let db;

  beforeEach(() => {
    db = new MockDB();
    engine = new AnalysisEngine({
      db,
      appDataPath: '/tmp/test',
      keys: {
        primary: 'test-key-1',
        secondary: 'test-key-2'
      }
    });
  });

  describe('PFM Calculations', () => {
    const samplePriceStats = {
      id: 'test_stats',
      sample_count: 100,
      p05: 10,
      p10: 15,
      p25: 25,
      median: 50,
      p75: 75,
      p90: 90,
      p95: 95,
      mean: 50,
      stddev: 20
    };

    test('identifies highly suspicious prices', async () => {
      const result = await engine.pfmEngine(5, samplePriceStats);
      expect(result.pfm_label).toBe('highly_suspicious');
      expect(result.pfm_score).toBeGreaterThan(0.9);
    });

    test('identifies suspicious prices', async () => {
      const result = await engine.pfmEngine(12, samplePriceStats);
      expect(result.pfm_label).toBe('suspicious');
      expect(result.pfm_score).toBeGreaterThan(0.7);
    });

    test('identifies normal prices', async () => {
      const result = await engine.pfmEngine(50, samplePriceStats);
      expect(result.pfm_label).toBe('normal');
      expect(result.pfm_score).toBeLessThan(0.5);
    });

    test('handles insufficient data', async () => {
      const result = await engine.pfmEngine(50, { ...samplePriceStats, sample_count: 20 });
      expect(result.pfm_label).toBe('insufficient_data');
    });
  });

  describe('PCM Calculations', () => {
    const sampleParams = {
      hsCode: '847130',
      reporter: '842',
      partner: '156',
      year: 2023,
      month: 10,
      invoiceQuantityStandard: 1000,
      invoiceDeclaredValueUSD: 50000
    };

    // Mock the ComtradeClient for testing
    beforeEach(() => {
      engine.comtradeClient.fetchRecords = jest.fn().mockResolvedValue([
        {
          TradeQuantity: 2000,
          QuantityUnit: 'kg',
          TradeValue: 150000,
          CurrencyCode: 'USD'
        },
        {
          TradeQuantity: 3000,
          QuantityUnit: 'kg',
          TradeValue: 225000,
          CurrencyCode: 'USD'
        }
      ]);
    });

    test('identifies significant price mismatch', async () => {
      const result = await engine.pcmEngine(sampleParams);
      expect(result.pcm_label).toBe('highly_suspicious');
      expect(result.pcm_score).toBeGreaterThan(0.8);
    });

    test('calculates partner unit price correctly', async () => {
      const result = await engine.pcmEngine(sampleParams);
      expect(result.pcm_metrics_json.partner_unit_price).toBeCloseTo(75); // (150000 + 225000) / (2000 + 3000)
    });

    test('handles empty mirror data', async () => {
      engine.comtradeClient.fetchRecords = jest.fn().mockResolvedValue([]);
      const result = await engine.pcmEngine(sampleParams);
      expect(result.pcm_label).toBe('insufficient_data');
    });

    test('handles API errors gracefully', async () => {
      engine.comtradeClient.fetchRecords = jest.fn().mockRejectedValue(new Error('API Error'));
      const result = await engine.pcmEngine(sampleParams);
      expect(result.pcm_label).toBe('error');
    });
  });

  describe('Full Invoice Analysis', () => {
    const sampleInvoice = {
      quantity: 1000,
      quantity_unit: 'kg',
      declared_value: 25000,
      declared_currency: 'USD',
      hs_code: '847130',
      reporter: '842',
      partner_country_iso3: '156',
      shipment_date: '2023-10-15'
    };

    test('performs complete analysis', async () => {
      const result = await engine.analyzeInvoice(sampleInvoice);
      
      expect(result).toHaveProperty('record');
      expect(result).toHaveProperty('pfm');
      expect(result).toHaveProperty('pcm');
      expect(result).toHaveProperty('composite');
      expect(result).toHaveProperty('label');
      
      expect(result.record).toHaveProperty('id');
      expect(result.record).toHaveProperty('quantity_standard');
      expect(result.record).toHaveProperty('declared_value_usd');
      expect(result.record).toHaveProperty('composite_score');
    });

    test('validates invoice data', async () => {
      const invalidInvoice = { ...sampleInvoice, quantity: -1000 };
      await expect(engine.analyzeInvoice(invalidInvoice)).rejects.toThrow(ValidationError);
    });

    test('handles currency conversion', async () => {
      const eurInvoice = { ...sampleInvoice, declared_currency: 'EUR' };
      const result = await engine.analyzeInvoice(eurInvoice);
      expect(result.record.declared_value_usd).toBeGreaterThan(0);
    });

    test('combines PFM and PCM scores correctly', async () => {
      const result = await engine.analyzeInvoice(sampleInvoice);
      expect(result.composite).toBeGreaterThanOrEqual(0);
      expect(result.composite).toBeLessThanOrEqual(1);
    });
  });
});