const Database = require('../../analysis/db');
const path = require('path');
const fs = require('fs');

describe('Database', () => {
  let db;
  let dbPath;
  
  beforeEach(async () => {
    dbPath = path.join(process.env.APPDATA || '.', 'test-db.sqlite');
    db = new Database(dbPath);
    await db.init();
  });

  afterEach(async () => {
    await db.close();
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
    }
  });

  describe('Price Statistics', () => {
    const testStats = {
      hs_code: '1006',
      reporter: '356',
      period: '202301',
      avg_price: 1.25,
      median_price: 1.20,
      min_price: 0.90,
      max_price: 1.60,
      std_dev: 0.15,
      sample_size: 100
    };

    test('saves and retrieves price statistics', async () => {
      await db.savePriceStats(testStats);
      
      const retrieved = await db.getPriceStats(
        testStats.hs_code,
        testStats.reporter,
        testStats.period
      );
      
      expect(retrieved).toMatchObject(testStats);
    });

    test('updates existing price statistics', async () => {
      await db.savePriceStats(testStats);
      
      const updatedStats = {
        ...testStats,
        avg_price: 1.30,
        sample_size: 150
      };
      
      await db.savePriceStats(updatedStats);
      
      const retrieved = await db.getPriceStats(
        testStats.hs_code,
        testStats.reporter,
        testStats.period
      );
      
      expect(retrieved).toMatchObject(updatedStats);
    });

    test('returns null for non-existent statistics', async () => {
      const retrieved = await db.getPriceStats('0000', '000', '200001');
      expect(retrieved).toBeNull();
    });
  });

  describe('Invoice Records', () => {
    const testInvoice = {
      hs_code: '1006',
      reporter: '356',
      quantity: 1000,
      quantity_unit: 'kg',
      declared_value: 1250,
      declared_currency: 'USD',
      shipment_date: '2023-01-15',
      analysis_date: new Date().toISOString(),
      pfm: 0.95,
      pcm: 1.05,
      composite: 1.00
    };

    test('saves and retrieves invoice records', async () => {
      const id = await db.saveInvoice(testInvoice);
      expect(typeof id).toBe('number');
      
      const retrieved = await db.getInvoice(id);
      expect(retrieved).toMatchObject({
        ...testInvoice,
        id
      });
    });

    test('retrieves invoice history by HS code', async () => {
      await db.saveInvoice(testInvoice);
      await db.saveInvoice({
        ...testInvoice,
        shipment_date: '2023-02-15'
      });
      
      const history = await db.getInvoiceHistory(
        testInvoice.hs_code,
        testInvoice.reporter,
        '2023-01-01',
        '2023-12-31'
      );
      
      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBe(2);
      history.forEach(record => {
        expect(record.hs_code).toBe(testInvoice.hs_code);
        expect(record.reporter).toBe(testInvoice.reporter);
      });
    });

    test('handles date ranges with no data', async () => {
      const history = await db.getInvoiceHistory(
        testInvoice.hs_code,
        testInvoice.reporter,
        '2022-01-01',
        '2022-12-31'
      );
      
      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBe(0);
    });
  });

  describe('Error Handling', () => {
    test('handles invalid database path', async () => {
      const invalidDb = new Database('/invalid/path/db.sqlite');
      await expect(invalidDb.init()).rejects.toThrow();
    });

    test('handles database corruption', async () => {
      // Write invalid data to corrupt the database
      fs.writeFileSync(dbPath, 'corrupted data');
      
      const corruptedDb = new Database(dbPath);
      await expect(corruptedDb.init()).rejects.toThrow();
    });

    test('handles concurrent access', async () => {
      const db2 = new Database(dbPath);
      await db2.init();
      
      // Both instances should be able to read/write
      const testStats = {
        hs_code: '1006',
        reporter: '356',
        period: '202301',
        avg_price: 1.25,
        median_price: 1.20,
        min_price: 0.90,
        max_price: 1.60,
        std_dev: 0.15,
        sample_size: 100
      };
      
      await Promise.all([
        db.savePriceStats(testStats),
        db2.savePriceStats({...testStats, period: '202302'})
      ]);
      
      await db2.close();
    });
  });
});