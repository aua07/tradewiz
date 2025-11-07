// test-invoice.js
// Tiny offline unit test for AnalysisEngine.
// Usage: node test-invoice.js

const path = require('path');
const fs = require('fs');

async function runTest() {
  try {
    const DBClass = require('./analysis/db');
    const AnalysisEngine = require('./analysis/analysisEngine');

    // 1) Create an in-memory DB instance and run migrations
    // better-sqlite3 accepts ':memory:' for in-memory DB
    const dbPath = ':memory:';
    const db = new DBClass(dbPath);
    await db.migrate();
    console.log('[TEST] In-memory DB migrated');

    // 2) Instantiate engine with DB. Provide no keys so secure store fallback won't be used.
    const engine = new AnalysisEngine({
      db,
      appDataPath: path.join(process.cwd(), '.testdata'),
      keys: { primary: null, secondary: null },
      masterPassphrase: null,
      logger: {
        info: (...args) => console.log('[engine][info]', ...args),
        warn: (...args) => console.warn('[engine][warn]', ...args),
        error: (...args) => console.error('[engine][error]', ...args)
      }
    });

    // Wait for engine to initialize its clients
    if (engine._initPromise) await engine._initPromise;
    console.log('[TEST] Engine initialized (clients ready)');

    // 3) Mock fetchAndCachePriceStats so PFM has deterministic percentiles
    engine.fetchAndCachePriceStats = async (hsCode, reporter, year, month, hsLevel) => {
      console.log(`[TEST] mocked fetchAndCachePriceStats called for hs=${hsCode}, reporter=${reporter}, ${year}-${month}`);
      // Return a stats object with > MIN_SAMPLES to trigger PFM logic
      return {
        id: `${hsLevel}_${hsCode}_${year}_${String(month).padStart(2,'0')}`,
        sample_count: 50,
        p05: 1.0,
        p10: 2.0,
        p25: 3.0,
        median: 5.0,
        p75: 8.0,
        p90: 12.0,
        p95: 15.0,
        mean: 6.0,
        stddev: 2.5,
        unit: 'kg',
        source: 'MOCK',
        last_updated: new Date().toISOString()
      };
    };

    // 4) Mock comtradeClient.fetchRecords used by pcmEngine to produce partner exports
    engine.comtradeClient = {
      fetchRecords: async ({ hsCode, reporter, year, month, hsLevel, max }) => {
        console.log(`[TEST] mocked comtradeClient.fetchRecords: hs=${hsCode}, reporter=${reporter}, year=${year}, month=${month}`);
        // Return array of mirror records with TradeQuantity and TradeValue fields
        // Example: partner reports exporting 100 units at total value 500 (currency USD)
        return [
          {
            TradeQuantity: 100,
            QuantityUnit: 'kg',
            TradeValue: 500,
            CurrencyCode: 'USD',
            Period: `${String(year)}${String(month).padStart(2,'0')}`
          },
          // add second record (optional) to simulate aggregation:
          {
            TradeQuantity: 50,
            QuantityUnit: 'kg',
            TradeValue: 300,
            CurrencyCode: 'USD',
            Period: `${String(year)}${String(month).padStart(2,'0')}`
          }
        ];
      }
    };

    // 5) Mock currencyClient.convertToUSD (identity for USD, otherwise use simple mapping)
    engine.currencyClient = {
      convertToUSD: async (amount, fromCurrency, dateStr) => {
        // For test we assume currency is USD or already converted; if other currency, simulate a rate
        if (!fromCurrency || String(fromCurrency).toUpperCase() === 'USD') return Number(amount);
        // simple fake rates for the test: treat EUR=1.1 USD, BDT=0.0118 USD etc.
        const c = String(fromCurrency).toUpperCase();
        const rates = { EUR: 1.1, BDT: 0.0118, GBP: 1.3 };
        const rate = rates[c] || 1.0;
        return Number(amount) * rate;
      }
    };

    // 6) Build a test invoice that should be flagged by PFM if unit price below p05
    const invoice = {
      reporter: '050', // Bangladesh numeric code as string
      hs_code: '100590', // example HS
      hs_level: 6,
      description: 'Test commodity',
      quantity: 100, // 100 kg
      quantity_unit: 'kg',
      declared_value: 80, // USD 80 total -> unit price 0.8 USD/kg (below p05=1.0)
      declared_currency: 'USD',
      partner_country_iso3: 'CHN',
      shipment_date: '2023-06-15'
    };

    // 7) Run analysis
    console.log('[TEST] Running analyzeInvoice with test invoice:', invoice);
    const out = await engine.analyzeInvoice(invoice);
    console.log('[TEST] Analysis result:');
    console.log(JSON.stringify(out, null, 2));

    // 8) Inspect DB saved invoice row
    const saved = db.db.prepare('SELECT * FROM invoices WHERE id = ?').get(out.record.id);
    console.log('[TEST] Saved invoice record (db):');
    console.log(saved);

    // 9) Generate audit packet (PDF) to verify that code path too
    try {
      const pdfPath = await engine.generateAuditPacket(out.record.id);
      console.log('[TEST] Audit packet generated at:', pdfPath);
    } catch (e) {
      console.warn('[TEST] Audit packet generation failed (may be fine in CI):', e.message || e);
    }

    console.log('[TEST] Done.');
    process.exit(0);
  } catch (err) {
    console.error('[TEST] Error running test:', err);
    process.exit(2);
  }
}

runTest();
