import { useEffect, useCallback } from 'react';
import { useSyncQueue } from '../lib/database/hooks';
import { useToast } from '@/components/ui/use-toast';

export function useBackgroundSync(options = { interval: 60000 }) {
  const syncQueue = useSyncQueue();
  const { toast } = useToast();

  const processQueue = useCallback(async () => {
    if (!navigator.onLine) return;

    try {
      const items = await syncQueue.getAll();
      if (items.length === 0) return;

      for (const item of items) {
        try {
          // Process each item based on its action and resource
          switch (item.resource) {
            case 'analysis':
              await processAnalysisSync(item);
              break;
            case 'preferences':
              await processPreferencesSync(item);
              break;
            // Add more cases as needed
          }
          
          // Remove the processed item from queue
          await syncQueue.remove(item.id);
        } catch (error) {
          console.error(`Failed to process sync item:`, item, error);
          // Keep the item in queue for retry
        }
      }
    } catch (error) {
      console.error('Background sync failed:', error);
      toast({
        title: 'Sync Error',
        description: 'Failed to synchronize some changes. Will retry later.',
        variant: 'destructive',
      });
    }
  }, [syncQueue, toast]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;

    function startSync() {
      interval = setInterval(processQueue, options.interval);
      processQueue(); // Initial sync attempt
    }

    function stopSync() {
      if (interval) {
        clearInterval(interval);
      }
    }

    // Start sync when online
    if (navigator.onLine) {
      startSync();
    }

    // Handle online/offline events
    window.addEventListener('online', startSync);
    window.addEventListener('offline', stopSync);

    return () => {
      stopSync();
      window.removeEventListener('online', startSync);
      window.removeEventListener('offline', stopSync);
    };
  }, [options.interval, processQueue]);
}

// Process analysis-related sync items
async function processAnalysisSync(item: any) {
  const { action, data } = item;

  switch (action) {
    case 'create':
      await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      break;
    case 'update':
      await fetch(`/api/analysis/${data.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      break;
    case 'delete':
      await fetch(`/api/analysis/${data.id}`, {
        method: 'DELETE',
      });
      break;
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

// Process preferences-related sync items
async function processPreferencesSync(item: any) {
  const { action, data } = item;

  switch (action) {
    case 'update':
      await fetch('/api/preferences', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      break;
    default:
      throw new Error(`Unknown action: ${action}`);
  }
}