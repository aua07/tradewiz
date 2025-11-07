import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Button } from '@/components/ui/button';
import { FaGithub, FaGoogle } from 'react-icons/fa';
import { toast } from 'sonner';

export function OAuthProviders() {
  const supabase = createClientComponentClient();

  const signInWithOAuth = async (provider: 'github' | 'google') => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) throw error;
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  return (
    <div className="grid gap-2 mt-4">
      <Button
        variant="outline"
        className="gap-2"
        onClick={() => signInWithOAuth('github')}
      >
        <FaGithub className="h-5 w-5" />
        Continue with GitHub
      </Button>
      <Button
        variant="outline"
        className="gap-2"
        onClick={() => signInWithOAuth('google')}
      >
        <FaGoogle className="h-5 w-5" />
        Continue with Google
      </Button>
    </div>
  );