import { AuthProvider } from '@/components/providers/auth-provider';
import { SupabaseProvider } from '@/lib/supabase/provider';
import { ToastProvider } from '@/components/ui/toast';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SupabaseProvider>
      <ToastProvider>
        <AuthProvider>
          {children}
        </AuthProvider>
      </ToastProvider>
    </SupabaseProvider>
  );
}