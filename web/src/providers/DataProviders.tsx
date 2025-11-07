import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { DatabaseProvider } from '../lib/database/provider';
import { useBackgroundSync } from '@/hooks/useBackgroundSync';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // Consider data fresh for 5 minutes
      gcTime: 1000 * 60 * 30, // Keep unused data in memory for 30 minutes
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
    },
  },
});

function SyncProvider({ children }: { children: React.ReactNode }) {
  useBackgroundSync();
  return <>{children}</>;
}

function NetworkStatusProvider({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();

  useEffect(() => {
    function handleOnline() {
      toast({
        title: 'Back Online',
        description: 'Your connection has been restored.',
      });
    }

    function handleOffline() {
      toast({
        title: 'Connection Lost',
        description: 'Working in offline mode. Changes will sync when connection is restored.',
        variant: 'destructive',
      });
    }

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [toast]);

  return <>{children}</>;
}

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <DatabaseProvider>
        <NetworkStatusProvider>
          <SyncProvider>
            {children}
          </SyncProvider>
        </NetworkStatusProvider>
      </DatabaseProvider>
    </QueryClientProvider>
  );
}