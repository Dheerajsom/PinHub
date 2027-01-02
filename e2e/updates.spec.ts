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
  // The address changes before the catalog leaves the page.
  await expect(page.getByRole("heading", { name: "Updates", level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  for (const link of await page.getByRole("main").getByRole("link").all()) {
    const box = (await link.boundingBox())!;
    expect(Math.min(box.width, box.height), (await link.textContent()) ?? "").toBeGreaterThanOrEqual(43.5);
  }
});

test.describe("the new-update signals", () => {
  // The update line is on the catalog below 1024 px.
  test.use({ viewport: { width: 768, height: 900 } });
  // Fixed so the 30-day window does not expire under the test.
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date(`${releases[0].date}T12:00:00Z`));
  });

  test("a trace marks a new release until Updates is opened", async ({ page }) => {
    await page.goto("/");
    const line = page.getByRole("link", { name: /See what changed/ });
    const copper = line.locator(".ph-trace-copper");
    await expect(copper).toHaveCSS("animation-name", "ph-trace-route");
    await expect(line.locator(".ph-trace-signal")).toHaveCSS("animation-name", "ph-trace-signal");
    // The owner asked for the trace alone, without vias on it.
    await expect(line.locator("circle")).toHaveCount(0);
    // The outline follows the box it is drawn around.
    const box = (await line.boundingBox())!;
    const outline = (await copper.boundingBox())!;
    expect(Math.abs(outline.width - box.width)).toBeLessThan(6);
    expect(Math.abs(outline.height - box.height)).toBeLessThan(6);

    await line.click();
    await expect(page).toHaveURL(/\/updates$/);
    await expect.poll(() => page.evaluate(() => localStorage.getItem("pinhub.updates.seen"))).toBe(releases[0].date);
    await page.goto("/");
    await expect(line).toBeVisible();
    await expect(page.locator(".ph-update-trace")).toHaveCount(0);
  });

  for (const [width, height] of [[1440, 900], [1100, 800], [768, 900], [390, 844], [844, 390]]) {
    test(`the Updates link is traced until the release is opened, at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto("/boards/raspberry-pi-pico");
      const link = page.getByRole("navigation", { name: "PinHub sections" }).getByRole("link", { name: "Updates (new)" });
      await expect(link.locator(".ph-trace-copper")).toHaveCSS("animation-name", "ph-trace-route");
      await expect(link.locator(".ph-trace-signal")).toHaveCSS("animation-name", "ph-trace-lap");
      // Inside the link, clear of the words in it.
      const box = (await link.boundingBox())!;
      const label = (await link.locator(".ph-nav-label").boundingBox())!;
      const outline = (await link.locator(".ph-trace-copper").boundingBox())!;
      expect(outline.x).toBeGreaterThanOrEqual(box.x - 2);
      expect(outline.x + outline.width).toBeLessThanOrEqual(box.x + box.width + 2);
      expect(outline.x).toBeLessThan(label.x - 3);
      expect(outline.x + outline.width).toBeGreaterThan(label.x + label.width + 3);

      await link.click();
      await expect(page).toHaveURL(/\/updates$/);
      // The loading screen has no navbar, so "no trace" alone can pass before the page has run.
      await expect.poll(() => page.evaluate(() => localStorage.getItem("pinhub.updates.seen"))).toBe(releases[0].date);
      await expect(page.locator(".ph-nav-trace")).toHaveCount(0);
      await page.goto("/");
      await expect(page.getByRole("navigation", { name: "PinHub sections" }).getByRole("link", { name: "Updates", exact: true })).toBeVisible();
      await expect(page.locator(".ph-nav-trace")).toHaveCount(0);
    });
  }

  test("reduced motion, from the system or Settings, keeps the finished drawing still", async ({ page }) => {
    const still = async () => {
      await page.goto("/");
      // One round the Updates link, one round the catalog's update line.
      await expect(page.locator(".ph-trace-copper")).toHaveCount(2);
      for (const copper of await page.locator(".ph-trace-copper").all()) await expect(copper).toHaveCSS("stroke-dashoffset", "0px");
      for (const signal of await page.locator(".ph-trace-signal").all()) await expect(signal).toHaveCSS("display", "none");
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
