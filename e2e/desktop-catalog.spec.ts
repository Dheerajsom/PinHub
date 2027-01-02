import { expect, test, type Page } from "@playwright/test";

const laptop = { width: 1366, height: 650 };

async function openHome(page: Page, path = "/") {
  await page.goto(path);
  await expect(page.locator(".ph-bench")).toBeVisible();
}
const boardName = (page: Page) => page.locator(".ph-bench-board .ph-board-name");
const listed = (page: Page) => page.locator("#board-results .ph-row h2").allTextContents();
const top = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!.y;

for (const width of [1366, 1920]) {
  test(`Compare gives its results the width beside the filters at ${width}px`, async ({ page }) => {
    // Regression: the homepage's filter rail styles also reached Compare, whose
    // results were squeezed to about 272 px.
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/compare");
    // Measured again if the page swaps its prerendered list for the live one
    // mid-measurement, when an element has no box at all.
    await expect(async () => {
      const results = (await page.locator("#board-results").boundingBox())!;
      const filters = (await page.locator(".ph-filter-rail").first().boundingBox())!;
      expect(results.width).toBeGreaterThan(width * 0.6);
      expect(filters.x + filters.width).toBeLessThanOrEqual(results.x);
      expect(Math.abs(filters.y - results.y)).toBeLessThan(160);
    }).toPass({ timeout: 5_000 });
  });
}

test("the homepage's filter rail still docks beside its list", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 900 });
  await openHome(page);
  await page.getByRole("button", { name: "Filters", exact: true }).click();
  const rail = (await page.locator("#mobile-filters").boundingBox())!;
  const list = (await page.locator("#board-results").boundingBox())!;
  expect(Math.round(rail.width)).toBe(248);
  expect(rail.x + rail.width).toBeLessThanOrEqual(list.x + 1);
  expect(await page.locator("#mobile-filters").evaluate((node) => getComputedStyle(node).position)).toBe("sticky");
});

test.describe("on a laptop", () => {
  test.use({ viewport: laptop });

  test("5V tolerant lists only boards that say so, each with its limits", async ({ page }) => {
    await openHome(page, "/?q=5V+tolerant");
    const rows = page.locator("#board-results .ph-row");
    await expect(rows).toHaveCount(4);
    for (const row of await rows.all()) await expect(row).toContainText(/not 5 V[- ]tolerant/i);
    await openHome(page, "/?q=not+5V+tolerant");
    expect((await listed(page)).length).toBeGreaterThan(10);
  });

  for (const [query, first] of [
    ["esp32 gpio27", "ESP32-DevKitC V4"],
    ["gpio14", "Raspberry Pi 5"],
    ["pico sda", "Raspberry Pi Pico"],
    ["rpi5 spi", "Raspberry Pi 5"],
    ["esp32 adc", "ESP32-DevKitC V4"],
  ]) {
    test(`"${query}" shows one set of boards and starts the pin map on screen`, async ({ page }) => {
      await openHome(page);
      await page.getByRole("textbox", { name: "Search boards" }).fill(query);
      const answer = page.getByRole("region", { name: "Pin lookup" });
      const total = Number((await answer.getByText(/^\d+ boards?$/).textContent())!.split(" ")[0]);
      await expect(boardName(page)).toHaveText(first);
      await expect(page.getByRole("group", { name: "Platform" }).getByRole("button").first()).toHaveText(`All ${total}`);

      // The start of the map, not just its frame, without scrolling.
      const map = page.locator(".ph-bench-board .ph-map-field").first();
      await expect(map).toBeVisible();
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      expect((await map.boundingBox())!.y).toBeLessThan(laptop.height - 80);
      expect(await page.locator(".ph-bench-board .ph-pin-label mark").count()).toBeGreaterThan(0);

      const names = await listed(page);
      expect(names.length).toBe(Math.min(total, 16));
      if (total > 1) {
        await answer.getByRole("button", { name: /^Show pins on/ }).click();
        const answered = await answer.getByRole("region", { name: "Recorded pin matches" }).getByRole("heading", { level: 3 }).allTextContents();
        expect(answered.map((name) => name.replace(/ \(\d+ pins?\)$/, ""))).toEqual(names);
      }
    });
  }

  test("filters and their counts apply to a pin search", async ({ page }) => {
    await openHome(page, "/?q=gpio14");
    const sbc = page.getByRole("group", { name: "Platform" }).getByRole("button", { name: /^Linux SBC/ });
    await expect(sbc).not.toHaveText(/ 0$/);
    await expect(page.getByRole("region", { name: "Pin lookup" }).getByText(/^\d+ boards?$/)).toBeVisible();
    const count = Number((await sbc.textContent())!.match(/\d+$/)![0]);
    await sbc.click();
    await expect(page.getByRole("region", { name: "Pin lookup" }).getByText(/^\d+ boards?$/)).toHaveText(`${count} boards`);
    expect((await listed(page)).length).toBe(Math.min(count, 16));
  });

  test("a pin search falls back to the board results, and says so", async ({ page }) => {
    await page.route("**/api/pins", (route) => route.abort());
    await openHome(page, "/?q=esp32+gpio27");
    const answer = page.getByRole("region", { name: "Pin lookup" });
    await expect(answer).toContainText("Pin records could not load. The list shows boards that match “esp32”.");
    expect((await listed(page)).length).toBe(16);
    await page.unroute("**/api/pins");
    await answer.getByRole("button", { name: "Retry pin lookup" }).click();
    await expect(answer).toContainText("17 boards");
    await openHome(page, "/?q=esp32+gpio99");
    await expect(answer).toContainText("No recorded pin matches “esp32 gpio99”. The list shows boards that match “esp32”.");
    expect((await listed(page)).length).toBe(16);
  });

  test("Back and reload bring back the selected board, search, and filters", async ({ page }) => {
    await openHome(page);
    const entries = await page.evaluate(() => history.length);
    for (const name of ["Raspberry Pi Pico", "Teensy 4.1"]) {
      await page.getByRole("button", { name: `Select ${name}`, exact: true }).click();
      await expect(boardName(page)).toHaveText(name);
    }
    await expect(page).toHaveURL(/\/\?board=teensy-41$/);
    // Choosing boards replaces the entry, so Back still leaves the page.
    expect(await page.evaluate(() => history.length)).toBe(entries);
    await page.locator(".ph-bench-board").getByRole("link", { name: "Board page" }).click();
    await expect(page).toHaveURL(/\/boards\/teensy-41$/);
    await page.goBack();
    await expect(boardName(page)).toHaveText("Teensy 4.1");
    await page.reload();
    await expect(boardName(page)).toHaveText("Teensy 4.1");

    await openHome(page, "/?q=teensy&platform=Microcontroller");
    await page.getByRole("button", { name: "Select Teensy 4.0", exact: true }).click();
    await expect(page).toHaveURL(/board=teensy-40/);
    const rows = await listed(page);
    await page.locator(".ph-bench-board").getByRole("link", { name: "Board page" }).click();
    await expect(page).toHaveURL(/\/boards\/teensy-40$/);
    await page.goBack();
    for (const again of [false, true]) {
      if (again) await page.reload();
      await expect(boardName(page)).toHaveText("Teensy 4.0");
      await expect(page.getByRole("textbox", { name: "Search boards" })).toHaveValue("teensy");
      expect(await listed(page)).toEqual(rows);
    }
  });

  test("an unknown board in the URL is ignored", async ({ page }) => {
    for (const id of ["not-a-board", "%3Cscript%3E", "Teensy-41"]) {
      await openHome(page, `/?board=${id}`);
      await expect(boardName(page)).toHaveText("Raspberry Pi 5");
      await expect(page).toHaveURL(/\/$/);
    }
  });

  for (const path of ["/", "/?q=gpio14", "/boards/teensy-41"]) {
    test(`the … menu opens over ${path} and moves nothing`, async ({ page }) => {
      await page.goto(path);
      const map = path.startsWith("/boards") ? "#pins" : ".ph-bench-board .ph-map-field";
      await expect(page.locator(map).first()).toBeVisible();
      if (path.includes("gpio14")) await expect(page.locator(".ph-pin-label mark").first()).toBeVisible();
      const button = page.getByRole("button", { name: "More board actions" });
      const before = [await top(page, map), await page.evaluate(() => document.documentElement.scrollHeight)];
      const still = async () => expect([await top(page, map), await page.evaluate(() => document.documentElement.scrollHeight)]).toEqual(before);
      const popover = page.locator(".ph-board-popover");
      const onScreen = async () => {
        const box = (await popover.boundingBox())!;
        expect(box.x).toBeGreaterThanOrEqual(0);
        expect(box.y).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width).toBeLessThanOrEqual(laptop.width);
        expect(box.y + box.height).toBeLessThanOrEqual(laptop.height);
      };
      const tools = page.getByRole("region", { name: "Board tools" });

      await button.click();
      await expect(tools).toBeVisible();
      await still();
      await onScreen();
      await page.keyboard.press("Escape");
      await expect(tools).toHaveCount(0);
      await expect(button).toBeFocused();

      await button.click();
      await page.mouse.click(4, laptop.height - 4);
      await expect(tools).toHaveCount(0);

      await button.click();
      await tools.getByRole("button", { name: "Add to collection" }).click();
      const dialog = page.getByRole("dialog", { name: /^Collections for/ });
      await expect(dialog).toBeFocused();
      await onScreen();
      await still();
      await dialog.getByPlaceholder("Robotics boards").fill("Bench");
      await dialog.getByRole("button", { name: "Create" }).click();
      await expect(dialog.getByRole("status")).toContainText("Created Bench");
      await dialog.getByRole("button", { name: "Close collections" }).click();
      await expect(dialog).toHaveCount(0);
      await expect(button).toBeFocused();
    });
  }

  test("the … menu opens upward when its button is near the bottom", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/boards/teensy-41");
    const button = page.getByRole("button", { name: "More board actions" });
    const { y } = (await button.boundingBox())!;
    await page.setViewportSize({ width: 390, height: Math.round(y + 80) });
    await button.click();
    const box = (await page.locator(".ph-board-popover").boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(y + 80);
  });

  test("Pin Maps resets the page as the logo does", async ({ page, context }) => {
    const start = "/?q=teensy&platform=Microcontroller";
    for (const link of ["PinHub", "Pin Maps"]) {
      await openHome(page, start);
      await page.getByRole("button", { name: "Select Teensy 4.0", exact: true }).click();
      await page.locator("header").getByRole("link", { name: link, exact: true }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.getByRole("textbox", { name: "Search boards" })).toHaveValue("");
      await expect(boardName(page)).toHaveText("Raspberry Pi 5");
      expect((await listed(page))[0]).toBe("Raspberry Pi 5");
    }
    await openHome(page, start);
    const [tab] = await Promise.all([
      context.waitForEvent("page"),
      page.getByRole("link", { name: "Pin Maps" }).click({ modifiers: ["ControlOrMeta"] }),
    ]);
    await expect(tab).toHaveURL(/\/$/);
    await expect(page.getByRole("textbox", { name: "Search boards" })).toHaveValue("teensy");
  });
});
