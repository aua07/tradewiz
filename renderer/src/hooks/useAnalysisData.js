import useSWR from 'swr';
import { analysisEngine } from '../analysis/analysisEngine';

const fetcher = async (key) => {
  const [_, params] = key.split('?');
  const searchParams = new URLSearchParams(params);
  const config = JSON.parse(searchParams.get('config'));
  return await analysisEngine.fetchAnalysisData(config);
};

export const useAnalysisData = (config) => {
  const { data, error, mutate } = useSWR(
    config ? `analysis?config=${JSON.stringify(config)}` : null,
    fetcher,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
      dedupingInterval: 5000,
      onErrorRetry: (error, key, config, revalidate, { retryCount }) => {
        if (retryCount >= 3) return;
        if (error.status === 404) return;
        setTimeout(() => revalidate({ retryCount: retryCount + 1 }), 
          Math.min(1000 * 2 ** retryCount, 30000)
        );
      }
    }
  );

  const updateAnalysisData = async (newData) => {
    try {
      await mutate(async () => {
        await analysisEngine.updateAnalysisData(newData);
        return newData;
      }, { optimisticData: newData, revalidate: false });
    } catch (error) {
      console.error('Error updating analysis data:', error);
      throw error;
    }
  };

  return {
    data,
    error,
    loading: !data && !error,
    updateAnalysisData
  };
};