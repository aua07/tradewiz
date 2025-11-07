'use client';

import { useEffect, useState } from 'react';
import { useSupabase } from '@/lib/supabase/provider';

export type TickerData = {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  timestamp: string;
};

export function TickerStream() {
  const [tickers, setTickers] = useState<Record<string, TickerData>>({});
  const { supabase } = useSupabase();

  useEffect(() => {
    // Fetch initial ticker data
    const fetchTickers = async () => {
      const { data, error } = await supabase
        .from('tickers')
        .select('*')
        .order('symbol');

      if (!error && data) {
        const tickerMap = data.reduce((acc, ticker) => {
          acc[ticker.symbol] = ticker;
          return acc;
        }, {} as Record<string, TickerData>);
        setTickers(tickerMap);
      }
    };

    fetchTickers();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('tickers')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'tickers',
        },
        (payload: any) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            setTickers((prev) => ({
              ...prev,
              [payload.new.symbol]: payload.new,
            }));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Market Prices</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Object.values(tickers).map((ticker) => (
          <div
            key={ticker.symbol}
            className="p-4 border rounded-lg bg-card hover:bg-accent/50 transition-colors"
          >
            <div className="flex items-center justify-between">
              <span className="font-medium">{ticker.symbol}</span>
              <span
                className={`text-sm ${
                  ticker.change >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {ticker.changePercent.toFixed(2)}%
              </span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-2xl font-semibold">
                ${ticker.price.toFixed(2)}
              </span>
              <span
                className={`text-sm ${
                  ticker.change >= 0 ? 'text-green-600' : 'text-red-600'
                }`}
              >
                {ticker.change >= 0 ? '+' : ''}
                {ticker.change.toFixed(2)}
              </span>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              Last update: {new Date(ticker.timestamp).toLocaleTimeString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}