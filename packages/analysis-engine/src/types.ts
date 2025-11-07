// Types for analysis engine

export interface InvoiceData {
  id?: string;
  reporter: string;
  hs_code: string;
  hs_level?: number;
  description?: string;
  quantity: number;
  quantity_unit: string;
  declared_value: number;
  declared_currency?: string;
  partner_country_iso3?: string;
  shipment_date?: string;
  evidence_path?: string;
  lc_number?: string;
}

export interface PriceStats {
  id: string;
  hs_code: string;
  year: number;
  month: number;
  sample_count: number;
  p05: number | null;
  p10: number | null;
  p25: number | null;
  median: number | null;
  p75: number | null;
  p90: number | null;
  p95: number | null;
  mean: number | null;
  stddev: number | null;
  unit: string;
  source: string;
  last_updated: string;
  raw_values_blob?: string;
}

export interface PFMResult {
  pfm_label: 'highly_suspicious' | 'suspicious' | 'possible_anomaly' | 'normal' | 'insufficient_data';
  pfm_score: number;
  pfm_stats_json: Record<string, any>;
}

export interface PCMResult {
  pcm_label: 'highly_suspicious' | 'suspicious' | 'normal' | 'insufficient_data';
  pcm_score: number;
  pcm_metrics_json: Record<string, any>;
}

export interface AnalysisResult {
  record: InvoiceData & {
    status: string;
    pfm_label: string;
    pfm_score: number;
    pfm_stats_json: string;
    pcm_label: string;
    pcm_score: number;
    pcm_metrics_json: string;
    composite_score: number;
    analysis_timestamp: string;
  };
  pfm: PFMResult;
  pcm: PCMResult;
  composite: number;
  label: string;
  invoiceUnitPriceUSD: number;
  priceStats: PriceStats | null;
}

export interface ComtradeRecord {
  // Required fields for price analysis
  TradeQuantity?: number;
  TradeValue?: number;
  QuantityUnit?: string;
  CurrencyCode?: string;
  Period?: string;
  // Alternative field names from some endpoints
  Quantity?: number;
  Value?: number;
  Unit?: string;
  UnitDesc?: string;
  Currency?: string;
}

export interface ComtradeOptions {
  hsCode: string;
  reporter?: string;
  partner?: string;
  year: number;
  month: number;
  hsLevel?: number;
  max?: number;
}