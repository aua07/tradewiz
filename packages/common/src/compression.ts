import pako from 'pako';

/**
 * Compress data using gzip.
 * @param data - String or object to compress
 * @returns Base64 encoded compressed data
 */
export function compress(data: string | object): string {
  const stringData = typeof data === 'string' ? data : JSON.stringify(data);
  const compressedData = pako.gzip(stringData);
  return Buffer.from(compressedData).toString('base64');
}

/**
 * Decompress gzipped data.
 * @param compressedData - Base64 encoded compressed data
 * @param isJson - Whether to parse the decompressed data as JSON
 * @returns Decompressed data as string or parsed object
 */
export function decompress<T = string>(compressedData: string, isJson = false): T | string {
  const buffer = Buffer.from(compressedData, 'base64');
  const decompressedData = pako.ungzip(buffer, { to: 'string' });
  
  if (isJson) {
    return JSON.parse(decompressedData) as T;
  }

  return decompressedData;
}

/**
 * Check if data needs compression based on size threshold.
 * @param data - Data to check
 * @param threshold - Size threshold in bytes (default: 1KB)
 * @returns Whether the data should be compressed
 */
export function shouldCompress(data: string, threshold = 1024): boolean {
  return Buffer.from(data).length > threshold;
}

/**
 * Calculate compression ratio.
 * @param originalData - Original uncompressed data
 * @param compressedData - Compressed data (base64 encoded)
 * @returns Compression ratio (1 = no compression, < 1 = better compression)
 */
export function getCompressionRatio(originalData: string, compressedData: string): number {
  const originalSize = Buffer.from(originalData).length;
  const compressedSize = Buffer.from(compressedData, 'base64').length;
  return compressedSize / originalSize;
}