import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useApiCache } from '@/lib/database/hooks';
import { useToast } from '@/components/ui/use-toast';

interface FetchOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: any;
  headers?: Record<string, string>;
  cache?: boolean;
  cacheTTL?: number;
}

async function fetchWithCache(url: string, options: FetchOptions = {}, apiCache: ReturnType<typeof useApiCache>) {
  const {
    method = 'GET',
    body,
    headers = {},
    cache = true,
    cacheTTL = 60 // 60 minutes default TTL
  } = options;

  const cacheKey = `${method}:${url}:${body ? JSON.stringify(body) : ''}`;

  // Try to get from cache first if it's a GET request and caching is enabled
  if (method === 'GET' && cache) {
    const cachedData = await apiCache.get(cacheKey);
    if (cachedData) {
      return cachedData;
    }
  }

  try {
    const response = await fetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    // Cache the response if it's a GET request and caching is enabled
    if (method === 'GET' && cache) {
      await apiCache.set(cacheKey, data, cacheTTL);
    }

    return data;
  } catch (error) {
    // If offline and it's a GET request, try to get from cache as fallback
    if (!navigator.onLine && method === 'GET' && cache) {
      const cachedData = await apiCache.get(cacheKey);
      if (cachedData) {
        return cachedData;
      }
    }
    throw error;
  }
}

export function useApi<TData = unknown, TError extends { message: string } = Error>(
  endpoint: string,
  options: FetchOptions = {}
) {
  const queryClient = useQueryClient();
  const apiCache = useApiCache();
  const { toast } = useToast();

  const query = useQuery<TData, TError>({
    queryKey: [endpoint, options],
    queryFn: () => fetchWithCache(endpoint, options, apiCache),
    enabled: !!endpoint,
  });

  const mutation = useMutation<TData, TError, { body: any }>({
    mutationFn: ({ body }) => 
      fetchWithCache(endpoint, { ...options, method: 'POST', body }, apiCache),
    onSuccess: () => {
      // Invalidate the query to refetch data
      queryClient.invalidateQueries({ queryKey: [endpoint] });
      toast({
        title: 'Success',
        description: 'Operation completed successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });

  return {
    ...query,
    mutate: mutation.mutate,
    isLoading: query.isPending || mutation.isPending,
  };
}