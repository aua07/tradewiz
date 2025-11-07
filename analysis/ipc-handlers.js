const AnalysisEngine = require('./analysisEngine');
const { saveKeys, readKeys } = require('./secureStore');
const { generatePDF } = require('./auditPacket');
const Logger = require('./logger');
const { withTimeout, DEFAULT_TIMEOUTS } = require('./timeoutWrapper');
const { progressManager, ProgressEventType } = require('./progressManager');
const { randomUUID } = require('crypto');
const path = require('path');

const logger = new Logger(process.env.APPDATA);

let engineInstance = null;

function initializeHandlers(engine) {
    engineInstance = engine;
}

// Helper to validate invoice data
function validateInvoice(invoice) {
    if (!invoice || !invoice.items || !Array.isArray(invoice.items)) {
        throw new Error('Invalid invoice data: missing or invalid items array');
    }

    for (const item of invoice.items) {
        if (!item.hsCode || !item.quantity || !item.unitPrice || !item.unit) {
            throw new Error('Invalid invoice data: missing required item fields');
        }
    }
}

// Helper to validate date parameters
function validateDateParams(year, month) {
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    
    if (year > currentYear || month < 1 || month > 12) {
        throw new Error('Invalid year or month');
    }
}

// Helper to validate keys
function validateKeys(keys) {
    if (!keys.primary || !keys.secondary || 
        typeof keys.primary !== 'string' || typeof keys.secondary !== 'string' ||
        !keys.primary.trim() || !keys.secondary.trim()) {
        throw new Error('Invalid keys: both primary and secondary keys are required');
    }
}

async function invokeAnalyze(event, invoice) {
    const operationId = randomUUID();

    try {
        if (!engineInstance) {
            throw new Error('Analysis engine not initialized');
        }

        validateInvoice(invoice);
        logger.info('Starting invoice analysis', { invoiceId: invoice.id });

        // Set up progress listener
        progressManager.addListener(operationId, (progress) => {
            event.sender.send('analysis:progress', { ...progress, invoiceId: invoice.id });
        });

        const result = await withTimeout(
            engineInstance.analyzeInvoice(invoice, operationId),
            DEFAULT_TIMEOUTS.ANALYSIS,
            'Invoice analysis'
        );
        
        logger.info('Invoice analysis completed', { invoiceId: invoice.id });
        event.sender.send('analysis:complete', { invoiceId: invoice.id });

        return result;
    } catch (err) {
        const isTimeout = err.message.includes('timed out');
        logger.error(
            isTimeout ? 'Invoice analysis timed out' : 'Invoice analysis failed',
            { invoiceId: invoice.id },
            err
        );
        throw err;
    }
}

async function refreshPriceStatsHandler(event, { hsCode, reporter, year, month, hsLevel }) {
    try {
        if (!hsCode || !reporter || !year || !month || !hsLevel) {
            throw new Error('Missing required parameters');
        }

        validateDateParams(year, month);
        
        logger.info('Refreshing price stats', { hsCode, reporter, year, month });
        const result = await withTimeout(
            refreshPriceStats(hsCode, reporter, year, month, hsLevel),
            DEFAULT_TIMEOUTS.PRICE_STATS,
            'Price stats refresh'
        );
        logger.info('Price stats refresh completed', { hsCode });
        
        return result;
    } catch (err) {
        const isTimeout = err.message.includes('timed out');
        logger.error(
            isTimeout ? 'Price stats refresh timed out' : 'Price stats refresh failed',
            { hsCode, reporter, year, month },
            err
        );
        throw err;
    }
}

async function saveKeysHandler(event, { primary, secondary, masterPassphrase }) {
    try {
        if (!masterPassphrase) {
            throw new Error('masterPassphrase required');
        }

        validateKeys({ primary, secondary });
        
        logger.info('Saving API keys');
        await withTimeout(
            saveKeys(process.env.APPDATA, { primary, secondary }, { masterPassphrase }, 'comtrade'),
            DEFAULT_TIMEOUTS.KEY_OPS,
            'Save API keys'
        );
        logger.info('API keys saved successfully');
        
        return true;
    } catch (err) {
        const isTimeout = err.message.includes('timed out');
        logger.error(
            isTimeout ? 'Save API keys timed out' : 'Failed to save API keys',
            {},
            err
        );
        throw err;
    }
}

async function readKeysHandler(event, { masterPassphrase }) {
    try {
        if (!masterPassphrase) {
            throw new Error('masterPassphrase required');
        }

        logger.info('Reading API keys');
        const keys = await withTimeout(
            readKeys(process.env.APPDATA, { masterPassphrase }, 'comtrade'),
            DEFAULT_TIMEOUTS.KEY_OPS,
            'Read API keys'
        );
        
        if (!keys) {
            logger.warn('No API keys found or decryption failed');
        } else {
            logger.info('API keys read successfully');
        }
        
        return keys;
    } catch (err) {
        const isTimeout = err.message.includes('timed out');
        logger.error(
            isTimeout ? 'Read API keys timed out' : 'Failed to read API keys',
            {},
            err
        );
        throw err;
    }
}

async function generateAuditPacketHandler(event, { invoiceId }) {
    try {
        if (!invoiceId) {
            throw new Error('Invoice ID required');
        }

        logger.info('Generating audit packet', { invoiceId });
        
        const outputDir = path.join(process.env.USERPROFILE, 'Documents', 'TradeWiz Audit Packets');
        const result = await withTimeout(
            generatePDF(invoiceId, outputDir),
            DEFAULT_TIMEOUTS.PDF_GEN,
            'Generate audit packet'
        );
        
        logger.info('Audit packet generated successfully', { invoiceId, outputPath: result.path });
        return result;
    } catch (err) {
        const isTimeout = err.message.includes('timed out');
        logger.error(
            isTimeout ? 'Audit packet generation timed out' : 'Failed to generate audit packet',
            { invoiceId },
            err
        );
        throw err;
    }
}

module.exports = {
    initializeHandlers,
    invokeAnalyze,
    refreshPriceStats: refreshPriceStatsHandler,
    saveKeys: saveKeysHandler,
    readKeys: readKeysHandler,
    generateAuditPacket: generateAuditPacketHandler
};