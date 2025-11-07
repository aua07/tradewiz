'use client';

import { useState, useEffect } from 'react';
import { IndexedDB } from '@/lib/indexedDB';
import { AnalysisAPI } from '@/lib/api';

export interface AnalysisConfig {
  country: string;
  product: string;
  year: string;
  threshold: string;
  type: 'price' | 'quantity' | 'partner';
}

export interface AnalysisResult {
  type: string;
  country: string;
  product: string;
  data: any[];
  timestamp: string;
}

export function useAnalysis() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [results, setResults] = useState<AnalysisResult | null>(null);
  const [subscription, setSubscription] = useState<any>(null);

  useEffect(() => {
    return () => {
      if (subscription) {
        subscription.unsubscribe();
      }
    };
  }, [subscription]);

  const runAnalysis = async (config: AnalysisConfig) => {
    setIsLoading(true);
    setError(null);
    
    const db = new IndexedDB();
    const api = AnalysisAPI.getInstance();
    const cacheKey = `${config.type}-${config.country}-${config.product}-${config.year}`;
    
    try {
      // Try to get from cache first
      const cachedResult = await db.get('analysisResults', cacheKey);
      if (cachedResult) {
        setResults(cachedResult);
      }

      // Start real analysis
      const result = await api.runAnalysis(config);
      
      // Subscribe to real-time updates
      const sub = await api.subscribeToResults(result.id, (update) => {
        if (update.new && update.new.status === 'completed') {
          setResults(update.new);
          db.put('analysisResults', cacheKey, update.new);
        }
      });
      
      setSubscription(sub);
      
      // Update state and cache
      await db.put('analysisResults', cacheKey, result);
      setResults(result);
    } catch (err) {
      setError(err as Error);
      // Try to use cached data as fallback
      const cachedResult = await db.get('analysisResults', cacheKey);
      if (cachedResult) {
        setResults(cachedResult);
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  const refreshAnalysis = async (config: AnalysisConfig, cacheKey: string, db: IndexedDB) => {
    try {
      const mockData = await generateMockData(config);
      const result = {
        type: config.type,
        country: config.country,
        product: config.product,
        data: mockData,
        timestamp: new Date().toISOString(),
      };
      
      await db.put('analysisResults', cacheKey, result);
      setResults(result);
    } catch (err) {
      console.error('Background refresh failed:', err);
    }
  };

  return {
    isLoading,
    error,
    results,
    runAnalysis,
  };
}

// Helper function to generate mock data for testing
function generateMockData(config: AnalysisConfig) {
  switch (config.type) {
    case 'price':
      return Array.from({ length: 12 }, (_, i) => ({
        date: `2025-${String(i + 1).padStart(2, '0')}`,
        price: Math.random() * 100 + 50,
        average: 75,
        threshold: Number(config.threshold),
      }));

    case 'quantity':
      return Array.from({ length: 8 }, (_, i) => ({
        partner: `Partner ${i + 1}`,
        quantity: Math.random() * 1000 + 500,
        average: 750,
      }));

    case 'partner':
      const total = 100;
      return Array.from({ length: 5 }, (_, i) => {
        const remaining = i === 4 ? total : Math.random() * 30;
        return {
          partner: `Partner ${i + 1}`,
          share: remaining,
        };
      });

    default:
      return [];
  }
}