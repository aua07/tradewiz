export class IndexedDBCache {
  constructor() {
    this.dbName = 'tradewiz-cache';
    this.storeName = 'comtrade-data';
    this.version = 1;
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        const store = db.createObjectStore(this.storeName, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('expires', 'expires', { unique: false });
      };
    });
  }

  async set(key, value, ttl = 24 * 60 * 60 * 1000) { // Default TTL: 24 hours
    await this.init();
    const tx = this.db.transaction(this.storeName, 'readwrite');
    const store = tx.objectStore(this.storeName);

    const now = Date.now();
    await store.put({
      id: key,
      value,
      timestamp: now,
      expires: now + ttl
    });
  }

  async get(key) {
    await this.init();
    const tx = this.db.transaction(this.storeName, 'readonly');
    const store = tx.objectStore(this.storeName);

    const data = await store.get(key);
    if (!data || Date.now() > data.expires) {
      if (data) await this.delete(key); // Clean up expired data
      return null;
    }

    return data.value;
  }

  async delete(key) {
    await this.init();
    const tx = this.db.transaction(this.storeName, 'readwrite');
    const store = tx.objectStore(this.storeName);
    await store.delete(key);
  }

  async clear() {
    await this.init();
    const tx = this.db.transaction(this.storeName, 'readwrite');
    const store = tx.objectStore(this.storeName);
    await store.clear();
  }

  async cleanup() {
    await this.init();
    const tx = this.db.transaction(this.storeName, 'readwrite');
    const store = tx.objectStore(this.storeName);
    const index = store.index('expires');
    const now = Date.now();

    const expiredKeys = await index.getAllKeys(IDBKeyRange.upperBound(now));
    await Promise.all(expiredKeys.map(key => this.delete(key)));
  }
}