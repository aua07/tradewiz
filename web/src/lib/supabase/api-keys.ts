import { type SupabaseClient } from '@supabase/supabase-js';

export async function generateAPIKey(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc('generate_api_key');
  
  if (error) {
    throw error;
  }

  return data;
}

export async function revokeAPIKey(supabase: SupabaseClient, keyId: string) {
  const { error } = await supabase.rpc('revoke_api_key', {
    key_id: keyId,
  });

  if (error) {
    throw error;
  }
}