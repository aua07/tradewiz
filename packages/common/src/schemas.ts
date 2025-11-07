import { z } from 'zod';

export type BufferSource = ArrayBuffer | ArrayBufferView;

// Basic Types
export const DateSchema = z.union([z.string(), z.date()]);
export const CommodityCodeSchema = z.string().regex(/^\d{2,6}$/);
export const CountryCodeSchema = z.string().length(3);
export const YearSchema = z.number().int().min(2000).max(new Date().getFullYear());

// Invoice Schema
export const InvoiceSchema = z.object({
  id: z.string().optional(),
  reporter: z.string(),
  hs_code: z.string().regex(/^\d{6,}$/),
  hs_level: z.number().int().min(2).max(6).default(6),
  description: z.string().optional(),
  quantity: z.number().positive(),
  quantity_unit: z.string(),
  declared_value: z.number().positive(),
  declared_currency: z.string().default('USD'),
  partner_country_iso3: z.string().optional(),
  shipment_date: z.string().optional(),
  evidence_path: z.string().optional(),
  lc_number: z.string().optional(),
});

// Trade Flow Types
export const TradeFlowSchema = z.object({
  year: YearSchema,
  period: z.number().int().min(1).max(12),
  reporterCode: CountryCodeSchema,
  partnerCode: CountryCodeSchema,
  commodityCode: CommodityCodeSchema,
  tradeFlow: z.enum(['import', 'export', 're-export', 're-import']),
  quantity: z.number().nonnegative(),
  netWeight: z.number().nonnegative(),
  value: z.number().nonnegative(),
});

// Analysis Configuration
export const AnalysisConfigSchema = z.object({
  startYear: YearSchema,
  endYear: YearSchema,
  reporterCode: CountryCodeSchema,
  commodityCode: CommodityCodeSchema,
  tradeFlow: z.enum(['import', 'export']),
  minTransactions: z.number().int().min(1).optional(),
  thresholdPercentage: z.number().min(0).max(100).optional(),
});

// Analysis Results
export const PriceAnalysisResultSchema = z.object({
  year: YearSchema,
  period: z.number().int().min(1).max(12),
  averagePrice: z.number().nonnegative(),
  medianPrice: z.number().nonnegative(),
  standardDeviation: z.number().nonnegative(),
  outliers: z.array(TradeFlowSchema),
  sampleSize: z.number().int().positive(),
});

export const AnalysisResultSchema = z.object({
  config: AnalysisConfigSchema,
  results: z.array(PriceAnalysisResultSchema),
  timestamp: z.date(),
  version: z.string(),
});

// API Configuration
export const ApiKeySchema = z.object({
  primary: z.string().min(1),
  secondary: z.string().min(1).optional(),
  quotaPerHour: z.number().positive(),
  resetTime: DateSchema,
});

// Error Schema
export const ErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  details: z.record(z.unknown()).optional(),
});

// Type Exports
export type Invoice = z.infer<typeof InvoiceSchema>;
export type TradeFlow = z.infer<typeof TradeFlowSchema>;
export type AnalysisConfig = z.infer<typeof AnalysisConfigSchema>;
export type PriceAnalysisResult = z.infer<typeof PriceAnalysisResultSchema>;
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type ApiKey = z.infer<typeof ApiKeySchema>;
export type ValidationError = z.infer<typeof ErrorSchema>;