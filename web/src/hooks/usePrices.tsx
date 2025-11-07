import { useApi } from '@/hooks/useApi';
import { useBackgroundSync } from '@/hooks/useBackgroundSync';
import { useSyncQueue } from '@/lib/database/hooks';

interface PriceData {
  id: string;
  hsCode: string;
  price: number;
  currency: string;
  timestamp: string;
}

export function usePrices(hsCode: string) {
  const { data, error, isLoading, mutate } = useApi<PriceData[]>(`/api/prices/${hsCode}`);
  const syncQueue = useSyncQueue();

  // Enable background sync for this component
  useBackgroundSync();

  const addPrice = async (newPrice: Omit<PriceData, 'id' | 'timestamp'>) => {
    if (!navigator.onLine) {
      // Store in sync queue for later
      await syncQueue.add({
        action: 'create',
        resource: 'prices',
        data: newPrice,
      });
      return;
    }

    // If online, send directly to API
    await mutate({ body: newPrice });
  };

  return {
    prices: data,
    error,
    isLoading,
    addPrice,
  };
}

// Example usage in a component:
/*
function PriceList({ hsCode }: { hsCode: string }) {
  const { prices, error, isLoading, addPrice } = usePrices(hsCode);

  const handleAddPrice = async (price: number, currency: string) => {
    await addPrice({
      hsCode,
      price,
      currency,
    });
  };

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <h2>Prices for {hsCode}</h2>
      <ul>
        {prices?.map((price) => (
          <li key={price.id}>
            {price.price} {price.currency} ({new Date(price.timestamp).toLocaleDateString()})
          </li>
        ))}
      </ul>
      <button onClick={() => handleAddPrice(100, 'USD')}>Add Price</button>
    </div>
  );
}
*/