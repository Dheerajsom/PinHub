import { expect, test, type Page } from "@playwright/test";

/**
 * Safari refuses more than 100 history calls in a short window by throwing.
 * Chrome only drops them, so emulate the stricter, older 30-second window
 * underneath Next's own wrapper to catch a page that would crash there.
 */
async function emulateSafariHistoryLimit(page: Page) {
  await page.addInitScript(() => {
    const times: number[] = [];
    for (const name of ["pushState", "replaceState"] as const) {
      const original = History.prototype[name];
      History.prototype[name] = function (...args) {
        const now = Date.now();
        while (times.length && now - times[0] > 30_000) times.shift();
        if (times.length >= 100) throw new DOMException(`Attempt to use history.${name}() more than 100 times per 30 seconds`, "SecurityError");
        times.push(now);
        (window as unknown as { historyCalls: number }).historyCalls = times.length;
        return original.apply(this, args);
      };
    }
  });
}

for (const { path, label } of [
  { path: "/", label: "Search boards" },
  { path: "/compare", label: "Search boards" },
  { path: "/prices", label: "Search board prices" },
]) {
  test(`long typing on ${path} survives Safari's history limit`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await emulateSafariHistoryLimit(page);
    await page.goto(path);
    const search = page.getByLabel(label, { exact: true });
    await expect(search).toBeVisible();
    const text = "raspberry pi pico wireless ".repeat(3).trim();
    await search.pressSequentially(text, { delay: 15 });
    for (let index = 0; index < text.length - 4; index += 1) await search.press("Backspace", { delay: 5 });
    await expect(search).toHaveValue("rasp");
    await expect(page).toHaveURL(/[?&]q=rasp(&|$)/);
    expect(errors).toEqual([]);
    expect(await page.evaluate(() => (window as unknown as { historyCalls: number }).historyCalls)).toBeLessThan(60);
  });
}

for (const { path, label } of [
  { path: "/", label: "Search boards" },
  { path: "/prices", label: "Search board prices" },
  { path: "/privacy", label: "Find a board" },
]) {
  test(`text typed on ${path} before the page's code loads is kept`, async ({ page }) => {
    let release = () => {};
    const held = new Promise<void>((done) => { release = done; });
    await page.route("**/_next/static/**/*.js", async (route) => {
      await held;
      await route.continue();
    });
    await page.goto(path, { waitUntil: "commit" });
    const search = page.getByLabel(label, { exact: true });
    // A streamed page is hidden a moment before it shows; nobody types there.
    await expect(search).toBeVisible();
    await search.pressSequentially("pico");
    release();
    // The clear button is React's: it shows only once the page knows the text.
    if (path !== "/privacy") await expect(page.getByRole("button", { name: /^Clear (price )?search$/ })).toBeVisible();
    else await expect(page.getByRole("listbox", { name: "Boards" })).toBeVisible();
    await search.pressSequentially(" 2");
    await expect(search).toHaveValue("pico 2");
  });
}

test("a typed search is in the URL that Back returns to", async ({ page }) => {
  await page.goto("/");
  const search = page.getByLabel("Search boards", { exact: true });
  await search.fill("pico");
  // Leave before the pause that would normally write the URL.
  await page.locator(".ph-row").first().click();
  await page.getByRole("link", { name: /Board page/ }).first().click();
  await expect(page).toHaveURL(/\/boards\//);
  await page.goBack();
  await expect(page).toHaveURL((url) => url.pathname === "/" && url.searchParams.get("q") === "pico");
  await expect(search).toHaveValue("pico");
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`a shared filter link never paints the wrong boards at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      const state = window as unknown as { shift: number; painted: string[] };
      state.shift = 0;
      state.painted = [];
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) state.shift += (entry as unknown as { value: number }).value;
      }).observe({ type: "layout-shift", buffered: true });
      const watch = () => {
        const row = document.querySelector<HTMLElement>(".ph-row h2");
        if (row && getComputedStyle(row).visibility === "visible" && state.painted.at(-1) !== row.textContent) state.painted.push(row.textContent ?? "");
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    // Hold the scripts back so there is time to paint before React starts.
    await page.route(/\/_next\/static\/.*\.js/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      await route.continue();
    });
    await page.goto("/?vendor=Espressif");
    await expect(page.locator(".ph-row h2").first()).toHaveText(/ESP32/);
    await expect(page.locator("#catalog-workspace")).toBeVisible();
    await page.waitForTimeout(500);
    const { shift, painted } = await page.evaluate(() => {
      const state = window as unknown as { shift: number; painted: string[] };
      return { shift: state.shift, painted: state.painted };
    });
    test.info().annotations.push({ type: "layout shift", description: String(shift) });
    expect(painted).toHaveLength(1);
    expect(painted[0]).toMatch(/ESP32/);
    expect(shift).toBeLessThan(0.1);
  });
}

test("removing a compared board keeps the page, the view, and Back", async ({ page }) => {
  await page.goto("/compare?boards=raspberry-pi-pico,arduino-uno-rev3,raspberry-pi-5");
  await page.getByRole("button", { name: "Show identical" }).click();
  await page.evaluate(() => { (window as unknown as { samePage: boolean }).samePage = true; });
  await page.getByRole("button", { name: "Remove Arduino UNO Rev3 from comparison" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/boards=raspberry-pi-pico,raspberry-pi-5$/);
  await expect(page.getByRole("columnheader", { name: /Arduino UNO/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Differences only" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("columnheader", { name: /Arduino UNO/ })).toBeVisible();

  // Dropping below two boards returns to the picker with the last one kept.
  await page.goForward();
  await page.getByRole("button", { name: "Remove Raspberry Pi 5 from comparison" }).filter({ visible: true }).click();
  await expect(page.getByText("Choose one more board.")).toBeVisible();
  await expect(page).toHaveURL(/boards=raspberry-pi-pico$/);
  expect(await page.evaluate(() => (window as unknown as { samePage?: boolean }).samePage)).toBe(true);
});

for (const { width, height, depth } of [
  { width: 360, height: 800, depth: 600 },
  { width: 390, height: 844, depth: 600 },
  { width: 412, height: 915, depth: 450 },
]) {
  test(`leaving a two-board comparison opens the picker at its top at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/compare?boards=raspberry-pi-5,raspberry-pi-pico");
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), depth);
    // Dispatched, because Playwright's click would scroll the button into view first.
    await page.getByRole("button", { name: "Remove Raspberry Pi 5 from comparison" }).filter({ visible: true }).dispatchEvent("click");
    await expect(page.getByText("Choose one more board.")).toBeVisible();
    await expect(page).toHaveURL(/boards=raspberry-pi-pico$/);
    await expect(page.getByRole("heading", { name: "Compare boards" })).toBeInViewport();
  });
}

test("a comparison link says which boards it could not find", async ({ page }) => {
  await page.goto("/compare?boards=raspberry-pi-5,nope-board");
  await expect(page.getByText(/1 board in this link isn’t in PinHub.*nope-board/)).toBeVisible();
  await page.goto("/compare?boards=raspberry-pi-5,raspberry-pi-pico,nope-board");
  await expect(page.getByText(/nope-board/)).toBeVisible();
  await page.getByRole("button", { name: /^Remove Raspberry Pi 5/ }).filter({ visible: true }).click();
  await expect(page.getByText(/nope-board/)).toHaveCount(0);
});

test("a pin search typed before the page's code loads is kept", async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route(/\/_next\/static\/.*\.js/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/boards/raspberry-pi-pico", { waitUntil: "commit" });
  const search = page.getByRole("textbox", { name: "Search pins", exact: true });
  await search.fill("GP28");
  release();
  await expect(page.getByText("Showing 1 of 40 pins", { exact: true })).toBeVisible();
  await expect(search).toHaveValue("GP28");
  await expect(search).toBeFocused();
  await page.keyboard.type("x");
  await expect(search).toHaveValue("GP28x");
});
