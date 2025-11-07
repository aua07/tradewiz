import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useApi } from '../hooks/useApi';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe('useApi', () => {
  it('should fetch data successfully', async () => {
    const { result } = renderHook(() => useApi('/api/analysis/123'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toMatchObject({
      id: '123',
      status: 'completed',
    });
  });

  it('should handle mutations', async () => {
    const { result } = renderHook(() => useApi('/api/analysis'), {
      wrapper: createWrapper(),
    });

    const newAnalysis = {
      hsCode: '850650',
      country: 'US',
    };

    result.current.mutate({ body: newAnalysis });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(result.current.data).toMatchObject({
      id: expect.any(String),
      status: 'pending',
      params: newAnalysis,
    });
  });

  it('should work offline', async () => {
    // Mock offline status
    const originalNavigator = { ...window.navigator };
    Object.defineProperty(window, 'navigator', {
      writable: true,
      value: {
        ...originalNavigator,
        onLine: false,
      },
    });

    const { result } = renderHook(() => useApi('/api/analysis/123'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(result.current.error).toBeDefined();

    // Restore navigator
    Object.defineProperty(window, 'navigator', {
      writable: true,
      value: originalNavigator,
    });
  });
});