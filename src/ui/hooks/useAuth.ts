import { useSyncExternalStore } from 'react';
import { getAuthState, subscribeAuth, isAuthAvailable, type AuthState } from '../../services/auth';

/**
 * React-facing auth state. Backed by useSyncExternalStore over the auth store
 * singleton (mirrors useAudio), so any component re-renders the instant the
 * player signs in or out. `available` is false when Supabase isn't configured —
 * callers use it to hide the account button entirely.
 */
export function useAuth(): AuthState & { available: boolean } {
  const state = useSyncExternalStore(subscribeAuth, getAuthState, getAuthState);
  return { ...state, available: isAuthAvailable() };
}
