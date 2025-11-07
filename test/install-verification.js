const fs = require("fs");
const path = require("path");
const DB = require("../analysis/db");

async function runVerification() {
    const results = {
        filePermissions: {},
        pathCreation: {},
        dbInit: false,
        updateCompatibility: false
    };

    try {
        // 1. Test file paths and permissions
        const appDataPath = process.env.APPDATA || path.join(process.env.HOME, "AppData", "Roaming");
        const tradewizPath = path.join(appDataPath, "TradeWiz");
        const dbPath = path.join(tradewizPath, "tradewiz.sqlite");
        const logsPath = path.join(tradewizPath, "logs");
        const auditPath = path.join(process.env.USERPROFILE, "Documents", "TradeWiz Audit Packets");

        // Create required directories
        [tradewizPath, logsPath, auditPath].forEach(dir => {
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            results.pathCreation[dir] = true;
            
            // Test write permissions
            const testFile = path.join(dir, "test-write");
            try {
                fs.writeFileSync(testFile, "test");
                fs.unlinkSync(testFile);
                results.filePermissions[dir] = true;
            } catch (err) {
                results.filePermissions[dir] = false;
                console.error(`Permission error in ${dir}:`, err);
            }
        });

        // 2. Test database initialization
        const db = new DB(dbPath);
        await db.connect();
        await db.migrate();
        results.dbInit = fs.existsSync(dbPath);

        // Test a simple database operation
        await db.savePriceStats({
            id: "test",
            hs_code: "1006",
            year: 2025,
            month: 11,
            sample_count: 1,
            p05: 0.1,
            p10: 0.2,
            p25: 0.3,
            median: 0.5,
            p75: 0.7,
            p90: 0.8,
            p95: 0.9,
            mean: 0.5,
            stddev: 0.2,
            unit: "kg",
            source: "test",
            last_updated: new Date().toISOString(),
            raw_values_blob: null
        });

        const testStats = await db.getPriceStats("test");
        if (testStats && testStats.hs_code === "1006") {
            results.dbInit = true;
        }

        await db.close();

        // 3. Test backup/restore for updates
        const backupPath = path.join(tradewizPath, "backup");
        if (!fs.existsSync(backupPath)) {
            fs.mkdirSync(backupPath);
        }
        
        if (fs.existsSync(dbPath)) {
            const backupFile = path.join(backupPath, "tradewiz.sqlite.bak");
            fs.copyFileSync(dbPath, backupFile);
            results.updateCompatibility = fs.existsSync(backupFile);
            fs.unlinkSync(backupFile);
        }

        return results;
    } catch (err) {
        console.error("Verification failed:", err);
        return results;
    }
}

// Run verification and log results
runVerification().then(results => {
    console.log("Installation Verification Results:", JSON.stringify(results, null, 2));
});

module.exports = { runVerification };
