'use client';

import * as React from 'react';
import { createBrowserClient } from '@/lib/supabase/client';

const SupabaseContext = React.createContext<ReturnType<typeof createBrowserClient> | undefined>(undefined);

export function SupabaseProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = React.useState(() => createBrowserClient());

  return (
    <SupabaseContext.Provider value={supabase}>
      {children}
    </SupabaseContext.Provider>
  );
}

export function useSupabase() {
  const context = React.useContext(SupabaseContext);
  if (context === undefined) {
    throw new Error('useSupabase must be used within a SupabaseProvider');
  }
  return { supabase: context };
}