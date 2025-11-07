import { TradeFlowData, TariffLineData } from './trade-data';

export class TradeDataTransformer {
  /**
   * Transform raw API response to typed trade flow data
   */
  static transformTradeFlow(rawData: any): TradeFlowData {
    return {
      pfCode: rawData.pfCode?.toString() || '',
      pfDesc: rawData.pfDesc || '',
      rgCode: rawData.rgCode?.toString() || '',
      rgDesc: rawData.rgDesc || '',
      cmdCode: rawData.cmdCode?.toString() || '',
      cmdDesc: rawData.cmdDesc || '',
      qtyUnit: rawData.qtyUnit || '',
      qtCode: Number(rawData.qtCode) || 0,
      netWgt: Number(rawData.netWgt) || 0,
      TradeValue: Number(rawData.TradeValue) || 0,
      period: rawData.period?.toString() || ''
    };
  }

  /**
   * Transform raw API response to typed tariff line data
   */
  static transformTariffLine(rawData: any): TariffLineData {
    return {
      ...this.transformTradeFlow(rawData),
      customsCode: rawData.customsCode?.toString() || '',
      customsDesc: rawData.customsDesc || '',
      motCode: rawData.motCode?.toString() || '',
      motDesc: rawData.motDesc || '',
      estadCode: rawData.estadCode?.toString() || ''
    };
  }

  /**
   * Calculate unit value (price per kg)
   */
  static calculateUnitValue(data: TradeFlowData): number {
    if (!data.netWgt || data.netWgt === 0) return 0;
    return data.TradeValue / data.netWgt;
  }

  /**
   * Validate trade data completeness
   */
  static validateTradeData(data: TradeFlowData): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.pfCode) errors.push('Missing partner country code');
    if (!data.rgCode) errors.push('Missing reporter country code');
    if (!data.cmdCode) errors.push('Missing commodity code');
    if (!data.TradeValue) errors.push('Missing trade value');
    if (data.TradeValue < 0) errors.push('Invalid negative trade value');
    if (data.netWgt < 0) errors.push('Invalid negative weight');

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Group trade data by commodity code
   */
  static groupByCommodity(data: TradeFlowData[]): Map<string, TradeFlowData[]> {
    return data.reduce((groups, item) => {
      const key = item.cmdCode;
      if (!groups.has(key)) {
        groups.set(key, []);
      }
      groups.get(key)!.push(item);
      return groups;
    }, new Map<string, TradeFlowData[]>());
  }

  /**
   * Calculate statistical measures for price analysis
   */
  static calculatePriceStatistics(data: TradeFlowData[]): {
    mean: number;
    median: number;
    stdDev: number;
    min: number;
    max: number;
  } {
    const unitValues = data.map(item => this.calculateUnitValue(item))
                          .filter(value => value > 0);

    if (unitValues.length === 0) {
      return { mean: 0, median: 0, stdDev: 0, min: 0, max: 0 };
    }

    const mean = unitValues.reduce((sum, val) => sum + val, 0) / unitValues.length;
    const sortedValues = [...unitValues].sort((a, b) => a - b);
    const median = sortedValues[Math.floor(sortedValues.length / 2)];
    const variance = unitValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / unitValues.length;
    const stdDev = Math.sqrt(variance);

    return {
      mean,
      median,
      stdDev,
      min: sortedValues[0],
      max: sortedValues[sortedValues.length - 1]
    };
  }
}