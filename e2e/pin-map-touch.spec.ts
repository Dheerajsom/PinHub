import { devices, expect, test, type Locator, type Page } from "@playwright/test";

// At the whole-board view most pads are 6-20 px on a phone (mobile audit
// 2026-11-26). Pads cannot grow without overlapping, so a tap takes the nearest
// pad and opens the drawing on it at touch size, where a wrong pick shows and
// its neighbours are 44 px. Boards drawn as a picture plus a diagram also
// offered every pad twice to keyboards and screen readers.

const hitArea = (pad: Locator) => pad.locator('circle[fill="transparent"]');

async function centred(view: Locator) {
  await view.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
}

/** Tap beside a pad, on the side facing away from the rest of the connector. */
async function tapBeside(page: Page, pad: Locator, dx: number) {
  const box = (await hitArea(pad).boundingBox())!;
  expect(Math.min(box.width, box.height), "pad is small at fit").toBeLessThan(44);
  const edge = box.x + (dx < 0 ? 0 : box.width);
  await page.touchscreen.tap(edge + dx, box.y + box.height / 2);
}

async function expectTouchSizedAndVisible(page: Page, pad: Locator) {
  await expect.poll(async () => {
    const box = (await hitArea(pad).boundingBox())!;
    const view = page.viewportSize()!;
    return Math.min(box.width, box.height) >= 44 && box.x >= 0 && box.y >= 0 &&
      box.x + box.width <= view.width && box.y + box.height <= view.height;
  }).toBe(true);
}

for (const viewport of [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
  { width: 844, height: 390 },
]) {
  test.describe(`small pads at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true, userAgent: devices["Pixel 5"].userAgent });

    test("a near miss selects the nearest pad and opens the drawing on it", async ({ page }) => {
      await page.goto("/boards/esp32-devkitc");
      await page.waitForLoadState("networkidle");
      const frame = page.locator(".board-view-frame");
      await centred(frame);
      // The last pad, so landing on the default first pad would fail.
      const pad = frame.locator(".bv-pad").last();
      await tapBeside(page, pad, 5);
      await expect(pad).toHaveAttribute("aria-pressed", "true");
      await expect(frame).toHaveAttribute("data-board-view", "touch");
      await expectTouchSizedAndVisible(page, pad);
      await expect(page).toHaveURL(/[?&]pin=/);

      // At touch size a tap only selects; it never changes the view again.
      await pad.tap();
      await expect(pad).toHaveAttribute("aria-pressed", "false");
      await expect(frame).toHaveAttribute("data-board-view", "touch");
      await page.getByRole("button", { name: "Fit whole board" }).tap();
      await expect(frame).toHaveAttribute("data-board-view", "fit");
    });

    test("a tap on a small connector diagram zooms to that pin", async ({ page }) => {
      await page.goto("/boards/stm32-nucleo-h753zi");
      await page.waitForLoadState("networkidle");
      const canvas = page.getByRole("group", { name: "Connector diagram, zoomable" });
      await centred(canvas);
      const pad = canvas.locator(".bv-pad").first();
      await tapBeside(page, pad, -1);
      await expect(pad).toHaveAttribute("aria-pressed", "true");
      await expect(canvas).toHaveAttribute("data-board-view", "zoomed");
      await expectTouchSizedAndVisible(page, pad);
    });

    test("a tap far from every pad selects nothing", async ({ page }) => {
      await page.goto("/boards/esp32-devkitc");
      await page.waitForLoadState("networkidle");
      const frame = page.locator(".board-view-frame");
      await centred(frame);
      const box = (await frame.boundingBox())!;
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
      await expect(frame).toHaveAttribute("data-board-view", "fit");
      await expect(frame.locator('.bv-pad[aria-pressed="true"]')).toHaveCount(0);
    });
  });
}

test("a mouse click selects a pad without changing the view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/boards/esp32-devkitc");
  await page.waitForLoadState("networkidle");
  const frame = page.locator(".board-view-frame");
  const pad = frame.locator(".bv-pad").last();
  await pad.click();
  await expect(pad).toHaveAttribute("aria-pressed", "true");
  await expect(frame).toHaveAttribute("data-board-view", "fit");
});

test("a picture with a diagram below it offers each pad once to the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/boards/raspberry-pi-5");
  await page.waitForLoadState("networkidle");
  await expect(page.locator('svg .bv-pad[role="button"]')).toHaveCount(40);
  await expect(page.locator('svg .bv-pad[tabindex="0"]')).toHaveCount(1);
  await expect(page.getByRole("img", { name: /^Raspberry Pi 5 physical board/ })).toBeVisible();

  // Tab goes from the last control above the maps to the diagram's controls.
  const diagram = page.getByRole("group", { name: "Connector diagram, zoomable" });
  await diagram.focus();
  await page.keyboard.press("Tab");
  await expect(diagram.locator(".bv-pad").first()).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(diagram.locator('.bv-pad[aria-pressed="true"]')).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(diagram.locator('.bv-pad[aria-pressed="true"]')).toHaveCount(0);

  // The picture still takes the mouse, and Escape still clears what it picked.
  const picture = page.locator(".board-view-frame");
  await picture.locator(".bv-pad").nth(7).click();
  await expect(picture.locator(".bv-pad[data-selected]")).toHaveCount(1);
  await expect(diagram.locator('.bv-pad[aria-pressed="true"]')).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(picture.locator(".bv-pad[data-selected]")).toHaveCount(0);
});

test("a slow press on the picture selects its pad after the keyboard was on the diagram", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/boards/raspberry-pi-5");
  await page.waitForLoadState("networkidle");
  await page.getByRole("group", { name: "Connector diagram, zoomable" }).locator(".bv-pad").first().focus();
  const picture = page.locator(".board-view-frame");
  const pad = picture.locator(".bv-pad").nth(7);
  await pad.hover();
  await expect(pad.locator(".bv-pad-ring")).toHaveCount(1);
  // Pressing takes focus off the diagram, which redraws the ring under the pointer.
  await page.mouse.down();
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(pad).toHaveAttribute("data-selected", "true");
});
