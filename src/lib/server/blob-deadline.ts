/**
 * A time limit for @vercel/blob's `head`, `put`, and `del`. They retry every
 * failure except an `AbortError`, and `AbortSignal.timeout()` aborts with a
 * `TimeoutError`: a stalled call then backed off for 17 to 34 minutes instead
 * of failing after its 8 or 15 seconds. `get` does not retry, so it can keep
 * using `AbortSignal.timeout()`.
 */
export function blobDeadline(ms: number): AbortSignal {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  // Never the reason a finished script stays running.
  timer.unref();
  return controller.signal;
}
