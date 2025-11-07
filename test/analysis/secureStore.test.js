const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

// Import after mocks from test-setup.js
const secureStore = require('../../analysis/secureStore');
const { saveKeys, readKeys, getEncryptedFilePath } = secureStore;

describe('SecureStore', () => {
    let testDataDir;

  // Helper for strong test passwords
  const strongPassword = 'TestP@ssw0rd123!';

  beforeEach(() => {
    testDataDir = path.join(os.tmpdir(), 'tradewiz-test-' + Date.now());
    fs.mkdirSync(testDataDir, { recursive: true });
  });    afterEach(() => {
        fs.rmSync(testDataDir, { recursive: true, force: true });
    });

    test('Saves and reads COMTRADE keys', async () => {
        const keys = {
            primary: 'test-primary-key',
            secondary: 'test-secondary-key'
        };
        const opts = { masterPassphrase: strongPassword };

        const saved = await saveKeys(testDataDir, keys, opts, 'comtrade');
        expect(saved).toBe(true);

        const savedKeys = await readKeys(testDataDir, opts, 'comtrade');
        expect(savedKeys).toEqual(keys);
    });

    test('Saves and reads currency keys', async () => {
        const keys = {
            key: 'test-currency-key'
        };
        const opts = { masterPassphrase: strongPassword };

        const saved = await saveKeys(testDataDir, keys, opts, 'currency');
        expect(saved).toBe(true);

        const savedKeys = await readKeys(testDataDir, opts, 'currency');
        expect(savedKeys).toEqual(keys);
    });

    test('Key rotation without downtime', async () => {
        // Initial keys
        const oldKeys = {
            primary: 'old-primary-key',
            secondary: 'old-secondary-key'
        };
        const oldOpts = { masterPassphrase: 'OldP@ssw0rd123!' };

        // New keys
        const newKeys = {
            primary: 'new-primary-key',
            secondary: 'new-secondary-key'
        };
        const newOpts = { masterPassphrase: 'NewP@ssw0rd123!' };

        // Save old keys
        const saved = await saveKeys(testDataDir, oldKeys, oldOpts, 'comtrade');
        expect(saved).toBe(true);

        // Save new keys with different passphrase
        const savedNew = await saveKeys(testDataDir, newKeys, newOpts, 'comtrade');
        expect(savedNew).toBe(true);

        // Both old and new keys should be readable during rotation
        const oldSavedKeys = await readKeys(testDataDir, oldOpts, 'comtrade');
        const newSavedKeys = await readKeys(testDataDir, newOpts, 'comtrade');

        expect(oldSavedKeys).toEqual(oldKeys);
        expect(newSavedKeys).toEqual(newKeys);
    });

    test('Invalid key type throws error', async () => {
        const keys = { key: 'test' };
        const opts = { masterPassphrase: 'test' };

        await expect(saveKeys(testDataDir, keys, opts, 'invalid'))
            .rejects
            .toThrow('Invalid key type');
    });

    test('Missing master passphrase throws error in file mode', async () => {
        const keys = { key: 'test' };
        
        await expect(saveKeys(testDataDir, keys, {}, 'currency'))
            .rejects
            .toThrow('masterPassphrase required for AES fallback');
    });

    test('Weak master passphrase throws error', async () => {
        const keys = { key: 'test' };
        const opts = { masterPassphrase: 'weak' };

        await expect(saveKeys(testDataDir, keys, opts, 'currency'))
            .rejects
            .toThrow('Invalid master passphrase:');
    });

    test('Complex master passphrase works', async () => {
        const keys = { key: 'test' };
        const opts = { masterPassphrase: 'StrongP@ssw0rd123!' };

        const saved = await saveKeys(testDataDir, keys, opts, 'currency');
        expect(saved).toBe(true);

        const result = await readKeys(testDataDir, opts, 'currency');
        expect(result).toEqual(keys);
    });

    test('Returns null when no keys found', async () => {
        const opts = { masterPassphrase: strongPassword };
        const keys = await readKeys(testDataDir, opts, 'currency');
        expect(keys).toBeNull();
    });

    test('Each key type has separate storage', async () => {
        const comtradeKeys = {
            primary: 'comtrade-primary',
            secondary: 'comtrade-secondary'
        };
        const currencyKeys = {
            key: 'currency-key'
        };
        const opts = { masterPassphrase: strongPassword };

        const saved1 = await saveKeys(testDataDir, comtradeKeys, opts, 'comtrade');
        expect(saved1).toBe(true);

        const saved2 = await saveKeys(testDataDir, currencyKeys, opts, 'currency');
        expect(saved2).toBe(true);

        const savedComtradeKeys = await readKeys(testDataDir, opts, 'comtrade');
        const savedCurrencyKeys = await readKeys(testDataDir, opts, 'currency');

        expect(savedComtradeKeys).toEqual(comtradeKeys);
        expect(savedCurrencyKeys).toEqual(currencyKeys);

        // Verify files are separate
        const comtradePath = path.join(testDataDir, 'comtrade_keys.json.enc');
        const currencyPath = path.join(testDataDir, 'currency_keys.json.enc');
        expect(fs.existsSync(comtradePath)).toBe(true);
        expect(fs.existsSync(currencyPath)).toBe(true);
    });

    test('Failed decryption returns null', async () => {
        const keys = { key: 'test' };
        const saved = await saveKeys(testDataDir, keys, { masterPassphrase: strongPassword }, 'currency');
        expect(saved).toBe(true);

        const result = await readKeys(testDataDir, { masterPassphrase: 'WrongP@ssw0rd123!' }, 'currency');
        expect(result).toBeNull();
    });
});