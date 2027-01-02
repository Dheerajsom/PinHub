import { devices, expect, test, type Locator } from "@playwright/test";

// Touch controls that earlier mobile gates measured under 44 px: the catalog's
// active-filter Remove chips (34 px), the pin filter chips (36 px), and the
// header's theme and GitHub controls (40 px).

const minimum = 44;

async function expectTouchSize(locator: Locator, label: string) {
  // The board page swaps its prerendered workbench for the live one after
  // hydration; wait out that swap instead of measuring a detached node.
  await expect(locator, label).toBeVisible();
  const box = await locator.boundingBox();
  expect(box, label).not.toBeNull();
  expect(box!.height, `${label} height`).toBeGreaterThanOrEqual(minimum);
}

for (const viewport of [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
]) {
  test.describe(`touch targets at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true, userAgent: devices["Pixel 5"].userAgent });

    test("the filter count changes nothing else in the phone header", async ({ page }) => {
      await page.goto("/?pinout=yes");
      const bar = page.locator("[data-sticky-header]");
      const filters = bar.getByRole("button", { name: /^Filters/ });
      await expect(filters).toHaveText(/Filters\s*1/);
      const height = (await bar.boundingBox())!.height;
      const box = await filters.boundingBox();
      await filters.tap();
      await page.getByRole("button", { name: "Remove In-app pin map filter" }).tap();
      await expect(filters).toHaveText("Filters");
      expect((await bar.boundingBox())!.height).toBe(height);
      // The button springs back from the tap first.
      await expect.poll(() => filters.boundingBox()).toEqual(box);
    });

    test("catalog header controls and Remove chips are at least 44 px tall", async ({ page }) => {
      await page.goto("/?pinout=yes");
      const filters = page.getByRole("button", { name: /^Filters\s*1$/ });
      await expect(filters).toBeVisible();
      await expectTouchSize(filters, "Filters");
      await filters.tap();
      const chip = page.getByRole("button", { name: /^Remove .* filter$/ }).first();
      await expect(chip).toBeVisible();
      await expectTouchSize(chip, "Remove filter chip");
      await expectTouchSize(page.getByRole("button", { name: "Settings" }), "Settings");
      // Phones choose the theme in Settings and find GitHub in the footer.
      await expect(page.getByRole("button", { name: /^Use (light|dark) theme$/ })).toBeHidden();
      await expect(page.getByRole("link", { name: /View PinHub source on GitHub/ })).toBeHidden();
      await expectTouchSize(page.getByRole("link", { name: /^PinHub on GitHub/ }), "GitHub link");
    });

    test("comparison links and actions are at least 44 px tall", async ({ page }) => {
      await page.goto("/compare?boards=raspberry-pi-5,nvidia-jetson-agx-orin-devkit");
      for (const name of ["Pin map", "Show identical", "Share", "Clear comparison"]) {
        const control = page.getByRole("link", { name }).or(page.getByRole("button", { name }));
        await expectTouchSize(control.filter({ visible: true }).first(), name);
        const box = await control.filter({ visible: true }).first().boundingBox();
        expect(box!.width, `${name} width`).toBeGreaterThanOrEqual(minimum);
      }
      await expectTouchSize(page.getByRole("button", { name: /^Remove .* from comparison$/ }).filter({ visible: true }).first(), "remove board");
      await expectTouchSize(page.getByRole("link", { name: /Raspberry Pi 5/ }).filter({ visible: true }).first(), "board name");
      const more = page.locator("summary", { hasText: /^Show \d+ more/ }).filter({ visible: true });
      if (await more.count()) await expectTouchSize(more.first(), "show more findings");
    });

    test("the planner's Board finder link is at least 44 px tall", async ({ page }) => {
      await page.goto("/planner");
      const link = page.getByRole("main").getByRole("link", { name: "Board finder", exact: true });
      await expectTouchSize(link, "Board finder link");
      // The paragraph wraps under the link on narrow phones, and its text used
      // to cover the padding, so measure what a finger hits, not just the box.
      const tappable = await link.evaluate((node) => {
        const box = node.getBoundingClientRect();
        const x = box.left + box.width / 2;
        let rows = 0;
        for (let y = Math.ceil(box.top); y < box.bottom; y += 1) if (document.elementFromPoint(x, y) === node) rows += 1;
        return rows;
      });
      expect(tappable, "Board finder link tappable height").toBeGreaterThanOrEqual(minimum);
    });

    test("pinout filter chips are at least 44 px tall", async ({ page }) => {
      await page.goto("/boards/raspberry-pi-pico");
      const group = page.getByRole("group", { name: "Show pins", exact: true }).first();
      await expect(group).toBeVisible();
      const chips = group.getByRole("button");
      const count = await chips.count();
      expect(count).toBeGreaterThan(0);
      for (let index = 0; index < count; index += 1) {
        await expectTouchSize(chips.nth(index), `pin filter chip ${index + 1}`);
      }
    });
  });
}

test("the Filters toggle brings the panel into view from partway down the list", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    userAgent: devices["Pixel 5"].userAgent,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("/?platform=Linux+SBC");
  // The URL filter is applied after hydration and replaces the rows.
  await expect(page.getByRole("button", { name: /^Filters\s*1$/ })).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await page.getByRole("button", { name: /^Filters/ }).tap();
  await expect(page.locator("#mobile-filters").getByRole("group", { name: "Active filters" })).toBeInViewport({ ratio: 1 });
  await context.close();
});

test("an active filter adds no row to the header", async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto("/?platform=Linux+SBC");
  const bar = page.locator("[data-sticky-header]");
  const group = page.getByRole("group", { name: "Active filters" });
  await expect(group).toBeInViewport();
  const filtered = (await bar.boundingBox())!.height;
  await group.getByRole("button", { name: "Reset" }).click();
  await expect(group).toHaveCount(0);
  expect((await bar.boundingBox())!.height).toBe(filtered);
});
