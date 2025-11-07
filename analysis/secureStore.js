// analysis/secureStore.js
const { validateMasterPassphrase } = require('./validation');
const Logger = require('./logger');

let _keytarAvailable;
const getKeytarAvailable = () => {
    if (_keytarAvailable === undefined) {
        try {
            require.resolve('keytar');
            _keytarAvailable = true;
        } catch (e) { 
            _keytarAvailable = false;
        }
    }
    return _keytarAvailable;
};

let keytar;
if (getKeytarAvailable()) {
    keytar = require('keytar');
}

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SERVICE = 'TradeWiz';
const ACCOUNTS = {
    comtrade: {
        primary: 'comtrade_primary',
        secondary: 'comtrade_secondary'
    },
    currency: {
        key: 'currency_key'
    }
};

const AES_ALGO = 'aes-256-gcm';
const IV_LEN = 12;

// Helper function to get encryption file path
const getEncFilePath = (appDataPath, keyType) => {
    return path.join(appDataPath, `${keyType}_keys.json.enc`);
};

async function saveToKeytar(keys, keyType) {
    if (!keytar) throw new Error('keytar not available');
    const accounts = ACCOUNTS[keyType];
    if (!accounts) throw new Error(`Invalid key type: ${keyType}`);

    // Normalize empty input
    if (!keys || typeof keys !== 'object') {
        keys = {};
    }

    // For each account, either save the key or delete if not provided
    for (const [key, account] of Object.entries(accounts)) {
        if (keys[key]) {
            try {
                await keytar.setPassword(SERVICE, account, keys[key]);
                logger?.info('Key saved successfully', { service: SERVICE, keyType, account });
            } catch (err) {
                logger?.error('Failed to save key', { service: SERVICE, keyType, account }, err);
                throw err;
            }
        } else {
            try {
                // Remove key if not provided in input
                await keytar.deletePassword(SERVICE, account);
                logger?.info('Key deleted successfully', { service: SERVICE, keyType, account });
            } catch (err) {
                logger?.error('Failed to delete key', { service: SERVICE, keyType, account }, err);
                throw err;
            }
        }
    }
}

async function readFromKeytar(keyType) {
    if (!keytar) return null;
    const accounts = ACCOUNTS[keyType];
    if (!accounts) throw new Error(`Invalid key type: ${keyType}`);

    const result = {};
    let hasKeys = false;

    for (const [key, account] of Object.entries(accounts)) {
        const value = await keytar.getPassword(SERVICE, account);
        if (value) {
            result[key] = value;
            hasKeys = true;
        }
    }

    return hasKeys ? result : null;
}

// AES file fallback (protected by a master passphrase)
function encryptToFile(appDataPath, masterPassphrase, keys, keyType) {
    if (!masterPassphrase) throw new Error('masterPassphrase is required');

    // Validate master passphrase strength
    const validation = validateMasterPassphrase(masterPassphrase);
    if (!validation.isValid) {
        throw new Error(`Invalid master passphrase: ${validation.errors.join(', ')}`);
    }
    
    // Normalize empty keys
    if (!keys || typeof keys !== 'object') {
        keys = {};
    }

    const outPath = getEncFilePath(appDataPath, keyType);
    // Ensure directory exists
    fs.mkdirSync(path.dirname(outPath), { recursive: true });

    // Delete file if no keys provided
    if (!Object.keys(keys).length) {
        if (fs.existsSync(outPath)) {
            fs.unlinkSync(outPath);
        }
        return null;
    }

    const key = crypto.createHash('sha256').update(masterPassphrase).digest();
    const iv = crypto.randomBytes(IV_LEN);
    const cipher = crypto.createCipheriv(AES_ALGO, key, iv, { authTagLength: 16 });
    const payload = JSON.stringify(keys);
    const enc = Buffer.concat([cipher.update(Buffer.from(payload, 'utf8')), cipher.final()]);
    const tag = cipher.getAuthTag();
    const blob = Buffer.concat([iv, tag, enc]);
    fs.writeFileSync(outPath, blob);
    return outPath;
}

function decryptFromFile(appDataPath, masterPassphrase, keyType) {
    if (!masterPassphrase) return null;

    // Validate master passphrase strength
    const validation = validateMasterPassphrase(masterPassphrase);
    if (!validation.isValid) {
        throw new Error(`Invalid master passphrase: ${validation.errors.join(', ')}`);
    }

    try {
        const p = getEncFilePath(appDataPath, keyType);
        if (!fs.existsSync(p)) return null;
        const blob = fs.readFileSync(p);
        
        // Validate minimum file size
        if (blob.length < IV_LEN + 16) return null;

        const iv = blob.slice(0, IV_LEN);
        const tag = blob.slice(IV_LEN, IV_LEN + 16);
        const enc = blob.slice(IV_LEN + 16);
        const key = crypto.createHash('sha256').update(masterPassphrase).digest();
        
        const decipher = crypto.createDecipheriv(AES_ALGO, key, iv, { authTagLength: 16 });
        decipher.setAuthTag(tag);

        let decrypted;
        try {
            decrypted = Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8');
        } catch (decryptErr) {
            // Wrong password or corrupted data
            logger?.error('Decryption failed', { keyType, reason: 'decryption_error' }, decryptErr);
            return null;
        }

        let result;
        try {
            result = JSON.parse(decrypted);
        } catch (parseErr) {
            // Invalid JSON
            logger?.error('Invalid JSON in decrypted data', { keyType, reason: 'invalid_json' }, parseErr);
            return null;
        }

        // Validate the result is an object and has keys
        if (!result || typeof result !== 'object' || !Object.keys(result).length) {
            logger?.error('Invalid key data structure', { 
                keyType,
                reason: 'invalid_data',
                details: {
                    isNull: !result,
                    type: typeof result,
                    hasKeys: result ? Object.keys(result).length > 0 : false
                }
            });
            return null;
        }

        logger?.info('Successfully decrypted and read keys', { keyType });
        return result;
    } catch (err) {
        // Any other errors (file read, etc)
        logger?.error('Failed to read encrypted file', { keyType }, err);
        return null;
    }
}

let logger;
function initLogger(appDataPath) {
    if (!logger && appDataPath) {
        logger = new Logger(appDataPath);
    }
}

module.exports = {
    get keytarAvailable() { return getKeytarAvailable(); },
    saveKeys: async (appDataPath, keys = {}, opts = {}, keyType = 'comtrade') => {
        initLogger(appDataPath);
        
        if (!['comtrade', 'currency'].includes(keyType)) {
            const err = new Error(`Invalid key type: ${keyType}`);
            logger?.error('Invalid key type provided', { keyType }, err);
            throw err;
        }

        // Normalize empty keys
        if (!keys || typeof keys !== 'object') {
            keys = {};
        }

        if (keytar) {
            await saveToKeytar(keys, keyType);
            return true;
        } else {
            // File mode requires masterPassphrase
            if (!opts.masterPassphrase) {
                throw new Error('masterPassphrase required for AES fallback');
            }
            const filePath = encryptToFile(appDataPath, opts.masterPassphrase, keys, keyType);
            return filePath !== null;
        }
    },
    readKeys: async (appDataPath, opts = {}, keyType = 'comtrade') => {
        initLogger(appDataPath);
        
        if (!['comtrade', 'currency'].includes(keyType)) {
            const err = new Error(`Invalid key type: ${keyType}`);
            logger?.error('Invalid key type provided', { keyType }, err);
            throw err;
        }

        if (keytar) {
            logger?.info('Using keytar for key storage', { keyType });
            return await readFromKeytar(keyType);
        } else {
            // File mode requires masterPassphrase
            if (!opts.masterPassphrase) {
                return null;
            }
            return decryptFromFile(appDataPath, opts.masterPassphrase, keyType);
        }
    },
    getEncFilePath
};
