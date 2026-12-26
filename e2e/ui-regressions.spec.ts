import { expect, test } from "@playwright/test";

test("pin notes use the remaining table width when Net is hidden", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto("/boards/arduino-uno-rev3");
  const table = page.locator(".ph-pin-table").first();
  await expect(table.locator("thead th").filter({ hasText: /^Net$/ })).toBeHidden();
  const notes = table.getByRole("columnheader", { name: "Also / notes" });
  await expect(notes).toBeVisible();
  expect(await notes.evaluate((cell) =>
    cell.closest("table")!.getBoundingClientRect().right - cell.getBoundingClientRect().right,
  )).toBeLessThanOrEqual(1);
});

test.describe("catalog workspace", () => {
  test("the row highlight follows board selection without a side stripe", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const first = page.locator("#board-result-raspberry-pi-5");
    const second = page.locator("#board-result-raspberry-pi-4-model-b");
    await first.getByRole("button", { name: "Select Raspberry Pi 5" }).click();
    await page.mouse.move(0, 0);
    await expect(first).toHaveClass(/ph-row-selected/);
    const selected = await first.evaluate(async (row) => {
      await Promise.all(row.getAnimations().map((animation) => animation.finished));
      return getComputedStyle(row).backgroundColor;
    });
    await second.getByRole("button", { name: "Select Raspberry Pi 4 Model B" }).click();
    await page.mouse.move(0, 0);
    await expect(second).toHaveClass(/ph-row-selected/);
    await expect(first).not.toHaveClass(/ph-row-selected/);
    await expect(second).toHaveCSS("box-shadow", "none");
    await expect(second).toHaveCSS("background-color", selected);
    await expect(first).not.toHaveCSS("background-color", selected);
  });

  test("Back leaves a single favorite visible below the sticky toolbar", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      localStorage.setItem("pinhub.favorites", JSON.stringify(["raspberry-pi-pico"]));
    });
    await page.goto("/?favorites=yes");
    const row = page.getByRole("button", { name: "Show Raspberry Pi Pico details" });
    await row.click();
    await page.getByRole("link", { name: "Board page" }).click();
    await expect(page).toHaveURL(/\/boards\/raspberry-pi-pico/);
    await page.goBack();
    await expect(row).toBeVisible();
    await expect.poll(() => row.evaluate((button) =>
      button.getBoundingClientRect().top >= document.querySelector("[data-sticky-header]")!.getBoundingClientRect().bottom,
    )).toBe(true);
  });

  test("the sort label fits beside both counts on a compact phone", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.addInitScript(() => {
      localStorage.setItem("pinhub.favorites", JSON.stringify(["raspberry-pi-5"]));
    });
    await page.goto("/?pinout=yes&sort=interfaceCount");
    await expect(page.getByRole("button", { name: /^Favorites\s*1$/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Filters\s*1$/ })).toBeVisible();
    const label = page.getByRole("combobox", { name: "Sort boards" }).locator("span");
    await expect(label).toHaveText("Most interfaces");
    await page.evaluate(() => document.fonts.ready);
    expect(await label.evaluate((element) =>
      element.scrollWidth <= element.clientWidth && element.scrollHeight <= element.clientHeight,
    )).toBe(true);
  });

  test("the four shortcut names fit and the preview follows selection", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    const shortcuts = page.getByRole("region", { name: "Common boards" });
    await expect(shortcuts.getByRole("button", { name: /^Inspect / })).toHaveCount(4);
    await page.evaluate(() => document.fonts.ready);
    const names = shortcuts.locator(".ph-shortcut-name");
    await expect(names).toHaveCount(4);
    expect(await names.evaluateAll((labels) =>
      labels.filter((label) => label.scrollWidth > label.clientWidth).map((label) => label.textContent),
    )).toEqual([]);
    await shortcuts.getByRole("button", { name: "Inspect Arduino UNO Rev3" }).click();
    const preview = page.locator(".ph-identity .ph-portrait svg [data-product-artwork]");
    await expect(preview).toHaveAttribute("data-product-artwork", "arduino-uno-rev3");
    await expect(preview).toBeVisible();
  });

  test.describe("phone shortcuts", () => {
    test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

    test("reveals the portrait beyond the first page of results", async ({ page }) => {
      await page.goto("/");
      const row = page.locator("#board-result-arduino-uno-rev3");
      await expect(row).toHaveCount(0);
      await page.getByRole("button", { name: "Inspect Arduino UNO Rev3" }).tap();
      const detail = page.getByRole("region", { name: "Arduino UNO Rev3 details" });
      await expect(detail).toBeFocused();
      const portrait = detail.locator(".ph-portrait");
      await expect(portrait.locator('[data-product-artwork="arduino-uno-rev3"]')).toBeVisible();
      await expect(portrait).toBeInViewport({ ratio: 1 });
      const header = page.locator("[data-sticky-header]");
      await expect.poll(async () => (await detail.boundingBox())!.y - (await header.boundingBox())!.height)
        .toBeGreaterThanOrEqual(0);
      await detail.getByRole("button", { name: "Back to results" }).tap();
      await expect(detail).toHaveCount(0);
      await expect(row.getByRole("button", { name: "Show Arduino UNO Rev3 details" })).toBeFocused();
    });

    // Raspberry Pi 5 opens near the top, UNO thousands of pixels down the list.
    for (const name of ["Raspberry Pi 5", "Arduino UNO Rev3"]) {
      test(`returns to the open ${name} panel when its shortcut is tapped again`, async ({ page }) => {
        await page.goto("/");
        const shortcut = page.getByRole("button", { name: `Inspect ${name}`, exact: true });
        const detail = page.getByRole("region", { name: `${name} details` });
        const portrait = detail.locator(".ph-portrait");
        await shortcut.tap();
        await expect(detail).toBeFocused();
        await expect(portrait).toBeInViewport({ ratio: 1 });
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
        await expect(portrait).not.toBeInViewport({ ratio: 1 });
        await shortcut.tap();
        await expect(detail).toBeFocused();
        await expect(portrait).toBeInViewport({ ratio: 1 });
      });
    }
  });

  test("fits the long Teensy drawing in the first screen of its board page", async ({ page }) => {
    await page.goto("/boards/teensy-41");
    const cell = page.locator(".ph-board-heading > .ph-portrait");
    const board = cell.locator('[data-product-artwork="teensy-41"]');
    for (const width of [1024, 1440, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await expect(board).toBeInViewport({ ratio: 1 });
      // Measure painted geometry. The SVG viewport itself always spans the cell.
      const box = (await board.boundingBox())!;
      const frame = (await cell.boundingBox())!;
      expect(box.width / frame.width).toBeGreaterThanOrEqual(0.7);
      expect(box.height / frame.height).toBeGreaterThan(0.5);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }
  });

  test("keeps the catalog in its compact layout at 1024px", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await page.goto("/");

    await expect(page.locator("#catalog-workspace")).toBeVisible();
    await expect(page.getByRole("button", { name: /filters/i })).toBeVisible();
    const columns = await page.locator("#catalog-workspace").evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.split(" "),
    );
    expect(columns).toHaveLength(1);
  });

  test("uses the full three-column workspace at 1280px", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");

    await expect(page.locator("#catalog-workspace")).toBeVisible();
    await expect(page.getByRole("button", { name: /filters/i })).toBeHidden();
    const columns = await page.locator("#catalog-workspace").evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.split(" "),
    );
    expect(columns).toHaveLength(3);
  });
});

test("dark-theme muted labels use the accessible contrast token", async ({ page }) => {
  await page.goto("/");
  await page.locator("html").evaluate((element) => {
    element.setAttribute("data-theme", "dark");
  });

  // toHaveCSS retries: elements with a color `transition` report interpolated
  // values for a moment after the theme flips.
  // The selected board's spec-table labels use the muted token.
  await expect(page.getByText("Processor", { exact: true }).first()).toHaveCSS(
    "color",
    "rgb(156, 163, 175)",
  );
});

test("light-theme privacy disclaimer is readable on its cream card", async ({ page }) => {
  // `text-orange-50/80` escaped the light theme, so the no-warranty and
  // no-liability text rendered near-white on #fff7ed.
  await page.goto("/privacy");
  await page.locator("html").evaluate((element) => {
    element.setAttribute("data-theme", "light");
  });
  await expect(page.getByText(/accept no\s+liability/)).toHaveCSS("color", "rgb(154, 52, 18)");
});

test("light-theme price navigation uses readable green ink", async ({ page }) => {
  await page.goto("/");
  await page.locator("html").evaluate((element) => {
    element.setAttribute("data-theme", "light");
  });
  const prices = page.getByRole("navigation", { name: "PinHub sections" })
    .getByRole("link", { name: "Prices", exact: true });
  // The default colorway keeps its navy header in the light theme; the others
  // have a light one.
  await expect(prices).toHaveCSS("color", "rgb(139, 234, 186)");
  await page.locator("html").evaluate((element) => {
    element.setAttribute("data-colorway", "blueprint");
  });
  await expect(prices).toHaveCSS("color", "rgb(22, 101, 52)");
});

test("pinout SVG definitions have unique IDs", async ({ page }) => {
  await page.goto("/boards/raspberry-pi-pico");

  const ids = await page.locator("svg [id]").evaluateAll((elements) =>
    elements.map((element) => element.id),
  );
  expect(new Set(ids).size).toBe(ids.length);
});

test("board classification does not repeat itself", async ({ page }) => {
  await page.goto("/boards/raspberry-pi-pico");

  await expect(
    page.getByText("Microcontroller · Microcontroller", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Microcontroller", { exact: true }).first(),
  ).toBeVisible();
});

test("a deleted collection can be restored from the shelf", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "More board actions" }).click();
  await page.getByRole("button", { name: "Add to collection" }).click();
  await page.getByPlaceholder("Robotics boards").fill("Robotics");
  await page.getByRole("button", { name: "Create" }).click();

  await page.getByRole("button", { name: "Delete Robotics" }).click();
  await expect(page.getByText("Deleted Robotics", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();

  await expect(page.getByRole("heading", { name: "Robotics" })).toBeVisible();
});
