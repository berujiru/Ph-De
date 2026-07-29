import { getSupabaseClient } from './supabaseClient';
import {
  getMetaState,
  subscribeMetaState,
  hydrateMetaState,
  hasMeaningfulProgress,
  type MetaStateData,
} from '../game/data/metaState';

/**
 * The cloud-save sync engine. It keeps the local metaState store and the
 * player's Supabase `player_saves` row in agreement:
 *
 *  - On sign-in it fetches the remote save and reconciles it with whatever the
 *    guest has locally (see `onSignedIn` for the resolution rules).
 *  - While signed in it debounce-pushes the full save blob on every change.
 *  - On sign-out it stops pushing; local play continues as a guest.
 *
 * The whole `MetaStateData` is stored as one jsonb blob keyed by user id — the
 * client owns the blob's shape (and its migrations, via normalizeMetaState).
 */
const TABLE = 'player_saves';
const PUSH_DEBOUNCE_MS = 1500;

/** How the UI resolved a guest-vs-cloud conflict when both have progress. */
export type ConflictChoice = 'local' | 'remote';
export type ConflictResolver = (local: MetaStateData, remote: MetaStateData) => Promise<ConflictChoice>;

let unsubscribe: (() => void) | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let lastSyncAt: number | null = null;
const syncListeners = new Set<() => void>();

/** Timestamp (ms) of the last successful push/pull, or null if never synced. */
export function getLastSyncAt(): number | null {
  return lastSyncAt;
}

export function subscribeCloudSync(cb: () => void): () => void {
  syncListeners.add(cb);
  return () => syncListeners.delete(cb);
}

function markSynced() {
  lastSyncAt = Date.now();
  for (const cb of syncListeners) cb();
}

async function fetchRemote(userId: string): Promise<MetaStateData | null> {
  const supa = getSupabaseClient();
  if (!supa) return null;
  const { data, error } = await supa.from(TABLE).select('data').eq('user_id', userId).maybeSingle();
  if (error || !data) return null;
  return (data.data ?? null) as MetaStateData | null;
}

async function pushRemote(userId: string, data: MetaStateData): Promise<void> {
  const supa = getSupabaseClient();
  if (!supa) return;
  const { error } = await supa.from(TABLE).upsert({ user_id: userId, data }, { onConflict: 'user_id' });
  if (!error) markSynced();
}

function schedulePush(userId: string) {
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void pushRemote(userId, getMetaState());
  }, PUSH_DEBOUNCE_MS);
}

function startPushLoop(userId: string) {
  stopPushLoop();
  unsubscribe = subscribeMetaState(() => schedulePush(userId));
}

function stopPushLoop() {
  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
  if (pushTimer) {
    clearTimeout(pushTimer);
    pushTimer = null;
  }
}

/**
 * Reconcile local + cloud saves for a freshly signed-in user, then start the
 * push loop. Rules:
 *   - No remote row yet          → upload the local save as the starting point.
 *   - Guest has no real progress  → take the cloud save wholesale.
 *   - Both have progress          → ask the UI (keep-this-device vs keep-cloud)
 *                                   and apply the choice, pushing when local wins.
 */
export async function onSignedIn(userId: string, resolveConflict: ConflictResolver): Promise<void> {
  const remote = await fetchRemote(userId);
  const local = getMetaState();

  if (!remote) {
    await pushRemote(userId, local);
  } else if (!hasMeaningfulProgress(local)) {
    hydrateMetaState(remote);
    markSynced();
  } else {
    const choice = await resolveConflict(local, remote);
    if (choice === 'remote') {
      hydrateMetaState(remote);
      markSynced();
    } else {
      await pushRemote(userId, local);
    }
  }

  startPushLoop(userId);
}

/** Stop syncing (sign-out). Local state and localStorage are left untouched. */
export function onSignedOut(): void {
  stopPushLoop();
}
