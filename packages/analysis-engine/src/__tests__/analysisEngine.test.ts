import { AnalysisEngine } from '../analysisEngine';
import { Database } from '../db';
import { ValidationError } from '../errors';
import type { InvoiceData, PriceStats } from '../types';

// Mock database
const mockDb: Database = {
  getPriceStats: jest.fn(),
  savePriceStats: jest.fn(),
  saveInvoice: jest.fn(),
};

// Mock global fetch
global.fetch = jest.fn();

describe('AnalysisEngine', () => {
  let engine: AnalysisEngine;

  beforeEach(() => {
    jest.clearAllMocks();
    engine = new AnalysisEngine({ db: mockDb });
  });

  describe('validateInvoice', () => {
    const validInvoice: InvoiceData = {
      quantity: 1000,
      quantity_unit: 'KG',
      declared_value: 5000,
      hs_code: '847130',
      reporter: '156',
    };

    it('should accept valid invoice data', async () => {
      const result = await engine.analyzeInvoice(validInvoice);
      expect(result).toBeTruthy();
    });

    it('should reject invoice without required fields', async () => {
      const invalidInvoice = { ...validInvoice };
      delete (invalidInvoice as any).quantity;
      await expect(engine.analyzeInvoice(invalidInvoice)).rejects.toThrow(ValidationError);
    });

    it('should reject invalid HS code format', async () => {
      const invalidInvoice = {
        ...validInvoice,
        hs_code: '12345', // Too short
      };
      await expect(engine.analyzeInvoice(invalidInvoice)).rejects.toThrow(ValidationError);
    });

    it('should reject negative quantities', async () => {
      const invalidInvoice = {
        ...validInvoice,
        quantity: -100,
      };
      await expect(engine.analyzeInvoice(invalidInvoice)).rejects.toThrow(ValidationError);
    });

    it('should reject negative declared values', async () => {
      const invalidInvoice = {
        ...validInvoice,
        declared_value: -5000,
      };
      await expect(engine.analyzeInvoice(invalidInvoice)).rejects.toThrow(ValidationError);
    });
  });

  describe('pfmEngine', () => {
    const mockPriceStats: PriceStats = {
      id: 'test',
      hs_code: '847130',
      year: 2025,
      month: 11,
      sample_count: 100,
      p05: 10,
      p10: 20,
      p25: 30,
      median: 50,
      p75: 70,
      p90: 80,
      p95: 90,
      mean: 50,
      stddev: 20,
      unit: 'std',
      source: 'test',
      last_updated: new Date().toISOString(),
    };

    it('should identify highly suspicious prices', async () => {
      const result = await engine.pfmEngine(5, mockPriceStats);
      expect(result.pfm_label).toBe('highly_suspicious');
      expect(result.pfm_score).toBeGreaterThan(0.9);
    });

    it('should identify suspicious prices', async () => {
      const result = await engine.pfmEngine(15, mockPriceStats);
      expect(result.pfm_label).toBe('suspicious');
      expect(result.pfm_score).toBeGreaterThan(0.7);
    });

    it('should identify normal prices', async () => {
      const result = await engine.pfmEngine(50, mockPriceStats);
      expect(result.pfm_label).toBe('normal');
      expect(result.pfm_score).toBeLessThan(0.5);
    });

    it('should handle insufficient data', async () => {
      const result = await engine.pfmEngine(50, {
        ...mockPriceStats,
        sample_count: 5, // Below minimum
      });
      expect(result.pfm_label).toBe('insufficient_data');
    });
  });

  describe('pcmEngine', () => {
    beforeEach(() => {
      (fetch as jest.Mock).mockImplementation(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({
          data: [
            {
              TradeQuantity: 1000,
              TradeValue: 50000,
              QuantityUnit: 'KG',
              CurrencyCode: 'USD',
            }
          ]
        })
      }));
    });

    it('should detect highly suspicious mirror trade discrepancy', async () => {
      const result = await engine.pcmEngine({
        hsCode: '847130',
        reporter: '156',
        partner: '842',
        year: 2025,
        month: 11,
        invoiceQuantityStandard: 1000,
        invoiceDeclaredValueUSD: 25000 // Much lower than mirror value
      });

      expect(result.pcm_label).toBe('highly_suspicious');
      expect(result.pcm_score).toBeGreaterThan(0.8);
    });

    it('should identify normal trade values', async () => {
      const result = await engine.pcmEngine({
        hsCode: '847130',
        reporter: '156',
        partner: '842',
        year: 2025,
        month: 11,
        invoiceQuantityStandard: 1000,
        invoiceDeclaredValueUSD: 48000 // Close to mirror value
      });

      expect(result.pcm_label).toBe('normal');
      expect(result.pcm_score).toBeLessThan(0.5);
    });

    it('should handle missing mirror data', async () => {
      (fetch as jest.Mock).mockImplementation(() => Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ data: [] })
      }));

      const result = await engine.pcmEngine({
        hsCode: '847130',
        reporter: '156',
        partner: '842',
        year: 2025,
        month: 11,
        invoiceQuantityStandard: 1000,
        invoiceDeclaredValueUSD: 50000
      });

      expect(result.pcm_label).toBe('insufficient_data');
    });
  });
});