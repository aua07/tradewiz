'use client';

import { useEffect, useState } from 'react';
import { useSupabase } from '@/lib/supabase/provider';

export type Trade = {
  id: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  price: number;
  quantity: number;
  timestamp: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
};

export function TradeLog() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const { supabase } = useSupabase();

  useEffect(() => {
    // Fetch initial trades
    const fetchTrades = async () => {
      const { data, error } = await supabase
        .from('trades')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(50);

      if (!error && data) {
        setTrades(data);
      }
    };

    fetchTrades();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('trades')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'trades',
        },
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            setTrades((prev) => [payload.new, ...prev].slice(0, 50));
          } else if (payload.eventType === 'UPDATE') {
            setTrades((prev) =>
              prev.map((trade) =>
                trade.id === payload.new.id ? payload.new : trade
              )
            );
          } else if (payload.eventType === 'DELETE') {
            setTrades((prev) =>
              prev.filter((trade) => trade.id !== payload.old.id)
            );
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
      <h2 className="text-xl font-semibold">Trade Log</h2>
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full">
          <thead className="bg-secondary">
            <tr>
              <th className="p-2 text-left">Symbol</th>
              <th className="p-2 text-left">Type</th>
              <th className="p-2 text-right">Price</th>
              <th className="p-2 text-right">Quantity</th>
              <th className="p-2 text-left">Status</th>
              <th className="p-2 text-left">Time</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((trade) => (
              <tr key={trade.id} className="border-t">
                <td className="p-2">{trade.symbol}</td>
                <td className="p-2">
                  <span
                    className={`inline-block px-2 py-1 rounded text-xs ${
                      trade.type === 'BUY'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {trade.type}
                  </span>
                </td>
                <td className="p-2 text-right">{trade.price.toFixed(2)}</td>
                <td className="p-2 text-right">{trade.quantity}</td>
                <td className="p-2">
                  <span
                    className={`inline-block px-2 py-1 rounded text-xs ${
                      trade.status === 'COMPLETED'
                        ? 'bg-green-100 text-green-800'
                        : trade.status === 'FAILED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {trade.status}
                  </span>
                </td>
                <td className="p-2 text-sm text-muted-foreground">
                  {new Date(trade.timestamp).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}