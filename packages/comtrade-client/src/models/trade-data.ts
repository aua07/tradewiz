export interface TradeFlowData {
  pfCode: string;          // Partner country code
  pfDesc: string;         // Partner country description
  rgCode: string;         // Reporter country code
  rgDesc: string;         // Reporter country description
  cmdCode: string;        // Commodity code (HS)
  cmdDesc: string;        // Commodity description
  qtyUnit: string;        // Quantity unit
  qtCode: number;         // Quantity amount
  netWgt: number;         // Net weight in kg
  TradeValue: number;     // Trade value in US dollars
  period: string;         // Time period
}

export interface TariffLineData extends TradeFlowData {
  customsCode: string;    // Customs procedure code
  customsDesc: string;    // Customs procedure description
  motCode: string;        // Mode of transport code
  motDesc: string;        // Mode of transport description
  estadCode: string;      // Extended tariff line code
}

export interface MetadataResponse {
  reporters: CountryMetadata[];
  partners: CountryMetadata[];
  periods: PeriodMetadata[];
  classifications: ClassificationMetadata[];
}

interface CountryMetadata {
  id: string;
  text: string;
  isGroup?: boolean;
}

interface PeriodMetadata {
  id: string;
  text: string;
  isRange?: boolean;
}

interface ClassificationMetadata {
  id: string;
  text: string;
  parentId?: string;
}