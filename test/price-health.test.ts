import { describe, expect, it } from "vitest";
import { boardPrices } from "@/lib/board-prices";
import type { RefreshResult } from "../scripts/lib/price-refresh";
import { assessPriceRun, brokenListingAgeMs, workflowAnnotation } from "../scripts/lib/price-health";

const now = Date.parse("2026-12-18T16:00:00Z");
const hour = 60 * 60 * 1000;
const at = (age: number) => new Date(now - age).toISOString();
const listings = (age: number) => boardPrices.map((price) => ({ ...price, checkedAt: at(age) }));
const run = (baseline: typeof boardPrices, failedIds: string[]): RefreshResult[] => baseline.map((listing) => failedIds.includes(listing.id)
  ? { id: listing.id, status: "failed", previousAmount: listing.amount, error: "Retailer redirects this listing to docs.arduino.cc/x (HTTP 301); the product may be retired" }
  : { id: listing.id, status: "checked", previousAmount: listing.amount, amount: listing.amount, stock: listing.stock, checkedAt: at(0) });

describe("price run health", () => {
  it("stays healthy when a few listings fail for days, and warns about each", () => {
    // Regression: retired listings failed the whole workflow every hour even
    // though every other price was published.
    const baseline = listings(hour);
    const arduino = baseline.filter((listing) => listing.retailer === "Arduino");
    const retired = arduino.slice(0, 3).map((listing) => ({ ...listing, checkedAt: at(11 * 24 * hour) }));
    const withRetired = baseline.map((listing) => retired.find((item) => item.id === listing.id) ?? listing);
    const health = assessPriceRun(withRetired, run(withRetired, retired.map((listing) => listing.id)), now);
    expect(health.healthy).toBe(true);
    expect(health.problems).toEqual([]);
    expect(health.warnings).toHaveLength(3);
    expect(health.warnings[0]).toContain(`${retired[0].id}: Retailer redirects`);
    expect(health.warnings[0]).toContain(retired[0].checkedAt);
  });

  it("stays healthy through a brief whole-store outage", () => {
    const baseline = listings(hour);
    const adafruit = baseline.filter((listing) => listing.retailer === "Adafruit").map((listing) => listing.id);
    expect(assessPriceRun(baseline, run(baseline, adafruit), now)).toMatchObject({ healthy: true, problems: [] });
  });

  it("fails when half of one retailer's listings have gone a day without a check", () => {
    const baseline = listings(brokenListingAgeMs);
    const arduino = baseline.filter((listing) => listing.retailer === "Arduino").map((listing) => listing.id);
    const half = arduino.slice(0, Math.ceil(arduino.length / 2));
    const health = assessPriceRun(baseline, run(baseline, half), now);
    expect(health.healthy).toBe(false);
    expect(health.problems).toEqual([`${half.length} of ${arduino.length} Arduino listings have failed for over 24 hours; the Arduino parser or access needs attention`]);
    // One listing short of half is still a per-listing problem.
    expect(assessPriceRun(baseline, run(baseline, half.slice(1)), now).healthy).toBe(true);
  });

  it("escapes workflow commands in annotation text", () => {
    expect(workflowAnnotation("warning", "a%b\r\n::error::x")).toBe("::warning::a%25b%0D%0A::error::x");
  });
});
