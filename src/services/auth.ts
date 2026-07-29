import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient } from './supabaseClient';

/**
 * Auth state as a tiny observable singleton, mirroring the AudioManager pattern
 * (subscribe + snapshot) so React can read it via useSyncExternalStore. This is
 * the React-facing half of authentication; the network calls live in the action
 * functions below, which drive the same store through onAuthStateChange.
 */
export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

export interface AuthState {
  status: AuthStatus;
  user: User | null;
}

export type AuthResult = { error: string | null };

let authState: AuthState = { status: 'loading', user: null };
const listeners = new Set<() => void>();

function setAuthState(next: AuthState) {
  authState = next;
  for (const cb of listeners) cb();
}

function stateForSession(session: Session | null): AuthState {
  return session ? { status: 'signedIn', user: session.user } : { status: 'signedOut', user: null };
}

export function subscribeAuth(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function getAuthState(): AuthState {
  return authState;
}

/** True when accounts are wired up (Supabase configured). */
export function isAuthAvailable(): boolean {
  return getSupabaseClient() !== null;
}

let initialized = false;

/**
 * Restore any persisted session and start listening for auth changes. `onSession`
 * fires once for the initial session and again on every sign-in/out — the
 * cloud-save layer hooks into it. Idempotent; safe to call once on app mount.
 */
export function initAuth(onSession?: (session: Session | null, event: string) => void): void {
  const supa = getSupabaseClient();
  if (!supa) {
    // Not configured → there is no account concept; settle as signed-out guest.
    setAuthState({ status: 'signedOut', user: null });
    return;
  }
  if (initialized) return;
  initialized = true;

  void supa.auth.getSession().then(({ data }) => {
    setAuthState(stateForSession(data.session));
    onSession?.(data.session, 'INITIAL_SESSION');
  });

  supa.auth.onAuthStateChange((event, session) => {
    setAuthState(stateForSession(session));
    onSession?.(session, event);
  });
}

function messageFrom(error: { message: string } | null): string | null {
  return error ? error.message : null;
}

export async function signUpWithEmail(email: string, password: string): Promise<AuthResult> {
  const supa = getSupabaseClient();
  if (!supa) return { error: 'Accounts are not available in this build.' };
  const { error } = await supa.auth.signUp({ email, password });
  return { error: messageFrom(error) };
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const supa = getSupabaseClient();
  if (!supa) return { error: 'Accounts are not available in this build.' };
  const { error } = await supa.auth.signInWithPassword({ email, password });
  return { error: messageFrom(error) };
}

/**
 * Start the Google OAuth flow. Web-only for now: redirects the browser to
 * Google and back to the app origin (Supabase completes the session via
 * detectSessionInUrl). Native Capacitor deep-link handling is a later pass.
 */
export async function signInWithGoogle(): Promise<AuthResult> {
  const supa = getSupabaseClient();
  if (!supa) return { error: 'Accounts are not available in this build.' };
  const { error } = await supa.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: globalThis.location?.origin },
  });
  return { error: messageFrom(error) };
}

export async function signOut(): Promise<AuthResult> {
  const supa = getSupabaseClient();
  if (!supa) return { error: null };
  const { error } = await supa.auth.signOut();
  return { error: messageFrom(error) };
}
