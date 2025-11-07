import { type SupabaseClient } from '@supabase/supabase-js';

export async function updateProfile(
  userId: string,
  data: {
    name?: string;
    company?: string;
    phone?: string;
    email_notifications?: boolean;
    push_notifications?: boolean;
  }
) {
  const response = await fetch('/api/profile', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      userId,
      data,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to update profile');
  }

  return response.json();
}

export async function updateNotificationPreferences(
  userId: string,
  preferences: {
    email_notifications?: boolean;
    push_notifications?: boolean;
  }
) {
  return updateProfile(userId, preferences);
}