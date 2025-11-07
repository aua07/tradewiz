/**
 * Cryptographic utilities using the Web Crypto API for secure data handling.
 */

/**
 * Generate a cryptographically secure random key for encryption.
 */
export async function generateKey(): Promise<CryptoKey> {
  return await crypto.subtle.generateKey(
    {
      name: 'AES-GCM',
      length: 256,
    },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Generate a random initialization vector for AES-GCM encryption.
 */
function generateIv(): ArrayBuffer {
  return crypto.getRandomValues(new Uint8Array(12)).buffer;
}

/**
 * Encrypt data using AES-GCM.
 * @param data - Data to encrypt (string or object)
 * @param key - CryptoKey to use for encryption
 * @returns Object containing encrypted data and IV
 */
export async function encrypt(data: string | object, key: CryptoKey): Promise<{ encrypted: string; iv: string }> {
  const iv = generateIv();
  const textEncoder = new TextEncoder();
  const dataToEncrypt = typeof data === 'string' ? data : JSON.stringify(data);
  const encodedData = textEncoder.encode(dataToEncrypt);

  const encryptedData = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    key,
    encodedData
  );

  return {
    encrypted: Buffer.from(encryptedData).toString('base64'),
    iv: Buffer.from(iv).toString('base64'),
  };
}

/**
 * Decrypt data using AES-GCM.
 * @param encryptedData - Base64 encoded encrypted data
 * @param iv - Base64 encoded initialization vector
 * @param key - CryptoKey to use for decryption
 * @param isJson - Whether the decrypted data should be parsed as JSON
 * @returns Decrypted data as string or object
 */
export async function decrypt<T = string>(
  encryptedData: string,
  iv: string,
  key: CryptoKey,
  isJson = false
): Promise<T | string> {
  const decodedData = new Uint8Array(Buffer.from(encryptedData, 'base64')).buffer;
  const decodedIv = new Uint8Array(Buffer.from(iv, 'base64')).buffer;

  const decryptedData = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: decodedIv,
    },
    key,
    decodedData
  );

  const textDecoder = new TextDecoder();
  const decryptedText = textDecoder.decode(decryptedData);

  if (isJson) {
    return JSON.parse(decryptedText) as T;
  }

  return decryptedText;
}

/**
 * Hash data using SHA-256.
 * @param data - Data to hash
 * @returns Base64 encoded hash
 */
export async function hash(data: string): Promise<string> {
  const textEncoder = new TextEncoder();
  const encodedData = textEncoder.encode(data);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encodedData);
  return Buffer.from(hashBuffer).toString('base64');
}

/**
 * Derive a key from a password using PBKDF2.
 * @param password - Password to derive key from
 * @param salt - Salt for key derivation (if not provided, a new one will be generated)
 * @returns Object containing derived key and salt
 */
export async function deriveKey(
  password: string,
  salt?: ArrayBuffer
): Promise<{ key: CryptoKey; salt: string }> {
  const textEncoder = new TextEncoder();
  const encodedPassword = textEncoder.encode(password);
  const usedSalt = salt ? new Uint8Array(salt) : crypto.getRandomValues(new Uint8Array(16));

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encodedPassword,
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  const derivedKey = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: usedSalt,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );

  return {
    key: derivedKey,
    salt: Buffer.from(usedSalt).toString('base64'),
  };
}