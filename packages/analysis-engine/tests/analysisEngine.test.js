import { analysisEngine } from '../analysisEngine';
import { mockTradeData } from '../__mocks__/tradeData';

describe('Analysis Engine', () => {
  describe('Price Filter Method', () => {
    test('detects over-invoicing', async () => {
      const result = await analysisEngine.analyzePriceFilter({
        data: mockTradeData.overInvoiced,
        threshold: 0.5
      });
      
      expect(result.anomalies).toBeDefined();
      expect(result.anomalies.length).toBeGreaterThan(0);
      expect(result.anomalies[0].type).toBe('over-invoicing');
    });

    test('detects under-invoicing', async () => {
      const result = await analysisEngine.analyzePriceFilter({
        data: mockTradeData.underInvoiced,
        threshold: 0.5
      });

      expect(result.anomalies).toBeDefined();
      expect(result.anomalies.length).toBeGreaterThan(0);
      expect(result.anomalies[0].type).toBe('under-invoicing');
    });

    test('handles normal price variations', async () => {
      const result = await analysisEngine.analyzePriceFilter({
        data: mockTradeData.normal,
        threshold: 0.5
      });

      expect(result.anomalies).toBeDefined();
      expect(result.anomalies.length).toBe(0);
    });
  });

  describe('Partner Country Method', () => {
    test('identifies partner mismatches', async () => {
      const result = await analysisEngine.analyzePartnerCountry({
        data: mockTradeData.partnerMismatch,
        threshold: 0.3
      });

      expect(result.mismatches).toBeDefined();
      expect(result.mismatches.length).toBeGreaterThan(0);
    });

    test('calculates trade gaps correctly', async () => {
      const result = await analysisEngine.analyzePartnerCountry({
        data: mockTradeData.tradeGap,
        threshold: 0.3
      });

      expect(result.gaps).toBeDefined();
      expect(result.gaps.total).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    test('handles missing data gracefully', async () => {
      await expect(analysisEngine.analyzePriceFilter({
        data: [],
        threshold: 0.5
      })).rejects.toThrow('No data provided for analysis');
    });

    test('validates input parameters', async () => {
      await expect(analysisEngine.analyzePriceFilter({
        data: mockTradeData.normal,
        threshold: -1
      })).rejects.toThrow('Invalid threshold value');
    });
  });

  describe('Progress Tracking', () => {
    test('emits progress events', async () => {
      const progressCallback = jest.fn();
      analysisEngine.on('progress', progressCallback);

      await analysisEngine.analyzePriceFilter({
        data: mockTradeData.large,
        threshold: 0.5
      });

      expect(progressCallback).toHaveBeenCalled();
      expect(progressCallback.mock.calls[0][0]).toHaveProperty('percentage');
    });
  });
});