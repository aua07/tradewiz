import { RealtimePostgresChangesPayload, createClient } from '@supabase/supabase-js';
import { useEffect, useCallback } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { useQueryClient } from '@tanstack/react-query';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Presence {
  user_id: string;
  username: string;
  avatar_url?: string;
  lastActive: string;
  currentView?: string;
}

export function useRealtimeCollaboration(analysisId: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Handle real-time database changes
  const handleDatabaseChanges = useCallback(
    (payload: RealtimePostgresChangesPayload<any>) => {
      // Invalidate relevant queries based on the change
      queryClient.invalidateQueries({ queryKey: [`analysis:${analysisId}`] });

      // Show notification for changes
      if (payload.eventType === 'INSERT') {
        toast({
          title: 'New Analysis Data',
          description: 'Someone added new data to this analysis.',
        });
      } else if (payload.eventType === 'UPDATE') {
        toast({
          title: 'Analysis Updated',
          description: 'The analysis has been updated by a collaborator.',
        });
      }
    },
    [analysisId, queryClient, toast]
  );

  // Handle presence updates
  const handlePresenceSync = useCallback((update: { joins: Record<string, Presence>; leaves: Record<string, Presence> }) => {
    // Handle users joining
    Object.entries(update.joins).forEach(([_, presence]) => {
      toast({
        title: 'User Joined',
        description: `${presence.username} is now viewing this analysis.`,
      });
    });

    // Handle users leaving
    Object.entries(update.leaves).forEach(([_, presence]) => {
      toast({
        title: 'User Left',
        description: `${presence.username} has left this analysis.`,
      });
    });
  }, [toast]);

  useEffect(() => {
    // Subscribe to analysis changes
    const analysisSubscription = supabase
      .channel('analysis_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'analysis_results',
          filter: `id=eq.${analysisId}`,
        },
        handleDatabaseChanges
      )
      .subscribe();

    // Set up presence channel
    const presenceChannel = supabase.channel('analysis_presence');
    
    presenceChannel
      .on('presence', { event: 'sync' }, handlePresenceSync)
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          const user = await supabase.auth.getUser();
          if (user.data?.user) {
            // Track user presence
            await presenceChannel.track({
              user_id: user.data.user.id,
              username: user.data.user.email?.split('@')[0] || 'Anonymous',
              lastActive: new Date().toISOString(),
              currentView: `analysis:${analysisId}`,
            });
          }
        }
      });

    return () => {
      analysisSubscription.unsubscribe();
      presenceChannel.unsubscribe();
    };
  }, [analysisId, handleDatabaseChanges, handlePresenceSync]);

  // Function to broadcast a comment or annotation
  const broadcastMessage = async (message: string) => {
    const channel = supabase.channel(`analysis:${analysisId}`);
    await channel.send({
      type: 'broadcast',
      event: 'comment',
      payload: { message },
    });
  };

  return {
    broadcastMessage,
  };
}