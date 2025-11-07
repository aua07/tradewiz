import { useEffect, useState } from 'react';
import { createClient, RealtimeChannel } from '@supabase/supabase-js';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface Presence {
  user_id: string;
  username: string;
  avatar_url?: string;
  lastActive: string;
  currentView?: string;
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export function CollaboratorsList({ analysisId }: { analysisId: string }) {
  const [presenceChannel, setPresenceChannel] = useState<RealtimeChannel | null>(null);
  const [collaborators, setCollaborators] = useState<Presence[]>([]);

  useEffect(() => {
    const channel = supabase.channel('presence_' + analysisId);

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<Presence>();
        // Convert presence state to array and update state
        const presences = Object.values(state).flat();
        setCollaborators(presences);
      })
      .on('presence', { event: 'join' }, ({ key, joins }: { key: string; joins: Record<string, Presence> }) => {
        setCollaborators((curr) => [...curr, ...Object.values(joins)]);
      })
      .on('presence', { event: 'leave' }, ({ leaves }: { leaves: Record<string, Presence> }) => {
        setCollaborators((curr) =>
          curr.filter((p) => !Object.values(leaves).some((leave) => leave.user_id === p.user_id))
        );
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          const user = await supabase.auth.getUser();
          if (user.data?.user) {
            await channel.track({
              user_id: user.data.user.id,
              username: user.data.user.email?.split('@')[0] || 'Anonymous',
              lastActive: new Date().toISOString(),
              currentView: `analysis:${analysisId}`,
            });
          }
          setPresenceChannel(channel);
        }
      });

    return () => {
      channel.unsubscribe();
    };
  }, [analysisId]);

  useEffect(() => {
    // Update last active status periodically
    const interval = setInterval(async () => {
      if (presenceChannel) {
        const user = await supabase.auth.getUser();
        if (user.data?.user) {
          await presenceChannel.track({
            user_id: user.data.user.id,
            username: user.data.user.email?.split('@')[0] || 'Anonymous',
            lastActive: new Date().toISOString(),
            currentView: `analysis:${analysisId}`,
          });
        }
      }
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [analysisId, presenceChannel]);

  return (
    <div className="flex items-center gap-1">
      {collaborators.map((collaborator) => (
        <Tooltip key={collaborator.user_id}>
          <TooltipTrigger>
            <Avatar className="h-8 w-8">
              {collaborator.avatar_url && (
                <AvatarImage src={collaborator.avatar_url} alt={collaborator.username} />
              )}
              <AvatarFallback>
                {collaborator.username.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </TooltipTrigger>
          <TooltipContent>
            <p>{collaborator.username}</p>
            <p className="text-xs text-gray-500">
              Last active: {new Date(collaborator.lastActive).toLocaleString()}
            </p>
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}