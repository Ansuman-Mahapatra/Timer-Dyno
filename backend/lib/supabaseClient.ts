import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let _client: SupabaseClient | null = null;

/**
 * Returns the Supabase client, lazily created on first call.
 * Safe to call from Server Components and Client Components alike.
 * Throws a descriptive error if the .env.local credentials are missing.
 */
export function getSupabaseClient(): SupabaseClient {
  if (_client) return _client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

  if (!url || url === 'your_supabase_project_url_here') {
    throw new Error(
      '❌ NEXT_PUBLIC_SUPABASE_URL is not set. Open .env.local and paste your Supabase project URL.'
    );
  }
  if (!key || key === 'your_supabase_anon_public_key_here') {
    throw new Error(
      '❌ NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. Open .env.local and paste your Supabase anon/public key.'
    );
  }

  _client = createClient(url, key);
  return _client;
}

export const AUDIO_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_AUDIO_BUCKET ?? 'audio-tracks';
