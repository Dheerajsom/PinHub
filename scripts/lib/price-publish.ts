import { boardPrices } from "../../src/lib/board-prices";
import { mergePriceObservations } from "../../src/lib/price-snapshot";
import { priceStoreConfigured, readStoredPrices, writeStoredPrices } from "../../src/lib/server/price-store";
import { assessPriceRun } from "./price-health";
import { refreshListings, type RefreshOptions } from "./price-refresh";

export async function publishPrices(options: RefreshOptions = {}) {
  if (!priceStoreConfigured()) throw new Error("Configure Blob credentials before publishing prices");
  // A read error aborts; only a confirmed missing blob allows seeding.
  const stored = await readStoredPrices();
  const baseline = mergePriceObservations(boardPrices, stored?.snapshot.prices ?? []);
  // The curated amounts were reviewed by hand; a price back near them is not a
  // suspicious jump even when the last observation was a sale price.
  const reviewedPrices = options.reviewedPrices ?? new Map(boardPrices.map((price) => [price.id, price.amount]));
  const result = await refreshListings(baseline, { ...options, reviewedPrices });
  const now = (options.now ?? Date.now)();
  let published = false;
  if (!options.dryRun && result.failed < baseline.length) {
    await writeStoredPrices({ schemaVersion: 1, generatedAt: new Date(now).toISOString(), prices: result.updated }, stored?.etag);
    published = true;
  }
  const health = assessPriceRun(baseline, result.results, now);
  return { dryRun: Boolean(options.dryRun), published, checked: baseline.length - result.failed, failed: result.failed, ...health, results: result.results };
}
