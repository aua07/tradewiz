const path = require('path');
const Logger = require('../../analysis/logger');
const os = require('os');

// Use real fs for logger tests
process.env.USE_REAL_FS = 'true';
jest.unmock('fs');
const fs = require('fs');

describe('Logger Tests', () => {
    let logger;
    let testDir;
    
    beforeEach(() => {
        testDir = path.join(os.tmpdir(), 'tradewiz-test-' + Math.random().toString(36).slice(2));
        fs.mkdirSync(testDir, { recursive: true });
        logger = new Logger(testDir);
    });
    
    afterEach(() => {
        // Clean up test logs
        if (fs.existsSync(testDir)) {
            try {
                fs.rmSync(testDir, { recursive: true, force: true });
            } catch (err) {
                console.error('Failed to clean up test directory:', err);
            }
        }
        
        // Clear environment variables
        delete process.env.USE_REAL_FS;
    });
    
    test('Basic logging works', () => {
        logger.info('Test message');
        const logContent = fs.readFileSync(logger.file, 'utf8');
        const entry = JSON.parse(logContent);
        
        expect(entry.level).toBe('INFO');
        expect(entry.message).toBe('Test message');
        expect(entry.context).toBeDefined();
        expect(entry.timestamp).toBeDefined();
    });
    
    test('Sensitive data is redacted in metadata', () => {
        const meta = {
            password: 'secret123',
            masterPassphrase: 'verysecret',
            apiKey: '12345',
            user: 'john',
            nested: {
                secretToken: 'abcdef',
                publicInfo: 'visible'
            }
        };
        
        logger.info('Test with sensitive data', meta);
        const logContent = fs.readFileSync(logger.file, 'utf8');
        const entry = JSON.parse(logContent);
        
        expect(entry.metadata.password).toBe('[REDACTED]');
        expect(entry.metadata.masterPassphrase).toBe('[REDACTED]');
        expect(entry.metadata.apiKey).toBe('[REDACTED]');
        expect(entry.metadata.user).toBe('john');
        expect(entry.metadata.nested.secretToken).toBe('[REDACTED]');
        expect(entry.metadata.nested.publicInfo).toBe('visible');
    });
    
    test('Error objects are sanitized', () => {
        const err = new Error('Test error');
        err.code = 'TEST_ERROR';
        
        logger.error('Error occurred', { context: 'test' }, err);
        const logContent = fs.readFileSync(logger.file, 'utf8');
        const entry = JSON.parse(logContent);
        
        expect(entry.error.name).toBe('Error');
        expect(entry.error.message).toBe('Test error');
        expect(entry.error.code).toBe('TEST_ERROR');
        
        // Stack trace should only be included in development
        if (process.env.NODE_ENV === 'development') {
            expect(entry.error.stack).toBeDefined();
        } else {
            expect(entry.error.stack).toBeUndefined();
        }
    });
    
    test('Log rotation works', () => {
        // Create a big string
        const bigString = 'x'.repeat(1024 * 1024); // 1MB
        
        // Write enough to trigger rotation (>10MB)
        for (let i = 0; i < 12; i++) {
            logger.info('Large message', { data: bigString });
        }
        
        // Wait for file operations to complete
        for (let i = 0; i < 100; i++) {
            if (fs.existsSync(path.join(testDir, 'logs')) && fs.readdirSync(path.join(testDir, 'logs')).length > 0) {
                break;
            }
            require('child_process').execSync('sleep 0.1');
        }
        
        // Check that old log was rotated
        const logDir = path.join(testDir, 'logs');
        expect(fs.existsSync(logDir)).toBe(true);
        const logFiles = fs.readdirSync(logDir);
        expect(Array.isArray(logFiles)).toBe(true);
        expect(logFiles.length).toBeGreaterThanOrEqual(1);
        
        // Check for rotated files that have a timestamp
        const rotatedFiles = logFiles.filter(f => f.match(/.*_\d{4}-\d{2}-\d{2}T.*\.log$/));
        expect(rotatedFiles.length).toBeGreaterThan(0);
    });
    
    test('Arrays are handled correctly', () => {
        const meta = {
            items: [
                { password: 'secret1' },
                { token: 'secret2' },
                { normal: 'visible' }
            ]
        };
        
        logger.info('Test with array', meta);
        const logContent = fs.readFileSync(logger.file, 'utf8');
        const entry = JSON.parse(logContent);
        
        expect(entry.metadata.items[0].password).toBe('[REDACTED]');
        expect(entry.metadata.items[1].token).toBe('[REDACTED]');
        expect(entry.metadata.items[2].normal).toBe('visible');
    });
    
    test('Handles logging failures gracefully', () => {
        // Mock fs.appendFileSync to simulate a failure
        const mockAppendFileSync = jest.spyOn(fs, 'appendFileSync').mockImplementation(() => {
            throw new Error('Mock write error');
        });
        
        // Mock console.error to catch the fallback logging
        const mockConsoleError = jest.spyOn(console, 'error').mockImplementation();
        
        logger.info('This should fail but not throw');
        
        expect(mockConsoleError).toHaveBeenCalledWith('Logging failed:', expect.any(Error));
        expect(mockConsoleError).toHaveBeenCalledWith('Original message:', 'This should fail but not throw');
        
        mockConsoleError.mockRestore();
        mockAppendFileSync.mockRestore();
    });
});