import { BackgroundSyncQueue } from './backgroundSync';
import { ConflictResolver } from './conflictResolver';

export class OfflineFirst {
  constructor() {
    this.syncQueue = new BackgroundSyncQueue();
    this.setupPeriodicSync();
    this.setupConnectivityListener();
  }

  async setupPeriodicSync() {
    if ('serviceWorker' in navigator && 'sync' in registration) {
      try {
        await registration.sync.register('sync-data');
      } catch (error) {
        console.error('Periodic sync registration failed:', error);
      }
    }
  }

  setupConnectivityListener() {
    window.addEventListener('online', () => this.syncQueue.processQueue());
  }

  async saveOffline(change) {
    // Save to IndexedDB first
    await this.syncQueue.addToQueue(change);

    // If online, try to sync immediately
    if (navigator.onLine) {
      await this.syncQueue.processQueue();
    }
  }

  async getOfflineData(key) {
    const db = await this.openDb();
    const tx = db.transaction('offlineData', 'readonly');
    const store = tx.objectStore('offlineData');
    return await store.get(key);
  }

  async saveOfflineData(key, data) {
    const db = await this.openDb();
    const tx = db.transaction('offlineData', 'readwrite');
    const store = tx.objectStore('offlineData');
    await store.put(data, key);
  }

  async openDb() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('tradewiz-offline', 1);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        db.createObjectStore('offlineData');
      };
    });
  }
}