const Cache = require('./cache');
const logger = global.logger;

class CacheManager {
    constructor(db) {
        this.db = db;
        this.cache = new Cache();
        this.backgroundRefreshInterval = 12 * 60 * 60 * 1000; // 12 hours
        this.setupBackgroundRefresh();
    }

    getCacheKey(hsCode, reporter, year, month, hsLevel) {
        return `${hsLevel}_${hsCode}_${reporter}_${year}_${month}`;
    }

    async getPriceStats(hsCode, reporter, year, month, hsLevel) {
        const cacheKey = this.getCacheKey(hsCode, reporter, year, month, hsLevel);
        const cached = this.cache.get(cacheKey);
        
        if (cached) {
            logger.debug('Price stats cache hit', { hsCode, reporter });
            return cached;
        }

        const stats = await this.db.getPriceStats(cacheKey);
        if (stats) {
            this.cache.set(cacheKey, stats);
            logger.debug('Price stats loaded from DB', { hsCode, reporter });
        }
        return stats;
    }

    async savePriceStats(stats) {
        const cacheKey = this.getCacheKey(
            stats.hs_code,
            stats.reporter || '0',
            stats.year,
            stats.month,
            stats.hs_level || 6
        );

        await this.db.savePriceStats(stats);
        this.cache.set(cacheKey, stats);
        logger.debug('Price stats saved to cache and DB', { hsCode: stats.hs_code });
    }

    setupBackgroundRefresh() {
        setInterval(async () => {
            try {
                const stats = await this.db.getAllPriceStats();
                for (const stat of stats) {
                    const cacheKey = this.getCacheKey(
                        stat.hs_code,
                        stat.reporter || '0',
                        stat.year,
                        stat.month,
                        stat.hs_level || 6
                    );
                    this.cache.set(cacheKey, stat);
                }
                logger.info('Background cache refresh complete', { statCount: stats.length });
            } catch (err) {
                logger.error('Background cache refresh failed', {}, err);
            }
        }, this.backgroundRefreshInterval);
    }

    invalidateCache(pattern) {
        this.cache.clear();
        logger.info('Cache invalidated', { pattern });
    }
}

module.exports = CacheManager;