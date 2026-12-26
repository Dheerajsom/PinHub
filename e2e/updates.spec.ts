import { expect, test } from "@playwright/test";
import { releases } from "../src/lib/updates";

test("Updates is one click from the catalog, filters by link, and opens a corrected pin map", async ({ page }) => {
  await page.goto("/");
  await page.locator("header.ph-header").getByRole("link", { name: /^Updates/ }).click();
  await expect(page).toHaveURL(/\/updates$/);
  await expect(page.getByRole("heading", { level: 1, name: "Updates" })).toBeVisible();
  await expect(page.getByRole("region", { name: /^New boards/ }).first()).toBeVisible();

  const filters = page.getByRole("navigation", { name: "Filter updates" });
  await filters.getByRole("link", { name: /^Corrections/ }).click();
  await expect(page).toHaveURL(/\?show=corrections$/);
  await expect(page.getByRole("region", { name: /^New boards/ })).toHaveCount(0);
  await expect(filters.getByRole("link", { name: /^Corrections/ })).toHaveAttribute("aria-current", "true");

  const pads = page.getByRole("table", { name: /RP2040-Zero/ });
  await expect(pads.getByRole("row", { name: /^21/ })).toContainText("3V3");
  await page.getByRole("link", { name: "Waveshare RP2040-Zero" }).click();
  await expect(page).toHaveURL(/\/boards\/waveshare-rp2040-zero#pins$/);
});

test("on a phone, the catalog's first screen leads to Updates and nothing overflows", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "PinHub sections" });
  await expect(nav.getByRole("link", { name: /^Updates/ })).toBeInViewport({ ratio: 1 });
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

test.describe("the new-update signals", () => {
  // Fixed so the 30-day window does not expire under the test.
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(`${releases[0].date}T12:00:00Z`));
  });

  test("a trace and a nav LED mark a new release until Updates is opened", async ({ page }) => {
    await page.goto("/");
    const line = page.getByRole("link", { name: /See what changed/ });
    const copper = line.locator(".ph-trace-copper");
    await expect(copper).toHaveCSS("animation-name", "ph-trace-route");
    await expect(line.locator(".ph-trace-signal")).toHaveCSS("animation-name", "ph-trace-signal");
    // The owner asked for the trace alone, without vias on it.
    await expect(line.locator("circle")).toHaveCount(0);
    const nav = page.getByRole("navigation", { name: "PinHub sections" });
    await expect(nav.getByRole("link", { name: /^Updates\s*, new/ })).toBeVisible();
    // The outline follows the box it is drawn around.
    const box = (await line.boundingBox())!;
    const outline = (await copper.boundingBox())!;
    expect(Math.abs(outline.width - box.width)).toBeLessThan(6);
    expect(Math.abs(outline.height - box.height)).toBeLessThan(6);

    await line.click();
    await expect(page).toHaveURL(/\/updates$/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("pinhub.updates.seen"))).toBe(releases[0].date);
    await expect(nav.getByRole("link", { name: /^Updates\s*, new/ })).toHaveCount(0);
    await page.goto("/");
    await expect(line).toBeVisible();
    await expect(page.locator(".ph-update-trace, .ph-update-led")).toHaveCount(0);
  });

  test("reduced motion, from the system or Settings, keeps the finished drawing still", async ({ page }) => {
    const still = async () => {
      await page.goto("/");
      await expect(page.locator(".ph-trace-copper")).toHaveCSS("stroke-dashoffset", "0px");
      await expect(page.locator(".ph-trace-signal")).toHaveCSS("display", "none");
      await expect(page.locator(".ph-update-led")).toHaveCSS("animation-name", "none");
      await page.goto("/updates");
      await expect(page.locator(".ph-tape li").first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Stop the tape" })).toHaveCount(0);
      expect(await page.evaluate(() => [...document.querySelectorAll("main *")].flatMap((node) =>
        [null, "::before", "::after"].map((part) => getComputedStyle(node, part).animationName)).filter((name) => name !== "none"),
      )).toEqual([]);
      await page.evaluate(() => localStorage.removeItem("pinhub.updates.seen"));
    };
    await page.emulateMedia({ reducedMotion: "reduce" });
    await still();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.evaluate(() => localStorage.setItem("pinhub.motion", "reduce"));
    await still();
  });
});

test("new boards come first, on a tape that advances, waits, and stops", async ({ page }) => {
  await page.goto("/updates");
  const newest = page.locator(".ph-release").first();
  await expect(newest.getByRole("region").first()).toHaveAccessibleName(/^New boards/);
  const tape = page.locator(".ph-tape");
  await expect(tape).toHaveCount(1);
  const position = () => tape.evaluate((node) => node.scrollLeft);
  await expect.poll(position, { timeout: 8000 }).toBeGreaterThan(170);

  await tape.hover();
  await page.waitForTimeout(700);
  const held = await position();
  await page.waitForTimeout(3200);
  expect(await position()).toBe(held);

  await page.getByRole("button", { name: "Stop the tape" }).click();
  await page.mouse.move(5, 5);
  await expect(page.getByRole("button", { name: "Run the tape" })).toBeVisible();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await page.waitForTimeout(3200);
  expect(await position()).toBe(held);
});

test("the correction details stay readable in the light theme", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("pinhub.theme", "light"));
  await page.goto("/updates?show=corrections");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const detail = page.locator(".ph-holes > li[data-caution] > h4 + p").first();
  const channels = (await detail.evaluate((node) => getComputedStyle(node).color)).match(/\d+/g)!.slice(0, 3).map(Number);
  // It once kept the dark theme's pale grey here, which vanished on white.
  expect(Math.max(...channels)).toBeLessThan(140);
});
