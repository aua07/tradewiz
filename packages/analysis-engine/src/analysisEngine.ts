import { randomUUID } from 'crypto';
import { ComtradeClient } from './comtradeClient';
import { CurrencyClient } from './currencyClient';
import { toStandard } from './unitConverter';
import { ValidationError, ApiError, DataError } from './errors';
import { progressManager, ProgressEventType } from './progressManager';
import type { InvoiceData, PriceStats, PFMResult, PCMResult, AnalysisResult } from './types';
import type { Database } from './db';

const DEFAULT_MIN_SAMPLES = 30;

// Validation schemas
const REQUIRED_INVOICE_FIELDS = [
  'quantity',
  'quantity_unit',
  'declared_value',
  'hs_code',
  'reporter'
] as const;

const VALID_HS_LEVELS = [2, 4, 6] as const;

function validateInvoice(invoice: InvoiceData): boolean {
  if (!invoice || typeof invoice !== 'object') {
    throw new ValidationError('Invalid invoice data', { invoice });
  }

  // Check required fields
  const missingFields = REQUIRED_INVOICE_FIELDS.filter(field => !invoice[field]);
  if (missingFields.length > 0) {
    throw new ValidationError('Missing required fields', { missingFields });
  }

  // Validate numeric fields
  if (isNaN(Number(invoice.quantity)) || Number(invoice.quantity) <= 0) {
    throw new ValidationError('Invalid quantity', { quantity: invoice.quantity });
  }

  if (isNaN(Number(invoice.declared_value)) || Number(invoice.declared_value) <= 0) {
    throw new ValidationError('Invalid declared value', { declared_value: invoice.declared_value });
  }

  // Validate HS code format
  if (!/^\d{6,}$/.test(invoice.hs_code)) {
    throw new ValidationError('Invalid HS code format', { hs_code: invoice.hs_code });
  }

  // Validate HS level
  const hsLevel = invoice.hs_level || 6 as const;
  if (!VALID_HS_LEVELS.includes(hsLevel as 2 | 4 | 6)) {
    throw new ValidationError('Invalid HS level', { hs_level: hsLevel });
  }

  return true;
}

interface AnalysisEngineConfig {
  db: Database;
  appDataPath?: string;
  keys?: {
    primary?: string;
    secondary?: string;
  };
}

export class AnalysisEngine {
  private db: Database;
  private comtradeClient: ComtradeClient;
  private currencyClient: CurrencyClient;
  private appDataPath?: string;
  private minSamples: number;

  constructor({ db, appDataPath, keys }: AnalysisEngineConfig) {
    this.db = db;
    this.comtradeClient = new ComtradeClient({
      primaryKey: process.env.UN_COMTRADE_PRIMARY || keys?.primary || null,
      secondaryKey: process.env.UN_COMTRADE_SECONDARY || keys?.secondary || null
    });
    this.currencyClient = new CurrencyClient();
    this.appDataPath = appDataPath;
    this.minSamples = DEFAULT_MIN_SAMPLES;
  }

  async fetchAndCachePriceStats(hsCode: string, reporter = '762', year: number, month: number, hsLevel = 6): Promise<PriceStats> {
    try {
      // Validate inputs
      if (!hsCode || !/^\d{6,}$/.test(hsCode)) {
        throw new ValidationError('Invalid HS code', { hsCode });
      }
      
      if (!reporter || !/^\d{1,3}$/.test(reporter)) {
        throw new ValidationError('Invalid reporter code', { reporter });
      }

      const currentYear = new Date().getFullYear();
      if (!year || year < 2000 || year > currentYear) {
        throw new ValidationError('Invalid year', { year });
      }

      if (!month || month < 1 || month > 12) {
        throw new ValidationError('Invalid month', { month });
      }

      if (!VALID_HS_LEVELS.includes(hsLevel as 2 | 4 | 6)) {
        throw new ValidationError('Invalid HS level', { hsLevel });
      }

      // Generate cache ID and check cache
      const id = `${hsLevel}_${hsCode}_${String(year)}_${String(month).padStart(2,'0')}`;
      let existing;

      try {
        existing = await this.db.getPriceStats(id);
        const TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 days
        if (existing && (Date.now() - new Date(existing.last_updated).getTime() < TTL_MS)) {
          return { id, ...existing };
        }

        // If not found in cache or expired, fetch new data
        const records = await this.comtradeClient.fetchRecords({ hsCode, reporter, year, month, hsLevel });
        const unitValues: number[] = [];

        for (const r of records) {
          const qty = Number(r.TradeQuantity || r.Quantity || 0);
          const qtyUnit = r.QuantityUnit || r.Unit || r.UnitDesc;
          const val = Number(r.TradeValue || r.Value || 0);
          const cur = r.CurrencyCode || r.Currency;
          const period = r.Period || `${year}${String(month).padStart(2,'0')}`;

          if (!qty || qty <= 0 || !val || val <= 0) continue;
          const qs = toStandard(qty, qtyUnit);
          if (!qs || !qs.value) continue;
          const dateStr = `${String(period).slice(0,4)}-${String(period).slice(4,6)}-01`;
          const valueUSD = await this.currencyClient.convertToUSD(val, cur || 'USD', dateStr);
          if (!valueUSD) continue;
          const unitValue = valueUSD / qs.value;
          if (!isFinite(unitValue) || unitValue <= 0) continue;
          unitValues.push(unitValue);
        }

        unitValues.sort((a,b) => a - b);

        const percentile = (arr: number[], q: number): number | null => {
          if (!arr || arr.length === 0) return null;
          const idx = (arr.length - 1) * q;
          const lo = Math.floor(idx);
          const hi = Math.ceil(idx);
          if (lo === hi) return arr[lo];
          return arr[lo] * (hi - idx) + arr[hi] * (idx - lo);
        };

        const mean = unitValues.length ? unitValues.reduce((s,x)=>s+x,0) / unitValues.length : null;
        const stddev = unitValues.length && mean !== null 
          ? Math.sqrt(unitValues.reduce((s,x)=>s + Math.pow(x - mean,2), 0) / unitValues.length) 
          : null;

        const stats: PriceStats = {
          id,
          hs_code: hsCode,
          year,
          month,
          sample_count: unitValues.length,
          p05: percentile(unitValues, 0.05),
          p10: percentile(unitValues, 0.10),
          p25: percentile(unitValues, 0.25),
          median: percentile(unitValues, 0.50),
          p75: percentile(unitValues, 0.75),
          p90: percentile(unitValues, 0.90),
          p95: percentile(unitValues, 0.95),
          mean,
          stddev,
          unit: 'std',
          source: 'UN COMTRADE',
          last_updated: new Date().toISOString(),
          raw_values_blob: JSON.stringify(unitValues).slice(0, 1000000)
        };

        await this.db.savePriceStats(stats);
        return stats;
        
      } catch (err) {
        throw new DataError('Failed to fetch or process price stats', { error: err instanceof Error ? err.message : String(err) });
      }
    } catch (error) {
      throw new Error(`Price stats operation failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async pfmEngine(invoiceUnitPriceUSD: number, priceStats: PriceStats | null): Promise<PFMResult> {
    try {
      if (!priceStats || priceStats.sample_count < this.minSamples) {
        return { pfm_label: 'insufficient_data', pfm_score: 0.2, pfm_stats_json: priceStats || {} };
      }

      const p05 = priceStats.p05;
      const p10 = priceStats.p10;
      const p25 = priceStats.p25;
      const median = priceStats.median;
      const p75 = priceStats.p75;
      const iqr = (p75 != null && p25 != null) ? (p75 - p25) : null;

      if (p05 != null && invoiceUnitPriceUSD < p05) {
        return { pfm_label: 'highly_suspicious', pfm_score: 0.95, pfm_stats_json: { p05, p10, median, p25, p75, iqr, sample_count: priceStats.sample_count } };
      } else if (p10 != null && invoiceUnitPriceUSD < p10) {
        return { pfm_label: 'suspicious', pfm_score: 0.8, pfm_stats_json: { p05, p10, median, p25, p75, iqr, sample_count: priceStats.sample_count } };
      } else if (iqr != null && median != null) {
        const lower = median - 1.5 * iqr;
        if (invoiceUnitPriceUSD < lower) {
          return { pfm_label: 'possible_anomaly', pfm_score: 0.6, pfm_stats_json: { median, iqr, lower, sample_count: priceStats.sample_count } };
        }
      }
      return { pfm_label: 'normal', pfm_score: 0.1, pfm_stats_json: { median, sample_count: priceStats.sample_count } };
    } catch (err) {
      throw new Error(`PFM Engine failure: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async pcmEngine(params: {
    hsCode: string;
    reporter: string;
    partner: string;
    year: number;
    month: number;
    invoiceQuantityStandard: number;
    invoiceDeclaredValueUSD: number;
  }): Promise<PCMResult> {
    try {
      const { hsCode, reporter, partner, year, month, invoiceQuantityStandard, invoiceDeclaredValueUSD } = params;
      const mirrorRecords = await this.comtradeClient.fetchRecords({ hsCode, reporter: partner, year, month, hsLevel: 6, max: 25000 });
      let sumVal = 0;
      let sumQtyStd = 0;

      for (const r of mirrorRecords) {
        const qty = Number(r.TradeQuantity || 0);
        const qtyUnit = r.QuantityUnit || r.Unit || r.UnitDesc;
        const val = Number(r.TradeValue || 0);
        const cur = r.CurrencyCode || 'USD';
        if (!qty || qty <=0 || !val || val <=0) continue;
        const qs = toStandard(qty, qtyUnit);
        if (!qs || !qs.value) continue;
        const period = r.Period || `${year}${String(month).padStart(2,'0')}`;
        const dateStr = `${String(period).slice(0,4)}-${String(period).slice(4,6)}-01`;
        const valueUSD = await this.currencyClient.convertToUSD(val, cur, dateStr);
        if (!valueUSD) continue;
        sumVal += valueUSD;
        sumQtyStd += qs.value;
      }

      if (!sumQtyStd || sumQtyStd <= 0) {
        return { pcm_label: 'insufficient_data', pcm_score: 0.2, pcm_metrics_json: {} };
      }

      const partner_unit_price = sumVal / sumQtyStd;
      const expected_value = partner_unit_price * invoiceQuantityStandard;
      const diff = expected_value - invoiceDeclaredValueUSD;
      const ratio = diff / Math.max(expected_value, 1);

      if (ratio > 0.25 && diff > 10000) {
        return { pcm_label: 'highly_suspicious', pcm_score: 0.9, pcm_metrics_json: { partner_unit_price, expected_value, diff, ratio } };
      } else if (ratio > 0.10 && diff > 2000) {
        return { pcm_label: 'suspicious', pcm_score: 0.7, pcm_metrics_json: { partner_unit_price, expected_value, diff, ratio } };
      }
      return { pcm_label: 'normal', pcm_score: 0.1, pcm_metrics_json: { partner_unit_price, expected_value, diff, ratio } };
    } catch (err) {
      return { pcm_label: 'insufficient_data', pcm_score: 0.2, pcm_metrics_json: { error: String(err) } };
    }
  }

  async analyzeInvoice(invoice: InvoiceData, operationId?: string): Promise<AnalysisResult> {
    try {
      if (operationId) {
        progressManager.emit(operationId, ProgressEventType.ANALYSIS_START, {
          message: 'Starting invoice analysis...',
          total: 100
        });
      }

      validateInvoice(invoice);

      progressManager.emit(operationId, ProgressEventType.ANALYSIS_STEP, {
        step: 'normalizing_units',
        message: 'Normalizing quantity units...',
        progress: 5
      });

      const qs = toStandard(invoice.quantity, invoice.quantity_unit);
      if (!qs || !qs.value) {
        throw new Error('Unable to normalize quantity unit. Please provide unit in kg/g/ton/pcs/m3 etc.');
      }
      const quantityStandard = qs.value;

      progressManager.emit(operationId, ProgressEventType.ANALYSIS_STEP, {
        step: 'converting_currency',
        message: 'Converting currency to USD...',
        progress: 15
      });

      const dateForRate = invoice.shipment_date ? invoice.shipment_date : new Date().toISOString().slice(0,10);
      const declaredUSD = await this.currencyClient.convertToUSD(
        Number(invoice.declared_value), 
        invoice.declared_currency || 'USD',
        dateForRate
      );
      if (!declaredUSD) {
        throw new Error('Unable to convert declared value to USD. Currency API failure.');
      }

      const invoiceUnitPriceUSD = declaredUSD / quantityStandard;

      const year = Number(invoice.shipment_date ? invoice.shipment_date.slice(0,4) : new Date().getFullYear());
      const month = Number(invoice.shipment_date ? invoice.shipment_date.slice(5,7) : (new Date().getMonth()+1));

      progressManager.emit(operationId, ProgressEventType.ANALYSIS_STEP, {
        step: 'fetching_price_stats',
        message: 'Fetching price statistics from UN Comtrade...',
        progress: 25
      });

      let priceStats: PriceStats | null = null;
      try {
        priceStats = await this.fetchAndCachePriceStats(invoice.hs_code, invoice.reporter, year, month, invoice.hs_level || 6);
        if (!priceStats || priceStats.sample_count < this.minSamples) {
          priceStats = await this.fetchAndCachePriceStats(invoice.hs_code, '0', year, month, invoice.hs_level || 6);
        }
      } catch (err) {
        priceStats = null;
      }

      progressManager.emit(operationId, ProgressEventType.ANALYSIS_STEP, {
        step: 'running_pfm',
        message: 'Running Price Fairness Model analysis...',
        progress: 50
      });

      const pfm = await this.pfmEngine(invoiceUnitPriceUSD, priceStats);

      progressManager.emit(operationId, ProgressEventType.ANALYSIS_STEP, {
        step: 'running_pcm',
        message: 'Running Partner Comparison Model analysis...',
        progress: 75
      });

      const pcm = await this.pcmEngine({
        hsCode: invoice.hs_code,
        reporter: invoice.reporter,
        partner: invoice.partner_country_iso3 || '0',
        year,
        month,
        invoiceQuantityStandard: quantityStandard,
        invoiceDeclaredValueUSD: declaredUSD
      });

      progressManager.emit(operationId, ProgressEventType.ANALYSIS_STEP, {
        step: 'calculating_score',
        message: 'Calculating composite risk score...',
        progress: 85
      });

      const metaScore = 0;
      const wpfm = 0.55, wpcm = 0.35, wmeta = 0.10;
      const composite = (wpfm * pfm.pfm_score) + (wpcm * pcm.pcm_score) + (wmeta * metaScore);

      const label = composite >= 0.75 ? 'high' : composite >= 0.5 ? 'medium' : composite >= 0.25 ? 'low' : 'normal';

      const record = {
        id: invoice.id || randomUUID(),
        reporter: invoice.reporter,
        hs_code: invoice.hs_code,
        hs_level: invoice.hs_level || 6,
        description: invoice.description || null,
        quantity: Number(invoice.quantity),
        quantity_unit: invoice.quantity_unit,
        quantity_standard: quantityStandard,
        declared_value: Number(invoice.declared_value),
        declared_currency: invoice.declared_currency || 'USD',
        declared_value_usd: declaredUSD,
        partner_country_iso3: invoice.partner_country_iso3 || null,
        shipment_date: invoice.shipment_date || null,
        evidence_path: invoice.evidence_path || null,
        lc_number: invoice.lc_number || null,
        created_at: new Date().toISOString(),
        status: label === 'high' ? 'flagged' : 'pending',
        pfm_label: pfm.pfm_label,
        pfm_score: pfm.pfm_score,
        pfm_stats_json: JSON.stringify(pfm.pfm_stats_json),
        pcm_label: pcm.pcm_label,
        pcm_score: pcm.pcm_score,
        pcm_metrics_json: JSON.stringify(pcm.pcm_metrics_json),
        composite_score: composite,
        analysis_timestamp: new Date().toISOString()
      };

      progressManager.emit(operationId, ProgressEventType.ANALYSIS_STEP, {
        step: 'saving_invoice',
        message: 'Saving invoice to database...',
        progress: 95
      });

      // save invoice (async)
      await this.db.saveInvoice(record);

      if (operationId) {
        progressManager.emit(operationId, ProgressEventType.ANALYSIS_COMPLETE, {
          message: 'Analysis complete!',
          progress: 100
        });
      }

      return { record, pfm, pcm, composite, label, invoiceUnitPriceUSD, priceStats };
    } catch (err) {
      throw new Error(`Invoice analysis failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}