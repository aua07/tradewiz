import { type User } from '@supabase/auth-helpers-nextjs';

export interface Profile {
  id: string;
  name: string | null;
  company: string | null;
  phone: string | null;
  email_notifications: boolean;
  push_notifications: boolean;
  created_at: string;
  updated_at: string;
}

export type { User };