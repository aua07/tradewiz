const { ipcMain } = require('electron');
const handlers = require('../../analysis/ipc-handlers');

// Mock dependencies
jest.mock('electron', () => ({
    ipcMain: {
        handle: jest.fn()
    }
}));

jest.mock('../../analysis/analysisEngine', () => ({
    analyzeInvoice: jest.fn(),
    refreshPriceStats: jest.fn()
}));

jest.mock('../../analysis/secureStore', () => ({
    saveKeys: jest.fn(),
    readKeys: jest.fn()
}));

// Set required environment variables for testing
process.env.APPDATA = require('os').tmpdir();
process.env.USERPROFILE = require('os').homedir();

jest.mock('../../analysis/auditPacket', () => ({
    generatePDF: jest.fn()
}));

// Use actual timeout wrapper implementation
jest.mock('../../analysis/timeoutWrapper', () => {
    const actual = jest.requireActual('../../analysis/timeoutWrapper');
    return {
        ...actual,
        DEFAULT_TIMEOUTS: {
            ANALYSIS: 100,    // 100ms for testing
            PRICE_STATS: 100,
            KEY_OPS: 100,
            PDF_GEN: 100
        }
    };
});

describe('IPC Handler Tests', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    describe('invoice:analyze', () => {
        test('handles invalid invoice data', async () => {
            const event = {};
            const invalidInvoice = {};

            try {
                await handlers.invokeAnalyze(event, invalidInvoice);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toContain('Invalid invoice data');
            }
        });

        test('handles analysis engine errors', async () => {
            const event = {};
            const validInvoice = {
                id: 'INV123',
                items: [{
                    hsCode: '123456',
                    quantity: 100,
                    unitPrice: 50,
                    unit: 'KG'
                }]
            };

            const mockError = new Error('Analysis failed');
            require('../../analysis/analysisEngine').analyzeInvoice.mockRejectedValue(mockError);

            try {
                await handlers.invokeAnalyze(event, validInvoice);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toBe('Analysis failed');
            }
        });

        test('handles operation timeout', async () => {
            const event = {};
            const validInvoice = {
                id: 'INV123',
                items: [{
                    hsCode: '123456',
                    quantity: 100,
                    unitPrice: 50,
                    unit: 'KG'
                }]
            };

            // Mock a slow operation that exceeds timeout
            require('../../analysis/analysisEngine').analyzeInvoice.mockImplementation(() => 
                new Promise(resolve => setTimeout(resolve, 200))
            );

            try {
                await handlers.invokeAnalyze(event, validInvoice);
                fail('Should have thrown a timeout error');
            } catch (err) {
                expect(err.message).toContain('timed out');
            }
        });
    });

    describe('priceStats:refresh', () => {
        test('handles missing parameters', async () => {
            const event = {};
            const params = {};

            try {
                await handlers.refreshPriceStats(event, params);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toContain('Missing required parameters');
            }
        });

        test('handles invalid year/month', async () => {
            const event = {};
            const params = {
                hsCode: '123456',
                reporter: 'USA',
                year: 2030, // Future year
                month: 13, // Invalid month
                hsLevel: 6
            };

            try {
                await handlers.refreshPriceStats(event, params);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toContain('Invalid year or month');
            }
        });

        test('handles operation timeout', async () => {
            const event = {};
            const params = {
                hsCode: '123456',
                reporter: 'USA',
                year: 2023,
                month: 12,
                hsLevel: 6
            };

            // Mock a slow operation that exceeds timeout
            require('../../analysis/analysisEngine').refreshPriceStats.mockImplementation(() => 
                new Promise(resolve => setTimeout(resolve, 200))
            );

            try {
                await handlers.refreshPriceStats(event, params);
                fail('Should have thrown a timeout error');
            } catch (err) {
                expect(err.message).toContain('timed out');
            }
        });
    });

    describe('keys:save', () => {
        test('handles missing master passphrase', async () => {
            const event = {};
            const keys = {
                primary: 'key1',
                secondary: 'key2'
            };

            try {
                await handlers.saveKeys(event, keys);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toContain('masterPassphrase required');
            }
        });

        test('handles invalid keys', async () => {
            const event = {};
            const keys = {
                primary: '', // Empty key
                secondary: null, // Invalid key
                masterPassphrase: 'validPassphrase123!'
            };

            try {
                await handlers.saveKeys(event, keys);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toContain('Invalid keys');
            }
        });

        test('handles operation timeout', async () => {
            const event = {};
            const keys = {
                primary: 'key1',
                secondary: 'key2',
                masterPassphrase: 'validPassphrase123!'
            };

            // Mock a slow operation that exceeds timeout
            require('../../analysis/secureStore').saveKeys.mockImplementation(() => 
                new Promise(resolve => setTimeout(resolve, 200))
            );

            try {
                await handlers.saveKeys(event, keys);
                fail('Should have thrown a timeout error');
            } catch (err) {
                expect(err.message).toContain('timed out');
            }
        });
    });

    describe('keys:read', () => {
        test('handles missing master passphrase', async () => {
            const event = {};
            const opts = {};

            try {
                await handlers.readKeys(event, opts);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toContain('masterPassphrase required');
            }
        });

        test('handles decryption failures', async () => {
            const event = {};
            const opts = {
                masterPassphrase: 'wrongpassword123!'
            };

            require('../../analysis/secureStore').readKeys.mockResolvedValue(null);

            const result = await handlers.readKeys(event, opts);
            expect(result).toBeNull();
        });

        test('handles operation timeout', async () => {
            const event = {};
            const opts = {
                masterPassphrase: 'validPassphrase123!'
            };

            // Mock a slow operation that exceeds timeout
            require('../../analysis/secureStore').readKeys.mockImplementation(() => 
                new Promise(resolve => setTimeout(resolve, 200))
            );

            try {
                await handlers.readKeys(event, opts);
                fail('Should have thrown a timeout error');
            } catch (err) {
                expect(err.message).toContain('timed out');
            }
        });
    });

    describe('invoice:generateAuditPacket', () => {
        test('handles missing invoice ID', async () => {
            const event = {};
            const params = {};

            try {
                await handlers.generateAuditPacket(event, params);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toContain('Invoice ID required');
            }
        });

        test('handles PDF generation errors', async () => {
            const event = {};
            const params = {
                invoiceId: 'INV123'
            };

            const mockError = new Error('PDF generation failed');
            require('../../analysis/auditPacket').generatePDF.mockRejectedValue(mockError);

            try {
                await handlers.generateAuditPacket(event, params);
                fail('Should have thrown an error');
            } catch (err) {
                expect(err.message).toBe('PDF generation failed');
            }
        });

        test('handles operation timeout', async () => {
            const event = {};
            const params = {
                invoiceId: 'INV123'
            };

            // Mock a slow operation that exceeds timeout
            require('../../analysis/auditPacket').generatePDF.mockImplementation(() => 
                new Promise(resolve => setTimeout(resolve, 200))
            );

            try {
                await handlers.generateAuditPacket(event, params);
                fail('Should have thrown a timeout error');
            } catch (err) {
                expect(err.message).toContain('timed out');
            }
        });
    });
});