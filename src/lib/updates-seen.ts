import { useCallback, useSyncExternalStore } from "react";

/** Local-storage key; holds the date of the newest release this browser has opened. */
export const updatesSeenStorageKey = "pinhub.updates.seen";

/** After this long a release is no longer news, even to a first-time visitor. */
const newForDays = 30;
const dayMs = 86_400_000;

function dayTime(date: string): number {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? Date.parse(`${date}T00:00:00Z`) : Number.NaN;
}

/** A stored day, or null for anything malformed or still to come (which would hide every release). */
export function parseUpdatesSeen(stored: string | null, now: number): string | null {
  const time = stored === null ? Number.NaN : dayTime(stored);
  return time <= now + dayMs ? stored : null;
}

/** Whether a release from `latest` is recent and later than the last one opened here. */
export function isNewUpdate(latest: string, seen: string | null, now: number): boolean {
  return now - dayTime(latest) <= newForDays * dayMs && (seen === null || seen < latest);
}

const listeners = new Set<() => void>();
/** Kept for the visit when the browser refuses the write. */
let sessionSeen: string | null = null;

function onStorage(event: StorageEvent) {
  if (event.key !== null && event.key !== updatesSeenStorageKey) return;
  sessionSeen = null;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

function readSeen(now: number): string | null {
  if (sessionSeen !== null) return sessionSeen;
  try {
    return parseUpdatesSeen(window.localStorage.getItem(updatesSeenStorageKey), now);
  } catch {
    return null;
  }
}

export function markUpdatesSeen(latest: string) {
  sessionSeen = latest;
  try {
    window.localStorage.setItem(updatesSeenStorageKey, latest);
  } catch {
    // Still counts as seen for this visit.
  }
  for (const listener of listeners) listener();
}

/** False on the server and for the first render, so nothing flashes for someone who is up to date. */
export function useNewUpdate(latest: string): boolean {
  const read = useCallback(() => {
    const now = Date.now();
    return isNewUpdate(latest, readSeen(now), now);
  }, [latest]);
  return useSyncExternalStore(subscribe, read, () => false);
}
