PRAGMA foreign_keys = OFF;
BEGIN TRANSACTION;

CREATE TABLE invoices (
  id TEXT PRIMARY KEY,
  reporter TEXT,
  hs_code TEXT,
  hs_level INTEGER,
  description TEXT,
  quantity REAL,
  quantity_unit TEXT,
  quantity_standard REAL,
  declared_value REAL,
  declared_currency TEXT,
  declared_value_usd REAL,
  partner_country_iso3 TEXT,
  shipment_date TEXT,
  evidence_path TEXT,
  lc_number TEXT,
  created_at TEXT,
  status TEXT,
  pfm_label TEXT,
  pfm_score REAL,
  pfm_stats_json TEXT,
  pcm_label TEXT,
  pcm_score REAL,
  pcm_metrics_json TEXT,
  composite_score REAL,
  analysis_timestamp TEXT
);

CREATE TABLE price_stats (
  id TEXT PRIMARY KEY,
  hs_code TEXT,
  year INTEGER,
  month INTEGER,
  sample_count INTEGER,
  p05 REAL, p10 REAL, p25 REAL, median REAL, p75 REAL, p90 REAL, p95 REAL,
  mean REAL,
  stddev REAL,
  unit TEXT,
  source TEXT,
  last_updated TEXT,
  raw_values_blob BLOB
);

CREATE INDEX idx_price_stats_hs ON price_stats(hs_code);

COMMIT;
