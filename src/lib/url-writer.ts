/**
 * The one place that writes view state to the address bar as someone types.
 *
 * Safari throws a SecurityError after about 100 history calls in a short
 * window (10 seconds now, 30 in older releases), and Next.js follows each
 * replaceState with one of its own from inside React, where nothing can catch
 * it. Writing the URL on every keystroke could therefore take the whole page
 * down. Text entry goes through `replaceUrlSoon`, which waits for a pause and
 * spaces its writes; deliberate choices go through `pushUrl` at once.
 *
 * There is one address bar, so the state here is module-wide on purpose.
 */

/** How long typing must pause before the URL catches up. */
export const urlQuietMs = 300;
/** At most 40 delayed writes in 30 seconds: 80 history calls with Next's own. */
export const urlMinGapMs = 750;
/** Safari's window is 10 seconds in current releases, so a refusal clears by then. */
export const urlRetryMs = 10_000;

let pending: string | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let lastWriteAt = Number.NEGATIVE_INFINITY;

function pathOf(url: string): string {
  return url.split(/[?#]/, 1)[0];
}

/** Compares the hash only when `url` carries one: the catalog never writes it. */
function isCurrent(url: string): boolean {
  const { pathname, search, hash } = window.location;
  return `${pathname}${search}${url.includes("#") ? hash : ""}` === url;
}

/** A write waiting for its pause, unless the reader has since left that page. */
function pendingHere(): string | null {
  return pending !== null && pathOf(pending) === window.location.pathname ? pending : null;
}

function schedule(url: string, delay: number) {
  clearTimeout(timer);
  pending = url;
  timer = setTimeout(flushUrl, delay);
}

function write(mode: "pushState" | "replaceState", url: string) {
  lastWriteAt = Date.now();
  try {
    window.history[mode](null, "", url);
  } catch {
    // The view already shows this state; only the address bar is behind.
    schedule(url, urlRetryMs);
  }
}

export function cancelPendingUrl() {
  clearTimeout(timer);
  pending = null;
}

/** Writes a waiting URL now, so a link, share button, or Back sees it. */
export function flushUrl() {
  const url = pendingHere();
  cancelPendingUrl();
  if (url !== null && !isCurrent(url)) write("replaceState", url);
}

/** Replaces the current entry once input pauses. The last call wins. */
export function replaceUrlSoon(url: string) {
  if (isCurrent(url)) {
    cancelPendingUrl();
    return;
  }
  // Clamped, so a device clock that jumps back cannot stall the write.
  const gapLeft = Math.min(urlMinGapMs, lastWriteAt + urlMinGapMs - Date.now());
  schedule(url, Math.max(urlQuietMs, gapLeft));
}

/** Adds a history entry now, after settling the entry it leaves behind. */
export function pushUrl(url: string) {
  flushUrl();
  if (!isCurrent(url)) write("pushState", url);
}

/** `location.search`, including a write that is still waiting. */
export function currentSearch(): string {
  const url = pendingHere();
  if (url === null) return window.location.search;
  const query = url.split("#", 1)[0];
  const start = query.indexOf("?");
  return start === -1 ? "" : query.slice(start);
}

if (typeof window !== "undefined") {
  // Before any click handler runs: links and share buttons read the real URL.
  window.addEventListener("click", flushUrl, true);
  window.addEventListener("pagehide", flushUrl);
  // The waiting URL belonged to the entry that Back just left.
  window.addEventListener("popstate", cancelPendingUrl);
}
