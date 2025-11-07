import { createContext, useContext, useEffect, useState } from 'react';
import { openDB, type IDBPDatabase } from 'idb';
import { useToast } from '@/components/ui/use-toast';

const DB_NAME = 'tradewiz-cache';
const DB_VERSION = 1;

interface DatabaseContextType {
  db: IDBPDatabase | null;
  isReady: boolean;
}

const DatabaseContext = createContext<DatabaseContextType>({
  db: null,
  isReady: false,
});

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<IDBPDatabase | null>(null);
  const [isReady, setIsReady] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    async function initDB() {
      try {
        const database = await openDB(DB_NAME, DB_VERSION, {
          upgrade(db) {
            // Store for analysis results
            if (!db.objectStoreNames.contains('analysis_results')) {
              const store = db.createObjectStore('analysis_results', { keyPath: 'id' });
              store.createIndex('status', 'status');
              store.createIndex('created_at', 'created_at');
            }

            // Store for price statistics
            if (!db.objectStoreNames.contains('price_stats')) {
              const store = db.createObjectStore('price_stats', { keyPath: 'id' });
              store.createIndex('hs_code', 'hs_code');
              store.createIndex('updated_at', 'last_updated');
            }

            // Store for offline changes queue
            if (!db.objectStoreNames.contains('sync_queue')) {
              db.createObjectStore('sync_queue', { keyPath: 'id', autoIncrement: true });
            }

            // Store for user preferences
            if (!db.objectStoreNames.contains('preferences')) {
              db.createObjectStore('preferences', { keyPath: 'key' });
            }

            // Store for API responses cache
            if (!db.objectStoreNames.contains('api_cache')) {
              const store = db.createObjectStore('api_cache', { keyPath: 'key' });
              store.createIndex('expires_at', 'expires_at');
            }
          },
        });

        setDb(database);
        setIsReady(true);
      } catch (error) {
        console.error('Failed to initialize IndexedDB:', error);
        toast({
          title: 'Database Error',
          description: 'Failed to initialize offline storage. Some features may be unavailable.',
          variant: 'destructive',
        });
      }
    }

    initDB();

    return () => {
      if (db) {
        db.close();
      }
    };
  }, [toast]);

  return (
    <DatabaseContext.Provider value={{ db, isReady }}>
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase() {
  const context = useContext(DatabaseContext);
  if (!context) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
}