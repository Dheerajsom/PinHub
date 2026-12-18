import type { BoardPrice } from "../../src/lib/board-price-schema";
import type { RefreshResult } from "./price-refresh";

/** How long a listing may go without a successful check before it counts as broken. */
export const brokenListingAgeMs = 24 * 60 * 60 * 1000;

export type PriceRunHealth = {
  /** False only when the price checker itself needs work; fails the CI job. */
  healthy: boolean;
  /** Systemic problems that need code or access changes. */
  problems: string[];
  /** Single listings that could not be checked this run; never fail the job. */
  warnings: string[];
};

/**
 * Decide whether an hourly run needs a human.
 *
 * A single listing failing is routine: stores retire products (redirects),
 * end sales (price jumps) and have brief outages. Failing the whole workflow for
 * that kept the job red for days at a time (December 1-7 and 18, 2026) while
 * every other listing was being published normally. Those failures are reported
 * as warnings, and the listing keeps its last verified, dated observation.
 *
 * The run is unhealthy only when at least half of one retailer's listings have
 * gone a full day without a successful check, which means the parser or access
 * to that store is broken rather than one product. A brief outage stays green.
 */
export function assessPriceRun(baseline: readonly BoardPrice[], results: readonly RefreshResult[], now: number): PriceRunHealth {
  const failed = new Map(results.filter((result) => result.status === "failed").map((result) => [result.id, result]));
  const warnings = baseline.filter((listing) => failed.has(listing.id)).map((listing) =>
    `${listing.id}: ${failed.get(listing.id)!.error ?? "unknown error"}; keeping the price verified ${listing.checkedAt}`);
  const problems: string[] = [];
  for (const retailer of [...new Set(baseline.map((listing) => listing.retailer))].sort()) {
    const listings = baseline.filter((listing) => listing.retailer === retailer);
    const broken = listings.filter((listing) => failed.has(listing.id) && !(now - Date.parse(listing.checkedAt) < brokenListingAgeMs));
    if (listings.length >= 2 && broken.length * 2 >= listings.length) {
      problems.push(`${broken.length} of ${listings.length} ${retailer} listings have failed for over 24 hours; the ${retailer} parser or access needs attention`);
    }
  }
  return { healthy: problems.length === 0, problems, warnings };
}

/** GitHub workflow-command escaping, so retailer text cannot inject commands. */
export function workflowAnnotation(level: "warning" | "error", message: string): string {
  return `::${level}::${message.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A")}`;
}
