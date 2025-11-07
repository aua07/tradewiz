const fs = require('fs');
const path = require('path');
const { LogLevel } = require('./logLevels');

// Default configuration
const DEFAULT_CONFIG = {
    maxFileSize: 10 * 1024 * 1024, // 10MB
    maxFiles: 30,                   // Keep 30 days of logs
    rotationInterval: 24 * 60 * 60 * 1000, // 24 hours
    cleanupInterval: 24 * 60 * 60 * 1000,  // 24 hours
    minLevel: LogLevel.INFO.priority,       // Default minimum log level
    compressOldLogs: true,                 // Compress logs older than current
};

// Sensitive patterns to redact
const SENSITIVE_PATTERNS = [
    /password/i,
    /passphrase/i,
    /key/i,
    /token/i,
    /secret/i,
    /credential/i,
    /auth/i
];

/**
 * Gets the directory for storing log files
 */
function getLogDir(appDataPath) {
    const logDir = path.join(appDataPath, 'logs');
    fs.mkdirSync(logDir, { recursive: true });
    return logDir;
}

/**
 * Formats a date as YYYY-MM-DD
 */
function formatDate(date) {
    return date.toISOString().slice(0, 10);
}

/**
 * Sanitizes an error object for logging
 */
function sanitizeError(err) {
    if (!err) return null;
    return {
        name: err.name,
        message: err.message,
        code: err.code,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    };
}

/**
 * Redacts sensitive data from objects
 */
function redactSensitiveData(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    
    const result = Array.isArray(obj) ? [...obj] : { ...obj };
    
    for (const key in result) {
        if (SENSITIVE_PATTERNS.some(pattern => pattern.test(key))) {
            result[key] = '[REDACTED]';
        } else if (typeof result[key] === 'object') {
            result[key] = redactSensitiveData(result[key]);
        }
    }
    
    return result;
}

/**
 * Compresses a log file using gzip
 */
async function compressLogFile(filePath) {
    const { createGzip } = require('zlib');
    const { promisify } = require('util');
    const pipeline = promisify(require('stream').pipeline);
    
    try {
        const gzip = createGzip();
        const source = fs.createReadStream(filePath);
        const destination = fs.createWriteStream(`${filePath}.gz`);
        
        await pipeline(source, gzip, destination);
        await fs.promises.unlink(filePath);
        return true;
    } catch (err) {
        console.error(`Failed to compress ${filePath}:`, err);
        return false;
    }
}

class RotatingLogger {
    constructor(appDataPath, config = {}) {
        if (!appDataPath) {
            throw new Error('appDataPath is required');
        }

        // Merge provided config with defaults
        this.config = { ...DEFAULT_CONFIG, ...config };
        
        // Initialize logger state
        this.logDir = getLogDir(appDataPath);
        this.currentFile = null;
        this.currentSize = 0;
        this.lastRotation = Date.now();
        
        // Set up periodic cleanup
        this.setupCleanupInterval();
        
        // Initial rotation to set up first log file
        this.rotateLog();
    }

    /**
     * Sets up periodic cleanup of old log files
     */
    setupCleanupInterval() {
        setInterval(() => {
            this.cleanupOldLogs()
                .catch(err => console.error('Log cleanup failed:', err));
        }, this.config.cleanupInterval);
    }

    /**
     * Rotates the current log file
     */
    async rotateLog() {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const newFile = path.join(this.logDir, `app_${timestamp}.log`);
        
        if (this.currentFile) {
            // Compress old log if enabled
            if (this.config.compressOldLogs) {
                await compressLogFile(this.currentFile);
            }
        }
        
        this.currentFile = newFile;
        this.currentSize = 0;
        this.lastRotation = Date.now();
    }

    /**
     * Cleans up old log files
     */
    async cleanupOldLogs() {
        const files = await fs.promises.readdir(this.logDir);
        const now = Date.now();
        
        for (const file of files) {
            const filePath = path.join(this.logDir, file);
            const stats = await fs.promises.stat(filePath);
            
            // Check if file is older than retention period
            const ageInDays = (now - stats.mtime.getTime()) / (24 * 60 * 60 * 1000);
            if (ageInDays > this.config.maxFiles) {
                await fs.promises.unlink(filePath);
            }
        }
    }

    /**
     * Writes a log entry
     */
    async write(level, msg, meta = null, error = null) {
        // Check if we should log this level
        if (level.priority > this.config.minLevel) return;

        try {
            // Check if we need to rotate
            const needsRotation = 
                this.currentSize >= this.config.maxFileSize ||
                Date.now() - this.lastRotation >= this.config.rotationInterval;

            if (needsRotation) {
                await this.rotateLog();
            }

            // Build log entry
            const entry = {
                timestamp: new Date().toISOString(),
                level: level.label,
                message: msg,
                metadata: meta ? redactSensitiveData(meta) : null,
                error: error ? sanitizeError(error) : null,
                context: {
                    pid: process.pid,
                    memory: Math.round(process.memoryUsage().heapUsed / 1024 / 1024) + 'MB',
                    node_env: process.env.NODE_ENV || 'production'
                }
            };

            // Write entry
            const line = JSON.stringify(entry) + '\n';
            await fs.promises.appendFile(this.currentFile, line);
            this.currentSize += line.length;

        } catch (logError) {
            // Fallback to console on error
            console.error('Logging failed:', logError);
            console.error('Original message:', msg);
        }
    }

    // Convenience methods for different log levels
    error(msg, meta, error) { this.write(LogLevel.ERROR, msg, meta, error); }
    warn(msg, meta) { this.write(LogLevel.WARN, msg, meta); }
    info(msg, meta) { this.write(LogLevel.INFO, msg, meta); }
    debug(msg, meta) { this.write(LogLevel.DEBUG, msg, meta); }

    /**
     * Gets current logger statistics
     */
    async getStats() {
        return {
            currentFile: this.currentFile,
            currentSize: this.currentSize,
            lastRotation: new Date(this.lastRotation),
            config: { ...this.config },
            logDir: this.logDir
        };
    }
}

module.exports = RotatingLogger;