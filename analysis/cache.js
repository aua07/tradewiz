/**
 * Cache management for expensive operations
 */
class Cache {
    constructor(ttlMs = 24 * 60 * 60 * 1000) { // 24h default TTL
        this.cache = new Map();
        this.ttlMs = ttlMs;
        this.cleanupInterval = setInterval(() => this.cleanup(), ttlMs);
    }

    set(key, value) {
        this.cache.set(key, {
            value,
            timestamp: Date.now()
        });
    }

    get(key) {
        const item = this.cache.get(key);
        if (!item) return null;
        
        if (Date.now() - item.timestamp > this.ttlMs) {
            this.cache.delete(key);
            return null;
        }

        return item.value;
    }

    cleanup() {
        const now = Date.now();
        for (const [key, item] of this.cache.entries()) {
            if (now - item.timestamp > this.ttlMs) {
                this.cache.delete(key);
            }
        }
    }

    clear() {
        this.cache.clear();
    }
}

module.exports = Cache;