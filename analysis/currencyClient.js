// analysis/currencyClient.js
const axios = require('axios');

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

class CurrencyClient {
  constructor() {
    this.endpoint = 'https://api.exchangerate.host';
    this.cache = new Map();
  }

  // dateStr format 'YYYY-MM-DD'
  async convertToUSD(amount, fromCurrency, dateStr) {
    if (!fromCurrency || fromCurrency.toUpperCase() === 'USD') return amount;
    const key = `${fromCurrency}_${dateStr}`;
    if (this.cache.has(key)) {
      return amount * this.cache.get(key);
    }
    try {
      // Endpoint: /convert?from=EUR&to=USD&date=YYYY-MM-DD
      const url = `${this.endpoint}/convert?from=${encodeURIComponent(fromCurrency)}&to=USD&date=${dateStr}`;
      const res = await withRetries(() => axios.get(url, { timeout: 15000 }));
      if (res.data && res.data.info && res.data.info.rate) {
        const rate = res.data.info.rate;
        this.cache.set(key, rate);
        return amount * rate;
      } else {
        // fallback: fetch latest
        const r2 = await withRetries(() => axios.get(`${this.endpoint}/latest?base=${encodeURIComponent(fromCurrency)}&symbols=USD`));
        const rate2 = r2.data && r2.data.rates && r2.data.rates.USD;
        if (rate2) {
          this.cache.set(key, rate2);
          return amount * rate2;
        }
      }
      return null;
    } catch (err) {
      console.warn('currency convert error', err && err.message);
      return null;
    }
  }
}

module.exports = CurrencyClient;
