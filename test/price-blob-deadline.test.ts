import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { BlobRequestAbortedError, head } from "@vercel/blob";
import { blobDeadline } from "@/lib/server/blob-deadline";

// Runs the real Blob SDK against a local server that accepts requests and
// never answers. The SDK retries a `TimeoutError`, so `AbortSignal.timeout()`
// left each call backing off for 17 to 34 minutes: the cron route hung past
// its own limit, and a stalled publish outlasted the price job.
let server: Server;
let requests = 0;

beforeAll(async () => {
  server = createServer(() => { requests += 1; });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  vi.stubEnv("VERCEL_BLOB_API_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.stubEnv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_teststore_notarealtoken");
});

beforeEach(() => { requests = 0; });

afterAll(async () => {
  vi.unstubAllEnvs();
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

describe("blob storage deadline", () => {
  it("ends a stalled call at its limit, without a retry", async () => {
    const start = performance.now();
    await expect(head("lease.json", { abortSignal: blobDeadline(100) })).rejects.toBeInstanceOf(BlobRequestAbortedError);
    expect(performance.now() - start).toBeLessThan(1000);
    expect(requests).toBe(1);
  });

  it("aborts with the one error name the SDK does not retry", async () => {
    const signal = blobDeadline(1);
    await vi.waitFor(() => expect(signal.aborted).toBe(true));
    expect((signal.reason as DOMException).name).toBe("AbortError");
  });
});

describe("the calls that need it", () => {
  // `get` is left out: it makes one request and never retries.
  it("gives every retrying Blob call that deadline", async () => {
    const calls: Array<[string, AbortSignal | undefined]> = [];
    const record = (name: string, result: unknown) => vi.fn(async (...args: unknown[]) => {
      const options = args.at(-1) as { abortSignal?: AbortSignal };
      calls.push([name, options.abortSignal]);
      return result;
    });
    vi.resetModules();
    vi.doMock("@vercel/blob", async (original) => ({
      ...(await original<typeof import("@vercel/blob")>()),
      head: record("head", { etag: '"1"', uploadedAt: new Date(0) }),
      put: record("put", { etag: '"2"' }),
      del: record("del", undefined),
    }));
    const deadlines = new Set<AbortSignal>();
    vi.doMock("@/lib/server/blob-deadline", () => ({
      blobDeadline: () => {
        const { signal } = new AbortController();
        deadlines.add(signal);
        return signal;
      },
    }));
    try {
      const { blobDispatchLease } = await import("@/lib/server/dispatch-lease");
      const { fallbackPrices, writeStoredPrices } = await import("@/lib/server/price-store");
      const lease = blobDispatchLease();
      expect(await lease.claim(Date.now(), 1000)).toBe("claimed");
      await lease.release();
      await writeStoredPrices(fallbackPrices().snapshot);
      expect(calls.map(([name]) => name)).toEqual(["head", "put", "del", "put"]);
      for (const [name, signal] of calls) expect(deadlines.has(signal!), name).toBe(true);
    } finally {
      vi.doUnmock("@vercel/blob");
      vi.doUnmock("@/lib/server/blob-deadline");
      vi.resetModules();
    }
  });
});
