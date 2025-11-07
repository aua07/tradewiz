import { ComtradeCredentials } from '../types';

export class ApiKeyManager {
  private static readonly STORAGE_KEY = 'tradewiz:comtrade:credentials';
  private static readonly ENCRYPTION_KEY = 'tradewiz:comtrade:encryption';

  /**
   * Generate encryption key from master password
   */
  private static async deriveKey(masterPassword: string): Promise<CryptoKey> {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(masterPassword),
      { name: 'PBKDF2' },
      false,
      ['deriveBits', 'deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('tradewiz-salt'),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  /**
   * Encrypt API credentials
   */
  private static async encrypt(data: ComtradeCredentials, masterPassword: string): Promise<string> {
    const key = await this.deriveKey(masterPassword);
    const encoder = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    const encryptedData = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv
      },
      key,
      encoder.encode(JSON.stringify(data))
    );

    const result = {
      iv: Array.from(iv),
      data: Array.from(new Uint8Array(encryptedData))
    };

    return JSON.stringify(result);
  }

  /**
   * Decrypt API credentials
   */
  private static async decrypt(encryptedData: string, masterPassword: string): Promise<ComtradeCredentials> {
    const key = await this.deriveKey(masterPassword);
    const { iv, data } = JSON.parse(encryptedData);
    
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: new Uint8Array(iv)
      },
      key,
      new Uint8Array(data)
    );

    const decoder = new TextDecoder();
    return JSON.parse(decoder.decode(decrypted));
  }

  /**
   * Store API credentials securely
   */
  static async store(credentials: ComtradeCredentials, masterPassword: string): Promise<void> {
    try {
      const encrypted = await this.encrypt(credentials, masterPassword);
      localStorage.setItem(this.STORAGE_KEY, encrypted);
    } catch (error) {
      console.error('Failed to store API credentials:', error);
      throw new Error('Failed to securely store API credentials');
    }
  }

  /**
   * Retrieve stored API credentials
   */
  static async retrieve(masterPassword: string): Promise<ComtradeCredentials | null> {
    try {
      const encrypted = localStorage.getItem(this.STORAGE_KEY);
      if (!encrypted) return null;
      
      return await this.decrypt(encrypted, masterPassword);
    } catch (error) {
      console.error('Failed to retrieve API credentials:', error);
      throw new Error('Failed to retrieve API credentials');
    }
  }

  /**
   * Clear stored credentials
   */
  static clear(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }

  /**
   * Check if credentials exist
   */
  static hasStoredCredentials(): boolean {
    return localStorage.getItem(this.STORAGE_KEY) !== null;
  }

  /**
   * Validate API key format
   */
  static validateApiKey(key: string): boolean {
    // UN COMTRADE API keys are typically 32-character hexadecimal strings
    return /^[0-9a-f]{32}$/i.test(key);
  }
}