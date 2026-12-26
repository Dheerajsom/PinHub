import { expect, test } from "@playwright/test";

test("What's new is one click from the catalog, filters by link, and opens a corrected pin map", async ({ page }) => {
  await page.goto("/");
  await page.locator("header.ph-header").getByRole("link", { name: /^What's new/ }).click();
  await expect(page).toHaveURL(/\/updates$/);
  await expect(page.getByRole("heading", { level: 1, name: "What's new" })).toBeVisible();
  await expect(page.getByRole("region", { name: /^Boards added/ }).first()).toBeVisible();

  const filters = page.getByRole("navigation", { name: "Filter updates" });
  await filters.getByRole("link", { name: /^Corrections/ }).click();
  await expect(page).toHaveURL(/\?show=corrections$/);
  await expect(page.getByRole("region", { name: /^Boards added/ })).toHaveCount(0);
  await expect(filters.getByRole("link", { name: /^Corrections/ })).toHaveAttribute("aria-current", "true");

  const pads = page.getByRole("table", { name: /RP2040-Zero/ });
  await expect(pads.getByRole("row", { name: /^21/ })).toContainText("3V3");
  await page.getByRole("link", { name: "Waveshare RP2040-Zero" }).click();
  await expect(page).toHaveURL(/\/boards\/waveshare-rp2040-zero#pins$/);
});

test("on a phone, the catalog's first screen leads to What's new and nothing overflows", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "PinHub sections" });
  await expect(nav.getByRole("link", { name: /^What's new/ })).toBeInViewport({ ratio: 1 });
  const latest = page.getByRole("link", { name: /See what changed/ });
  await expect(latest).toBeInViewport({ ratio: 1 });
  await latest.click();
  await expect(page).toHaveURL(/\/updates$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  for (const link of await page.getByRole("main").getByRole("link").all()) {
    const box = (await link.boundingBox())!;
    expect(Math.min(box.width, box.height), (await link.textContent()) ?? "").toBeGreaterThanOrEqual(43.5);
  }
});

test("the header keeps the nav clear of the wordmark and the buttons on a tablet", async ({ page }) => {
  for (const width of [768, 820, 1024, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const header = page.locator("header.ph-header");
    const brand = (await header.getByRole("heading", { level: 1 }).boundingBox())!;
    const nav = (await header.getByRole("navigation").boundingBox())!;
    const theme = (await header.getByRole("button").filter({ hasNotText: "Tools" }).first().boundingBox())!;
    expect(nav.x - (brand.x + brand.width), `${width} px`).toBeGreaterThanOrEqual(16);
    expect(theme.x - (nav.x + nav.width), `${width} px`).toBeGreaterThanOrEqual(8);
    expect(Math.abs(nav.y - theme.y), `${width} px, one row`).toBeLessThan(4);
  }
});
