'use client';

import { useState, useEffect } from 'react';

interface ServiceWorkerState {
  registration: ServiceWorkerRegistration | null;
  isOffline: boolean;
  updateAvailable: boolean;
}

export function useServiceWorker() {
  const [state, setState] = useState<ServiceWorkerState>({
    registration: null,
    isOffline: !navigator.onLine,
    updateAvailable: false,
  });

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      // Register service worker
      navigator.serviceWorker.register('/sw.js').then(registration => {
        setState(prev => ({ ...prev, registration }));

        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          if (newWorker) {
            newWorker.addEventListener('statechange', () => {
              if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                setState(prev => ({ ...prev, updateAvailable: true }));
              }
            });
          }
        });
      });

      // Listen for online/offline events
      const handleOnline = () => setState(prev => ({ ...prev, isOffline: false }));
      const handleOffline = () => setState(prev => ({ ...prev, isOffline: true }));

      window.addEventListener('online', handleOnline);
      window.addEventListener('offline', handleOffline);

      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
  }, []);

  const update = async () => {
    if (state.registration) {
      await state.registration.update();
      window.location.reload();
    }
  };

  return {
    ...state,
    update,
  };
}