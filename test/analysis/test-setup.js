// Mock the entire fs module to avoid file system operations
jest.mock('fs');

// Mock keytar for all tests
jest.mock('keytar', () => ({
  setPassword: jest.fn(),
  getPassword: jest.fn(),
  deletePassword: jest.fn()
}));

// Function to enable/disable keytar mode
function setKeytarMode(enabled) {
  const secureStore = require('../../analysis/secureStore');
  secureStore.keytarAvailable = enabled;
}

beforeEach(() => {
  // Clear all mocks before each test
  jest.clearAllMocks();
  
  // Only mock fs for non-logger tests
  if (!process.env.USE_REAL_FS) {
    const mockFs = require('fs');
    if (mockFs.existsSync.mockImplementation) {
      mockFs.existsSync.mockImplementation(() => true);
      mockFs.writeFileSync.mockImplementation(() => undefined);
      mockFs.readFileSync.mockImplementation(() => Buffer.from('mock-encrypted'));
      mockFs.mkdirSync.mockImplementation(() => undefined);
    }
  }
});

// Export helper function
module.exports = { setKeytarMode };

// Mock secureStore module to force file-based storage for all tests
jest.mock('../../analysis/secureStore', () => {
  // State stored within the mock factory
  const mockState = {
    keyStore: new Map(),
    stateStore: new Map(),
    keytarAvailable: false
  };

  const obj = {
    // Using Object.defineProperty to add getters/setters
    ...Object.defineProperties({}, {
      keytarAvailable: {
        get: () => mockState.keytarAvailable,
        configurable: true
      }
    }),

    saveKeys: jest.fn().mockImplementation(async (path, keys = {}, opts = {}, keyType = 'comtrade') => {
      const validation = require('../../analysis/validation').validateMasterPassphrase;
      
      if (!['comtrade', 'currency'].includes(keyType)) {
        return Promise.reject(new Error('Invalid key type'));
      }

      const useKeytar = mockState.keytarAvailable;
      if (!useKeytar && !opts.masterPassphrase) {
        return Promise.reject(new Error('masterPassphrase required for AES fallback'));
      }

      // Validate passphrase if not using keytar
      if (!useKeytar) {
        const result = validation(opts.masterPassphrase);
        if (!result.isValid) {
          return Promise.reject(new Error(`Invalid master passphrase: ${result.errors.join(', ')}`));
        }
      }

      // Handle empty keys
      if (typeof keys !== 'object' || !Object.keys(keys).length) {
        return Promise.resolve(false);
      }

      // Save keys with passphrase as part of key
      const storeKey = `${path}:${keyType}`;
      const currentKeys = mockState.stateStore.get(storeKey) || new Map();
      const keyPass = useKeytar ? 'keytar' : opts.masterPassphrase;
      currentKeys.set(keyPass, { ...keys });
      mockState.stateStore.set(storeKey, currentKeys);
      return Promise.resolve(true);
    }),

    readKeys: jest.fn().mockImplementation(async (path, opts = {}, keyType = 'comtrade') => {
      const validation = require('../../analysis/validation').validateMasterPassphrase;
      
      if (!['comtrade', 'currency'].includes(keyType)) {
        return Promise.reject(new Error('Invalid key type'));
      }

      const useKeytar = mockState.keytarAvailable;
      if (!useKeytar && !opts.masterPassphrase) {
        return Promise.resolve(null);
      }

      // Validate passphrase if not using keytar
      if (!useKeytar) {
        const result = validation(opts.masterPassphrase);
        if (!result.isValid) {
          return Promise.reject(new Error(`Invalid master passphrase: ${result.errors.join(', ')}`));
        }
      }

      // Only return keys for matching passphrase
      const storeKey = `${path}:${keyType}`;
      const currentKeys = mockState.stateStore.get(storeKey);
      if (!currentKeys) {
        return Promise.resolve(null);
      }

      const keyPass = useKeytar ? 'keytar' : opts.masterPassphrase;
      return Promise.resolve(currentKeys.get(keyPass) || null);
    }),

    getEncryptedFilePath: jest.fn().mockImplementation((path, keyType) => {
      return `${path}/${keyType}_keys.json.enc`;
    }),

    // Explicit method to enable/disable keytar
    _setKeytarMode: (enabled) => {
      mockState.keytarAvailable = enabled;
    }
  };

  // Add helper to clear state between tests
  obj._clearMockState = () => {
    mockState.keyStore.clear();
    mockState.stateStore.clear();
    mockState.keytarAvailable = false;
  };

  return obj;
});

// Clear mock state between tests
beforeEach(() => {
  const secureStore = require('../../analysis/secureStore');
  if (secureStore._clearMockState) {
    secureStore._clearMockState();
  }
});