'use client';

import { useEffect } from 'react';
import { useSupabase } from '@/lib/supabase/provider';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';

type RealtimeSubscription = {
  table: string;
  filter?: string;
  event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  callback?: (payload: any) => void;
};

export function useRealtimeSubscription({ table, filter, event = '*', callback }: RealtimeSubscription) {
  const { supabase } = useSupabase();
  const queryClient = useQueryClient();
  const router = useRouter();

  useEffect(() => {
    // Create a channel for real-time events
    const channel = supabase
      .channel('db-changes')
      .on(
        'postgres_changes',
        {
          event,
          schema: 'public',
          table,
          filter,
        },
        (payload) => {
          // Invalidate and refetch queries that depend on this data
          queryClient.invalidateQueries([table]);
          
          // Refresh server-side props
          router.refresh();
          
          // Call custom callback if provided
          if (callback) {
            callback(payload);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, table, filter, event, callback, queryClient, router]);
}