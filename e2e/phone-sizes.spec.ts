import { expect, test, type Page } from "@playwright/test";

// Defects the mobile-mojo review found at particular phone sizes.
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.use({ isMobile: true, hasTouch: true });

test.describe("a large phone", () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test("choosing another connector leaves the reader at the connectors", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("textbox", { name: "Search boards" }).fill("Adafruit Grand Central M4 Express");
    await page.getByRole("button", { name: "Show Adafruit Grand Central M4 Express details" }).tap();
    const picker = page.getByRole("group", { name: "Connector" });
    await expect(picker).toBeVisible();
    for (const from of [130, 300]) {
      await picker.getByRole("button", { name: /^Power and control/ }).tap();
      await page.evaluate((top) => {
        const box = document.querySelector(".ph-connectors")!.getBoundingClientRect();
        window.scrollBy({ top: box.top - top, behavior: "instant" });
      }, from);
      for (const name of [/^All/, /^Power and control/, /^Digital/]) {
        await picker.getByRole("button", { name }).tap();
        await expect(picker.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
        // Scroll anchoring acts on the frame after the pins change.
        await page.waitForTimeout(150);
        await expect(picker).toBeInViewport();
      }
    }
  });
});

test.describe("the smallest phone", () => {
  test.use({ viewport: { width: 320, height: 568 } });

  test("Updates does not scroll sideways", async ({ page }) => {
    await page.goto("/updates");
    await expect(page.locator(".ph-redline").first()).toBeVisible();
    expect(await sideways(page)).toBe(0);
  });

  test("a long search on Prices stays inside the page, and clearing it keeps the field", async ({ page }) => {
    await page.goto("/prices");
    const field = page.getByRole("textbox", { name: "Search board prices" });
    await field.fill("adafruit_feather_esp32s3_reverse_tft");
    const link = page.getByRole("link", { name: /^Search pin maps for/ });
    const box = (await link.boundingBox())!;
    const list = (await page.locator("#price-results").boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(list.x);
    expect(box.x + box.width).toBeLessThanOrEqual(list.x + list.width);
    expect(await link.evaluate((node) => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(0);
    await page.getByRole("button", { name: "Clear search" }).tap();
    await expect(field).toBeFocused();
  });

  test("the price order is readable in full", async ({ page }) => {
    await page.goto("/prices");
    const sort = page.locator(".price-filter-sort select");
    await expect(sort).toBeVisible();
    expect((await sort.boundingBox())!.width).toBeGreaterThanOrEqual(176);
  });
});

test.describe("a small phone held sideways", () => {
  test.use({ viewport: { width: 667, height: 375 } });

  test("the price filters keep to one row", async ({ page }) => {
    await page.goto("/prices");
    await expect(page.locator(".price-filter-sort select")).toBeVisible();
    const tops = await page.locator(".price-filters > *").evaluateAll((parts) => parts.map((part) => Math.round(part.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
  });
});

test.describe("a common phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("filters that would list nothing are dimmed", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("textbox", { name: "Search boards" }).fill("pico");
    await page.locator(".ph-filter-toggle").tap();
    const empty = page.locator(".ph-option", { hasText: "AI accelerator" });
    await expect(empty).toContainText("0");
    const color = (option: typeof empty) => option.evaluate((node) => getComputedStyle(node).color);
    await expect.poll(() => color(empty)).not.toBe(await color(page.locator(".ph-option", { hasText: /^Microcontroller/ }).first()));
  });
});
