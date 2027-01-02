import { BlobNotFoundError, BlobPreconditionFailedError, del, head, put } from "@vercel/blob";
import { blobDeadline } from "./blob-deadline";

/**
 * How a claim ended. "active": an earlier claim still covers the interval.
 * "lost": the lease had expired, but another caller's write landed first.
 */
export type LeaseClaim = "claimed" | "active" | "lost";

/**
 * A cross-instance claim on the next price dispatch. Checking GitHub's latest
 * run and then dispatching is a read-then-act race: two scheduler calls that
 * land together both see no recent run and both dispatch. `claim` makes the
 * cooldown atomic: of any number of concurrent callers inside one interval,
 * exactly one gets "claimed".
 */
export type DispatchLease = {
  claim(now: number, intervalMs: number): Promise<LeaseClaim>;
  /** Gives the claim back after a failed dispatch so the next call can retry. */
  release(): Promise<void>;
};

export const dispatchLeasePath = "price-dispatch-lease.json";
const storageTimeoutMs = 8000;

type StoredLease = { claimedAt: number; etag: string };

/**
 * The current lease, from Blob's API rather than its public CDN. The CDN can
 * answer with an older version, whose ETag then fails every conditional write
 * and left an expired lease unclaimable (December 2026). `useCache: false` is
 * ignored for public blobs, and a query string does not reach past the CDN.
 * `head` is the read Vercel documents for `ifMatch` writes. It returns no body,
 * so the claim time is the upload time; every claim is one upload.
 */
async function readLease(): Promise<StoredLease | null> {
  try {
    const { etag, uploadedAt } = await head(dispatchLeasePath, { abortSignal: blobDeadline(storageTimeoutMs) });
    if (!etag || etag.startsWith("W/")) throw new Error("Lease storage returned no strong ETag");
    const claimedAt = uploadedAt.getTime();
    // An unknown time must not read as expired: that could start a second run.
    if (!Number.isFinite(claimedAt)) throw new Error("Lease storage returned no upload time");
    return { claimedAt, etag };
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }
}

function active(lease: StoredLease | null, now: number, intervalMs: number): boolean {
  // Storage sets the time and this server reads it, so allow for clock skew: a
  // claim slightly in the future is active, one far ahead is not honoured.
  return lease !== null && Math.abs(now - lease.claimedAt) < intervalMs;
}

/** The production lease, stored next to the price snapshot in Vercel Blob. */
export function blobDispatchLease(): DispatchLease {
  let held: string | null = null;
  return {
    async claim(now, intervalMs) {
      const current = await readLease();
      if (active(current, now, intervalMs)) return "active";
      try {
        const written = await put(dispatchLeasePath, JSON.stringify({ claimedAt: new Date(now).toISOString() }), {
          access: "public", addRandomSuffix: false, contentType: "application/json",
          cacheControlMaxAge: 60, abortSignal: blobDeadline(storageTimeoutMs),
          // Compare-and-swap: only the caller whose read is still current wins.
          ...(current ? { ifMatch: current.etag } : { allowOverwrite: false }),
        });
        held = written.etag;
        return "claimed";
      } catch (error) {
        if (error instanceof BlobPreconditionFailedError) return "lost";
        // `allowOverwrite: false` rejects a blob another caller just created
        // with a generic error; a fresh claim on re-read means we lost the race.
        if (!current && active(await readLease(), now, intervalMs)) return "lost";
        throw error;
      }
    },
    async release() {
      if (!held) return;
      const etag = held;
      held = null;
      await del(dispatchLeasePath, { ifMatch: etag, abortSignal: blobDeadline(storageTimeoutMs) });
    },
  };
}

/** An in-memory lease with the same contract, for tests and local runs. */
export function memoryDispatchLease(): DispatchLease & { claimedAt: number | null } {
  const lease = {
    claimedAt: null as number | null,
    async claim(now: number, intervalMs: number): Promise<LeaseClaim> {
      if (lease.claimedAt !== null && Math.abs(now - lease.claimedAt) < intervalMs) return "active";
      lease.claimedAt = now;
      return "claimed";
    },
    async release() {
      lease.claimedAt = null;
    },
  };
  return lease;
}
