// analysis/db.js
const sqlite3 = require("sqlite3").verbose();
const path = require("path");
const fs = require("fs");

class DB {
  constructor(dbPath) {
    this.dbPath = dbPath;
    this.db = null;
  }

  connect() {
    return new Promise((resolve, reject) => {
      if (this.db) return resolve(this.db);
      
      // Ensure folder exists
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      this.db = new sqlite3.Database(this.dbPath, (err) => {
        if (err) return reject(err);
        
        this.db.run("PRAGMA foreign_keys = ON;", (err) => {
          if (err) return reject(err);
          resolve(this.db);
        });
      });
    });
  }

  migrate() {
    return new Promise((resolve, reject) => {
      this.connect()
        .then(db => {
          db.get("SELECT name FROM sqlite_master WHERE type=\'table\' AND name=\'invoices\'", (err, row) => {
            if (err) return reject(err);
            if (row && row.name === "invoices") return resolve();

            const sql = `
            BEGIN TRANSACTION;
            CREATE TABLE IF NOT EXISTS invoices (
              id TEXT PRIMARY KEY,
              reporter TEXT,
              hs_code TEXT,
              hs_level INTEGER,
              description TEXT,
              quantity REAL,
              quantity_unit TEXT,
              quantity_standard REAL,
              declared_value REAL,
              declared_currency TEXT,
              declared_value_usd REAL,
              partner_country_iso3 TEXT,
              shipment_date TEXT,
              evidence_path TEXT,
              lc_number TEXT,
              created_at TEXT,
              status TEXT,
              pfm_label TEXT,
              pfm_score REAL,
              pfm_stats_json TEXT,
              pcm_label TEXT,
              pcm_score REAL,
              pcm_metrics_json TEXT,
              composite_score REAL,
              analysis_timestamp TEXT
            );
            CREATE TABLE IF NOT EXISTS price_stats (
              id TEXT PRIMARY KEY,
              hs_code TEXT,
              year INTEGER,
              month INTEGER,
              sample_count INTEGER,
              p05 REAL, p10 REAL, p25 REAL, median REAL, p75 REAL, p90 REAL, p95 REAL,
              mean REAL,
              stddev REAL,
              unit TEXT,
              source TEXT,
              last_updated TEXT,
              raw_values_blob BLOB
            );
            CREATE INDEX IF NOT EXISTS idx_price_stats_hs ON price_stats(hs_code);
            COMMIT;
            `;
            
            db.exec(sql, (err) => {
              if (err) return reject(err);
              resolve();
            });
          });
        })
        .catch(reject);
    });
  }

  saveInvoice(invoice) {
    return new Promise((resolve, reject) => {
      this.connect()
        .then(db => {
          const stmt = `
          INSERT OR REPLACE INTO invoices (
            id, reporter, hs_code, hs_level, description, quantity, quantity_unit, quantity_standard,
            declared_value, declared_currency, declared_value_usd, partner_country_iso3, shipment_date,
            evidence_path, lc_number, created_at, status, pfm_label, pfm_score, pfm_stats_json,
            pcm_label, pcm_score, pcm_metrics_json, composite_score, analysis_timestamp
          ) VALUES (
            $id, $reporter, $hs_code, $hs_level, $description, $quantity, $quantity_unit, $quantity_standard,
            $declared_value, $declared_currency, $declared_value_usd, $partner_country_iso3, $shipment_date,
            $evidence_path, $lc_number, $created_at, $status, $pfm_label, $pfm_score, $pfm_stats_json,
            $pcm_label, $pcm_score, $pcm_metrics_json, $composite_score, $analysis_timestamp
          );
          `;
          db.run(stmt, invoice, (err) => {
            if (err) return reject(err);
            resolve();
          });
        })
        .catch(reject);
    });
  }

  getPriceStats(id) {
    return new Promise((resolve, reject) => {
      this.connect()
        .then(db => {
          db.get("SELECT * FROM price_stats WHERE id = ?", [id], (err, row) => {
            if (err) return reject(err);
            resolve(row || null);
          });
        })
        .catch(reject);
    });
  }

  savePriceStats(row) {
    return new Promise((resolve, reject) => {
      this.connect()
        .then(db => {
          const stmt = `
          INSERT OR REPLACE INTO price_stats (
            id, hs_code, year, month, sample_count, p05, p10, p25, median, p75, p90, p95, mean, stddev, unit, source, last_updated, raw_values_blob
          ) VALUES (
            $id, $hs_code, $year, $month, $sample_count, $p05, $p10, $p25, $median, $p75, $p90, $p95, $mean, $stddev, $unit, $source, $last_updated, $raw_values_blob
          );
          `;
          db.run(stmt, row, (err) => {
            if (err) return reject(err);
            resolve();
          });
        })
        .catch(reject);
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      if (!this.db) return resolve();
      this.db.close((err) => {
        if (err) return reject(err);
        this.db = null;
        resolve();
      });
    });
  }
}

module.exports = DB;
