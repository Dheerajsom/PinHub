import { beforeEach, describe, expect, it, vi } from "vitest";

// A one-object fake of Vercel Blob with the semantics the lease relies on:
// `head` answers from the API, `get` from a CDN copy that can be older,
// `ifMatch` compares ETags at the origin, and `allowOverwrite: false` refuses
// an existing object (with a generic error, as the service does).
type Version = { body: string; etag: string; uploadedAt: number };
const store = vi.hoisted(() => ({
  origin: null as Version | null, cdn: null as Version | null,
  clock: 0, etag: 0, writes: 0, gate: null as Promise<void> | null,
}));

vi.mock("@vercel/blob", () => {
  class BlobPreconditionFailedError extends Error {}
  class BlobNotFoundError extends Error {}
  return {
    BlobPreconditionFailedError,
    BlobNotFoundError,
    head: vi.fn(async () => {
      if (!store.origin) throw new BlobNotFoundError();
      return { etag: store.origin.etag, uploadedAt: new Date(store.origin.uploadedAt) };
    }),
    get: vi.fn(async () => {
      const copy = store.cdn ?? store.origin;
      if (!copy) return null;
      return { statusCode: 200, blob: { etag: copy.etag }, stream: new Response(copy.body).body! };
    }),
    put: vi.fn(async (_path: string, body: string, options: { ifMatch?: string; allowOverwrite?: boolean }) => {
      // Let concurrent callers all finish their reads before any write lands.
      if (store.gate) await store.gate;
      if (options.ifMatch !== undefined && options.ifMatch !== store.origin?.etag) throw new BlobPreconditionFailedError();
      if (options.allowOverwrite === false && store.origin) throw new Error("This blob already exists");
      store.origin = { body, etag: `"${++store.etag}"`, uploadedAt: store.clock };
      store.writes += 1;
      return { etag: store.origin.etag };
    }),
    del: vi.fn(async (_path: string, options: { ifMatch?: string }) => {
      if (options.ifMatch !== store.origin?.etag) throw new BlobPreconditionFailedError();
      store.origin = null;
    }),
  };
});

const { blobDispatchLease } = await import("@/lib/server/dispatch-lease");
const interval = 40 * 60_000;
const now = Date.parse("2026-11-25T12:00:00Z");

function version(claimedAt: number, etag: string): Version {
  return { body: JSON.stringify({ claimedAt: new Date(claimedAt).toISOString() }), etag, uploadedAt: claimedAt };
}

/** Claims at `at`, with storage's clock at the same moment. */
function claim(at: number, lease = blobDispatchLease()) {
  store.clock = at;
  return lease.claim(at, interval);
}

describe("blob dispatch lease", () => {
  beforeEach(() => {
    store.origin = null;
    store.cdn = null;
    store.clock = now;
    store.etag = 0;
    store.writes = 0;
    store.gate = null;
  });

  async function race(count: number, seeded: boolean) {
    if (seeded) store.origin = version(now - 2 * interval, '"expired"');
    let open!: () => void;
    store.gate = new Promise((resolve) => (open = resolve));
    const claims = Array.from({ length: count }, () => claim(now));
    await new Promise((resolve) => setTimeout(resolve, 0));
    open();
    return Promise.all(claims);
  }

  it("lets exactly one concurrent caller claim an expired lease", async () => {
    const results = await race(4, true);
    expect(results.filter((result) => result === "claimed")).toHaveLength(1);
    expect(results.filter((result) => result === "lost")).toHaveLength(3);
    expect(store.writes).toBe(1);
  });

  it("lets exactly one concurrent caller create the first lease", async () => {
    const results = await race(4, false);
    expect(results.filter((result) => result === "claimed")).toHaveLength(1);
    expect(results.filter((result) => result === "lost")).toHaveLength(3);
    expect(store.writes).toBe(1);
  });

  it("claims an expired lease while the CDN still serves an older version", async () => {
    // Regression: on December 31, 2026 the lease was 48 hours old, but the ETag
    // came from an older CDN copy, so the write failed and no run started.
    store.origin = version(now - 48 * 60 * 60_000, '"current"');
    store.cdn = version(now - 50 * 60 * 60_000, '"older"');
    expect(await claim(now)).toBe("claimed");
    expect(store.writes).toBe(1);
  });

  it("honours a fresh claim that the CDN does not show yet", async () => {
    store.origin = version(now - 60_000, '"current"');
    store.cdn = version(now - 2 * interval, '"older"');
    expect(await claim(now)).toBe("active");
    expect(store.writes).toBe(0);
  });

  it("refuses a claim inside the interval and allows one after it", async () => {
    expect(await claim(now)).toBe("claimed");
    expect(await claim(now + interval - 1)).toBe("active");
    expect(await claim(now + interval)).toBe("claimed");
  });

  it("does not honour a claim dated far in the future forever", async () => {
    store.origin = version(now + 10 * interval, '"future"');
    expect(await claim(now)).toBe("claimed");
  });

  it("fails rather than guess when storage reports no usable time", async () => {
    store.origin = version(now - 2 * interval, '"current"');
    store.origin.uploadedAt = Number.NaN;
    await expect(claim(now)).rejects.toThrow("no upload time");
    expect(store.writes).toBe(0);
  });

  it("releases only its own claim", async () => {
    const lease = blobDispatchLease();
    expect(await claim(now, lease)).toBe("claimed");
    await lease.release();
    expect(store.origin).toBeNull();
    expect(await claim(now)).toBe("claimed");
  });
});
