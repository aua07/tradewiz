import { vi } from 'vitest';

export function createMockResponse<T>(data: T, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(data),
    text: () => Promise.resolve(JSON.stringify(data)),
    headers: new Headers(),
    body: null,
    bodyUsed: false,
    statusText: '',
    type: 'default',
    url: '',
    clone: () => createMockResponse(data, status),
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    blob: () => Promise.resolve(new Blob()),
    formData: () => Promise.resolve(new FormData()),
    redirected: false
  } as Response;
}

export function createMockError(status: number, message: string): Response {
  return createMockResponse({ message }, status);
}

export async function expectToThrow(
  fn: () => Promise<any> | any,
  ErrorClass: new (...args: any[]) => Error
): Promise<void> {
  let error: Error | undefined;
  
  try {
    await fn();
  } catch (e) {
    error = e as Error;
  }

  expect(error).toBeInstanceOf(ErrorClass);
}

export function mockDateNow(timestamp: number): void {
  const dateSpy = vi.spyOn(Date, 'now');
  dateSpy.mockImplementation(() => timestamp);
}

export function restoreDateNow(): void {
  vi.restoreAllMocks();
}

export function createAsyncIterator<T>(items: T[]): AsyncIterator<T> {
  let index = 0;
  
  return {
    next: async () => {
      if (index < items.length) {
        return { value: items[index++], done: false };
      }
      return { value: undefined, done: true };
    }
  };
}

export function mockConsoleError(): jest.SpyInstance {
  return vi.spyOn(console, 'error').mockImplementation(() => {});
}

export function mockConsoleWarn(): jest.SpyInstance {
  return vi.spyOn(console, 'warn').mockImplementation(() => {});
}

export function restoreConsole(): void {
  vi.restoreAllMocks();
}

// Mock storage
export class MockStorage implements Storage {
  private store: Record<string, string> = {};

  clear(): void {
    this.store = {};
  }

  getItem(key: string): string | null {
    return this.store[key] || null;
  }

  setItem(key: string, value: string): void {
    this.store[key] = value;
  }

  removeItem(key: string): void {
    delete this.store[key];
  }

  key(index: number): string | null {
    return Object.keys(this.store)[index] || null;
  }

  get length(): number {
    return Object.keys(this.store).length;
  }
}

// Mock fetch
export function mockFetch(response: any): void {
  global.fetch = vi.fn().mockImplementation(() =>
    Promise.resolve(createMockResponse(response))
  );
}

export function restoreFetch(): void {
  vi.restoreAllMocks();
}

// Wait utilities
export function wait(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export async function waitFor(
  callback: () => boolean | Promise<boolean>,
  timeout = 5000,
  interval = 100
): Promise<void> {
  const start = Date.now();
  
  while (Date.now() - start < timeout) {
    if (await callback()) {
      return;
    }
    await wait(interval);
  }
  
  throw new Error('Timeout waiting for condition');
}