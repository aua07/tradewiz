import { useDatabase } from './provider';
import type { IDBPDatabase } from 'idb';

interface SyncQueueItem {
  action: 'create' | 'update' | 'delete';
  resource: string;
  data: unknown;
  timestamp: number;
}

export function useAnalysisResults() {
  const { db, isReady } = useDatabase();

  const getAll = async () => {
    if (!isReady || !db) return [];
    return db.getAll('analysis_results');
  };

  const getById = async (id: string) => {
    if (!isReady || !db) return null;
    return db.get('analysis_results', id);
  };

  const add = async (result: any) => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.add('analysis_results', {
      ...result,
      created_at: new Date().toISOString(),
    });
  };

  const update = async (id: string, data: any) => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.put('analysis_results', {
      ...data,
      id,
      updated_at: new Date().toISOString(),
    });
  };

  const remove = async (id: string) => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.delete('analysis_results', id);
  };

  return { getAll, getById, add, update, remove };
}

export function usePriceStats() {
  const { db, isReady } = useDatabase();

  const getByHsCode = async (hsCode: string) => {
    if (!isReady || !db) return null;
    const index = db.transaction('price_stats').store.index('hs_code');
    return index.get(hsCode);
  };

  const upsert = async (data: any) => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.put('price_stats', {
      ...data,
      last_updated: new Date().toISOString(),
    });
  };

  return { getByHsCode, upsert };
}

export function usePreferences() {
  const { db, isReady } = useDatabase();

  const get = async (key: string) => {
    if (!isReady || !db) return null;
    return db.get('preferences', key);
  };

  const set = async (key: string, value: any) => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.put('preferences', { key, value });
  };

  return { get, set };
}

export function useApiCache() {
  const { db, isReady } = useDatabase();

  const get = async (key: string) => {
    if (!isReady || !db) return null;
    const cached = await db.get('api_cache', key);
    if (!cached || new Date(cached.expires_at) < new Date()) {
      return null;
    }
    return cached.data;
  };

  const set = async (key: string, data: any, ttlMinutes = 60) => {
    if (!isReady || !db) throw new Error('Database not ready');
    const expires_at = new Date();
    expires_at.setMinutes(expires_at.getMinutes() + ttlMinutes);
    
    return db.put('api_cache', {
      key,
      data,
      expires_at: expires_at.toISOString(),
    });
  };

  const clear = async () => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.clear('api_cache');
  };

  return { get, set, clear };
}

export function useSyncQueue() {
  const { db, isReady } = useDatabase();

  const add = async (item: Omit<SyncQueueItem, 'timestamp'>) => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.add('sync_queue', {
      ...item,
      timestamp: Date.now(),
    });
  };

  const getAll = async () => {
    if (!isReady || !db) return [];
    return db.getAll('sync_queue');
  };

  const remove = async (id: number) => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.delete('sync_queue', id);
  };

  const clear = async () => {
    if (!isReady || !db) throw new Error('Database not ready');
    return db.clear('sync_queue');
  };

  return { add, getAll, remove, clear };
}

// Utility function to clean up expired cache entries
export async function cleanupExpiredCache(db: IDBPDatabase) {
  const tx = db.transaction('api_cache', 'readwrite');
  const store = tx.store;
  const index = store.index('expires_at');
  let cursor = await index.openCursor();

  const now = new Date();
  while (cursor) {
    if (new Date(cursor.value.expires_at) < now) {
      await cursor.delete();
    }
    cursor = await cursor.continue();
  }
  
  await tx.done;
}