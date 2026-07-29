/**
 * Supabase credentials, resolved from Vite env vars (VITE_* — see .env.example).
 * Kept as a pure module (no @supabase import) so it unit-tests cleanly and can
 * be read anywhere in the web bundle. The actual client lives in
 * src/services/supabaseClient.ts.
 *
 * When the URL or anon key is blank/unset the game runs fully offline: the
 * account button is hidden and cloud save is a no-op (guest play only). This is
 * the default so the project builds and runs without a Supabase project wired up.
 */

type EnvLike = Record<string, string | boolean | undefined>;

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

function trimmed(raw: string | boolean | undefined): string {
  return typeof raw === 'string' ? raw.trim() : '';
}

/**
 * Resolve the Supabase URL + anon key, or `null` when either is missing. A
 * `null` result means "not configured" — callers should degrade to guest-only.
 */
export function resolveSupabaseConfig(env: EnvLike = import.meta.env): SupabaseConfig | null {
  const url = trimmed(env.VITE_SUPABASE_URL);
  const anonKey = trimmed(env.VITE_SUPABASE_ANON_KEY);
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

/** Whether Supabase-backed accounts / cloud save are available in this build. */
export function isSupabaseConfigured(env: EnvLike = import.meta.env): boolean {
  return resolveSupabaseConfig(env) !== null;
}
