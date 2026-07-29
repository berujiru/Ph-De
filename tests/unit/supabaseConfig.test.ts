import { describe, expect, it } from 'vitest';
import { resolveSupabaseConfig, isSupabaseConfigured } from '../../src/supabaseConfig';

describe('resolveSupabaseConfig', () => {
  it('returns url + anon key when both are set', () => {
    const env = { VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: 'anon-key' };
    expect(resolveSupabaseConfig(env)).toEqual({ url: 'https://x.supabase.co', anonKey: 'anon-key' });
    expect(isSupabaseConfigured(env)).toBe(true);
  });

  it('trims surrounding whitespace', () => {
    const env = { VITE_SUPABASE_URL: '  https://x.supabase.co  ', VITE_SUPABASE_ANON_KEY: '  key  ' };
    expect(resolveSupabaseConfig(env)).toEqual({ url: 'https://x.supabase.co', anonKey: 'key' });
  });

  it('returns null (not configured) when either value is missing or blank', () => {
    expect(resolveSupabaseConfig({})).toBeNull();
    expect(resolveSupabaseConfig({ VITE_SUPABASE_URL: 'https://x.supabase.co' })).toBeNull();
    expect(resolveSupabaseConfig({ VITE_SUPABASE_URL: 'https://x.supabase.co', VITE_SUPABASE_ANON_KEY: '   ' })).toBeNull();
    expect(isSupabaseConfigured({})).toBe(false);
  });
});
