/**
 * Wraps an async operation with timeout functionality
 * @param {Promise} promise The promise to wrap with timeout
 * @param {number} timeoutMs Timeout in milliseconds
 * @param {string} operationName Name of the operation for error messages
 * @returns {Promise} A new promise that rejects if the timeout is reached
 */
function withTimeout(promise, timeoutMs = 30000, operationName = 'operation') {
    const timeoutPromise = new Promise((_, reject) => {
        const id = setTimeout(() => {
            clearTimeout(id);
            reject(new Error(`${operationName} timed out after ${timeoutMs}ms`));
        }, timeoutMs);
    });

    return Promise.race([
        promise,
        timeoutPromise
    ]);
}

// Default timeouts for different operation types (in milliseconds)
const DEFAULT_TIMEOUTS = {
    ANALYSIS: 60000,  // 60s for complex invoice analysis
    PRICE_STATS: 45000, // 45s for price statistics refresh
    KEY_OPS: 10000,   // 10s for key operations
    PDF_GEN: 30000    // 30s for PDF generation
};

module.exports = {
    withTimeout,
    DEFAULT_TIMEOUTS
};