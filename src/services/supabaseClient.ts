import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { resolveSupabaseConfig } from '../supabaseConfig';

/**
 * Lazily-created singleton Supabase client. Returns `null` when the project
 * isn't configured (see supabaseConfig) so every caller can cheaply degrade to
 * guest-only play. Sessions persist in localStorage and auto-refresh, so a
 * signed-in player stays signed in across reloads.
 */
let client: SupabaseClient | null | undefined;

export function getSupabaseClient(): SupabaseClient | null {
  if (client !== undefined) return client;
  const config = resolveSupabaseConfig();
  client = config
    ? createClient(config.url, config.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      })
    : null;
  return client;
}
