import type { PriceStats, InvoiceData } from './types';

export interface Database {
  getPriceStats(id: string): Promise<PriceStats | null>;
  savePriceStats(stats: PriceStats): Promise<void>;
  saveInvoice(invoice: InvoiceData & {
    status: string;
    pfm_label: string;
    pfm_score: number;
    pfm_stats_json: string;
    pcm_label: string;
    pcm_score: number;
    pcm_metrics_json: string;
    composite_score: number;
    analysis_timestamp: string;
  }): Promise<void>;
}