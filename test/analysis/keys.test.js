// test/analysis/keys.test.js
const fs = require('fs');
const path = require('path');
const secureStore = require('../../analysis/secureStore');
const crypto = require('crypto');
const os = require('os');
const { setKeytarMode } = require('./test-setup');

// Test file imports - mocks are configured in test-setup.js

describe('Key Rotation Tests', () => {
  let testPath;
  
  beforeEach(() => {
    testPath = path.join(os.tmpdir(), 'tradewiz-test-' + crypto.randomUUID());
    fs.mkdirSync(testPath, { recursive: true });
  });

  afterEach(() => {
    // Reset keytar availability mock if used
    try {
      jest.restoreAllMocks();
    } catch (err) {}
    
    // Clean up test directory
    if (fs.existsSync(testPath)) {
      fs.rmSync(testPath, { recursive: true, force: true });
    }
  });

  test('should rotate comtrade keys successfully with keytar', async () => {
    // Enable keytar for this test
    secureStore._setKeytarMode(true);

    const oldKeys = {
      primary: 'old-primary-key',
      secondary: 'old-secondary-key'
    };

    const newKeys = {
      primary: 'new-primary-key',
      secondary: 'new-secondary-key'
    };

    const masterPass = 'test-master-pass-123';

    // Save old keys with file fallback
    await secureStore.saveKeys(testPath, oldKeys, { masterPassphrase: masterPass });
    
    // Verify old keys are saved
    const savedOld = await secureStore.readKeys(testPath, { masterPassphrase: masterPass });
    expect(savedOld).toEqual(oldKeys);

    // Save new keys
    await secureStore.saveKeys(testPath, newKeys);
    
    // Verify new keys are saved
    const savedNew = await secureStore.readKeys(testPath);
    expect(savedNew).toEqual(newKeys);
  });

  test('should rotate comtrade keys successfully with file fallback', async () => {
    const oldKeys = {
      primary: 'old-primary-key',
      secondary: 'old-secondary-key'
    };

    const newKeys = {
      primary: 'new-primary-key',
      secondary: 'new-secondary-key'
    };

    const masterPass = 'test-master-pass-123';

    // Save old keys with file fallback
    const saved = await secureStore.saveKeys(testPath, oldKeys, { masterPassphrase: masterPass });
    expect(saved).toBe(true);
    
    // Verify old keys are saved
    const savedOld = await secureStore.readKeys(testPath, { masterPassphrase: masterPass });
    expect(savedOld).toEqual(oldKeys);

    // Save new keys
    await secureStore.saveKeys(testPath, newKeys, { masterPassphrase: masterPass });
    
    // Verify new keys are saved
    const savedNew = await secureStore.readKeys(testPath, { masterPassphrase: masterPass });
    expect(savedNew).toEqual(newKeys);

    // File exists and is encrypted
    const encFile = path.join(testPath, 'comtrade_keys.json.enc');
    expect(fs.existsSync(encFile)).toBe(true);
    
    // File content is encrypted
    const content = fs.readFileSync(encFile);
    expect(content.toString('utf8')).not.toContain('new-primary-key');
  });

  test('should handle key rotation failure with invalid master pass', async () => {
    const keys = {
      primary: 'test-primary-key',
      secondary: 'test-secondary-key'
    };

    const masterPass = 'test-master-pass-123';

    // Save keys with correct password
    const saved = await secureStore.saveKeys(testPath, keys, { masterPassphrase: masterPass });
    expect(saved).toBe(true);
    
    // Try to read with wrong password
    const result = await secureStore.readKeys(testPath, { masterPassphrase: 'wrong-pass' });
    expect(result).toBe(null);
  });

  test('should rotate currency keys successfully', async () => {
    const oldKeys = {
      key: 'old-currency-key'
    };

    const newKeys = {
      key: 'new-currency-key'
    };

    const masterPass = 'test-master-pass-123';

    // Save old currency keys
    const saved = await secureStore.saveKeys(testPath, oldKeys, { masterPassphrase: masterPass }, 'currency');
    expect(saved).toBe(true);
    
    // Verify old keys
    const savedOld = await secureStore.readKeys(testPath, { masterPassphrase: masterPass }, 'currency');
    expect(savedOld).toEqual(oldKeys);

    // Save new keys
    await secureStore.saveKeys(testPath, newKeys, { masterPassphrase: masterPass }, 'currency');
    
    // Verify new keys
    const savedNew = await secureStore.readKeys(testPath, { masterPassphrase: masterPass }, 'currency');
    expect(savedNew).toEqual(newKeys);

    // File exists and is encrypted
    const encFile = path.join(testPath, 'currency_keys.json.enc');
    expect(fs.existsSync(encFile)).toBe(true);
    
    // File content is encrypted
    const content = fs.readFileSync(encFile);
    expect(content.toString('utf8')).not.toContain('new-currency-key');
  });

  test('should handle empty keys during rotation', async () => {
    const masterPass = 'test-master-pass-123';

    // Try saving empty keys
    const saved = await secureStore.saveKeys(testPath, {}, { masterPassphrase: masterPass });
    expect(saved).toBe(false);
      
    // Reading back should return null since no keys were saved
    const result = await secureStore.readKeys(testPath, { masterPassphrase: masterPass });
    expect(result).toBe(null);
  });

  test('should handle invalid key types', async () => {
    const keys = {
      primary: 'test-key'
    };

    // Try with invalid key type
    await expect(secureStore.saveKeys(testPath, keys, { masterPassphrase: 'test' }, 'invalid'))
      .rejects.toThrow('Invalid key type');
  });
});