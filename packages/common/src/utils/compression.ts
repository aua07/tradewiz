import pako from 'pako';

export function compressData(data: any): Uint8Array {
  const jsonString = JSON.stringify(data);
  const encoder = new TextEncoder();
  const uint8Array = encoder.encode(jsonString);
  return pako.deflate(uint8Array);
}

export function decompressData<T = any>(compressedData: Uint8Array): T {
  const decompressed = pako.inflate(compressedData);
  const decoder = new TextDecoder();
  const jsonString = decoder.decode(decompressed);
  return JSON.parse(jsonString);
}

export function compressString(str: string): Uint8Array {
  const encoder = new TextEncoder();
  const uint8Array = encoder.encode(str);
  return pako.deflate(uint8Array);
}

export function decompressString(compressedData: Uint8Array): string {
  const decompressed = pako.inflate(compressedData);
  const decoder = new TextDecoder();
  return decoder.decode(decompressed);
}

export function getCompressionRatio(original: Uint8Array, compressed: Uint8Array): number {
  return (1 - compressed.length / original.length) * 100;
}

export async function compressStream(
  readableStream: ReadableStream<Uint8Array>
): Promise<ReadableStream<Uint8Array>> {
  const deflate = new pako.Deflate();

  return new ReadableStream({
    async start(controller) {
      const reader = readableStream.getReader();
      
      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            const remaining = deflate.flush();
            if (remaining.length > 0) {
              controller.enqueue(remaining);
            }
            controller.close();
            break;
          }
          
          const compressed = deflate.push(value, false);
          if (compressed.length > 0) {
            controller.enqueue(compressed);
          }
        }
      } catch (error) {
        controller.error(error);
      }
    }
  });
}

export async function decompressStream(
  readableStream: ReadableStream<Uint8Array>
): Promise<ReadableStream<Uint8Array>> {
  const inflate = new pako.Inflate();

  return new ReadableStream({
    async start(controller) {
      const reader = readableStream.getReader();
      
      try {
        while (true) {
          const { done, value } = await reader.read();
          
          if (done) {
            const remaining = inflate.flush();
            if (remaining.length > 0) {
              controller.enqueue(remaining);
            }
            controller.close();
            break;
          }
          
          const decompressed = inflate.push(value, false);
          if (decompressed.length > 0) {
            controller.enqueue(decompressed);
          }
        }
      } catch (error) {
        controller.error(error);
      }
    }
  });
}