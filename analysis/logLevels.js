/**
 * Log levels enum and their numeric priorities
 */
const LogLevel = {
    ERROR: { priority: 0, label: 'ERROR' },
    WARN:  { priority: 1, label: 'WARN' },
    INFO:  { priority: 2, label: 'INFO' },
    DEBUG: { priority: 3, label: 'DEBUG' }
};

// Export for external use
module.exports.LogLevel = LogLevel;