import { createClient } from '@supabase/supabase-js';
import { AnalysisConfig } from '@/app/analysis/hooks/useAnalysis';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(supabaseUrl, supabaseKey);

export class AnalysisAPI {
  private static instance: AnalysisAPI;
  
  public static getInstance(): AnalysisAPI {
    if (!AnalysisAPI.instance) {
      AnalysisAPI.instance = new AnalysisAPI();
    }
    return AnalysisAPI.instance;
  }

  async runAnalysis(config: AnalysisConfig) {
    const { data, error } = await supabase
      .from('analysis_requests')
      .insert([{
        ...config,
        status: 'pending',
        created_at: new Date().toISOString(),
      }])
      .select()
      .single();

    if (error) throw error;

    const { data: results, error: resultsError } = await supabase
      .from('analysis_results')
      .select('*')
      .eq('request_id', data.id)
      .single();

    if (resultsError) throw resultsError;

    return results;
  }

  async getAnalysisHistory() {
    const { data, error } = await supabase
      .from('analysis_results')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }

  async subscribeToResults(requestId: string, callback: (data: any) => void) {
    return supabase
      .channel(`analysis_results:${requestId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'analysis_results',
        filter: `request_id=eq.${requestId}`,
      }, callback)
      .subscribe();
  }
}