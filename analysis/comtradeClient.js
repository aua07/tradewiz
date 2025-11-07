// analysis/comtradeClient.js
const axios = require('axios');
const logger = global.logger;

async function withRetries(fn, attempts = 3, baseDelay = 500) {
  let attempt = 0;
  while (attempt < attempts) {
    try {
      return await fn();
    } catch (err) {
      attempt++;
      if (attempt >= attempts) throw err;
      const delay = baseDelay * Math.pow(2, attempt - 1);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

class ComtradeClient {
  constructor({ primaryKey, secondaryKey }) {
    this.primaryKey = primaryKey;
    this.secondaryKey = secondaryKey;
    this.endpoint = 'https://comtradeapi.un.org/data/v1';
    this.requestCount = { [primaryKey]: 0, [secondaryKey]: 0 };
    this.lastRequestTime = { [primaryKey]: null, [secondaryKey]: null };
  }

  async checkRateLimit(key) {
    const now = Date.now();
    const hourAgo = now - 60 * 60 * 1000;
    
    if (this.lastRequestTime[key] && this.lastRequestTime[key] > hourAgo) {
      const limit = key === this.primaryKey ? 1000 : 10;
      if (this.requestCount[key] >= limit) {
        const waitTime = 60 * 60 * 1000 - (now - this.lastRequestTime[key]);
        logger.warn('Rate limit exceeded for key', { key, waitTime });
        throw new Error(`Rate limit exceeded. Please wait ${Math.ceil(waitTime / 1000)} seconds.`);
      }
    } else {
      this.requestCount[key] = 0;
      this.lastRequestTime[key] = now;
    }
  }

  async getTariffData({ hsCode, reporter, year, month, hsLevel = 6 }) {
    logger.info('Fetching UN Comtrade tariff data', { hsCode, reporter, year, month, hsLevel });
    
    const period = month ? `${String(year)}${String(month).padStart(2, '0')}` : String(year);
    
    const params = {
      reporterCode: reporter || '0',
      cmdCode: String(hsCode),
      period,
      includeDesc: true
    };

    const headers = {
      'Ocp-Apim-Subscription-Key': ''
    };

    const callWithKey = async (key) => {
      try {
        // Use tariffline classification
        const basePath = '/get/C/M/H5';
        
        headers['Ocp-Apim-Subscription-Key'] = key;
        await this.checkRateLimit(key);
        
        const url = `${this.endpoint}${basePath}?${new URLSearchParams(params).toString()}`;
        const res = await withRetries(() => axios.get(url, { 
          headers,
          timeout: 30000 
        }));

        if (res.data && res.data.data) return res.data.data;
        return [];
      } catch (err) {
        const status = err.response && err.response.status;
        const detail = err.response && err.response.data;
        throw { err, status, detail };
      }
    };

    try {
      const result = await callWithKey(this.primaryKey);
      logger.info('UN Comtrade tariff fetch successful', { recordCount: result.length });
      return result;
    } catch (e1) {
      logger.warn('Primary COMTRADE key failed for tariff data, trying secondary', {
        error: e1.status || e1.err?.message,
        detail: e1.detail,
        hsCode,
        reporter
      });
      if (!this.secondaryKey) throw e1;
      try {
        return await callWithKey(this.secondaryKey);
      } catch (e2) {
        const err = new Error('UN Comtrade tariff fetch failed for both keys');
        err.detail = { primary: e1, secondary: e2 };
        throw err;
      }
    }
  }

  async getMetadata(type) {
    logger.info('Fetching UN Comtrade metadata', { type });
    
    const params = {
      category: type,
    };

    const headers = {
      'Ocp-Apim-Subscription-Key': ''
    };

    const callWithKey = async (key) => {
      try {
        const basePath = '/reference/getMetadata';
        
        headers['Ocp-Apim-Subscription-Key'] = key;
        await this.checkRateLimit(key);
        
        const url = `${this.endpoint}${basePath}?${new URLSearchParams(params).toString()}`;
        const res = await withRetries(() => axios.get(url, { 
          headers,
          timeout: 30000 
        }));

        if (res.data && res.data.data) return res.data.data;
        return [];
      } catch (err) {
        const status = err.response && err.response.status;
        const detail = err.response && err.response.data;
        throw { err, status, detail };
      }
    };

    try {
      const result = await callWithKey(this.primaryKey);
      logger.info('UN Comtrade metadata fetch successful');
      return result;
    } catch (e1) {
      logger.warn('Primary COMTRADE key failed for metadata, trying secondary', {
        error: e1.status || e1.err?.message,
        detail: e1.detail,
        type
      });
      if (!this.secondaryKey) throw e1;
      try {
        return await callWithKey(this.secondaryKey);
      } catch (e2) {
        const err = new Error('UN Comtrade metadata fetch failed for both keys');
        err.detail = { primary: e1, secondary: e2 };
        throw err;
      }
    }
  }

  async fetchRecords({ hsCode, reporter, year, month, hsLevel = 6, max = 25000 }) {
    logger.info('Fetching UN Comtrade records', { hsCode, reporter, year, month, hsLevel });
    
    // Build period param: YYYYMM (monthly) or YYYY (annual)
    const period = month ? `${String(year)}${String(month).padStart(2, '0')}` : String(year);
    
    const params = {
      reporterCode: reporter || '0',  // reporter 0 = world default
      partnerCode: '0',  // partner=0 (world) default; override in calling code if needed
      cmdCode: String(hsCode),
      period,
      includeDesc: true
    };

    const headers = {
      'Ocp-Apim-Subscription-Key': ''  // Will be set in callWithKey
    };

    const callWithKey = async (key) => {
      try {
        // Base path for commodity trade data with monthly frequency and HS classification
        const basePath = '/get/C/M/HS';
        
        // Set the auth header
        headers['Ocp-Apim-Subscription-Key'] = key;
        
        const url = `${this.endpoint}${basePath}?${new URLSearchParams(params).toString()}`;
        const res = await withRetries(() => axios.get(url, { 
          headers,
          timeout: 30000 
        }));

        // New API returns data in a different structure - extract the records
        if (res.data && res.data.data) return res.data.data;
        return [];
      } catch (err) {
        const status = err.response && err.response.status;
        const detail = err.response && err.response.data;
        throw { err, status, detail };
      }
    };

    // try primary, fallback to secondary
    try {
      const result = await callWithKey(this.primaryKey);
      logger.info('UN Comtrade fetch successful', { recordCount: result.length });
      return result;
    } catch (e1) {
      logger.warn('Primary COMTRADE key failed, trying secondary', {
        error: e1.status || e1.err?.message,
        detail: e1.detail,
        hsCode,
        reporter
      });
      if (!this.secondaryKey) throw e1;
      try {
        return await callWithKey(this.secondaryKey);
      } catch (e2) {
        // both failed
        const err = new Error('UN Comtrade fetch failed for both keys');
        err.detail = { primary: e1, secondary: e2 };
        throw err;
      }
    }
  }
}

module.exports = ComtradeClient;