/**
 * UN COMTRADE API interfaces
 */

export interface ComtradeCredentials {
  primaryKey: string;
  secondaryKey: string;
}

export interface RateLimitInfo {
  remaining: number;
  reset: Date;
  total: number;
}

export interface ComtradeParams {
  partnerCode?: string;      // Trading partner
  period?: string;           // Time period
  reporterCode?: string;     // Reporting country
  cmdCode?: string;          // Commodity code
  flowCode?: string;         // Trade flow direction
  customsCode?: string;      // Customs procedure
  motCode?: string;          // Mode of transport
  maxRecords?: number;       // Maximum records to return
  format?: 'json' | 'csv';   // Response format
}

export interface ComtradeResponse {
  data: any[];              // Trade data records
  count: number;            // Number of records returned
  more: boolean;            // Whether more records are available
  // Additional metadata from the API response
  validation?: {
    datasetTimer?: string;
    message?: string[];
  };
}

export interface CacheConfig {
  ttl: number;              // Time to live in milliseconds
  maxSize: number;          // Maximum cache size in bytes
}