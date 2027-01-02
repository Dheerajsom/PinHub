import { devices, expect, test, type Locator, type Page } from "@playwright/test";
import { boards } from "../src/lib/boards";

const viewports = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 412, height: 915 },
  { width: 844, height: 390 },
];
const primaryModels = [
  { id: "raspberry-pi-4-model-b", name: "Raspberry Pi 4 Model B", firstPin: "3V3" },
  { id: "raspberry-pi-5", name: "Raspberry Pi 5", firstPin: "3V3" },
  { id: "raspberry-pi-zero-2-w", name: "Raspberry Pi Zero 2 W", firstPin: "3V3" },
  { id: "raspberry-pi-pico-2-w", name: "Raspberry Pi Pico 2 W", firstPin: "GP0" },
  { id: "raspberry-pi-500", name: "Raspberry Pi 500", firstPin: "3V3" },
];
const otherModels = [
  "raspberry-pi-3-model-b-plus", "raspberry-pi-3-model-a-plus",
  "raspberry-pi-2-model-b", "raspberry-pi-1-model-b-plus",
  "raspberry-pi-zero-w", "raspberry-pi-zero", "raspberry-pi-pico",
  "raspberry-pi-pico-w", "raspberry-pi-pico-2", "raspberry-pi-400",
];

// The Raspberry Pi workbench (Static and Dynamic tabs) is the catalog
// panel's pin map; the board page carries the full pin workbench instead.
async function openInCatalog(page: Page, id: string) {
  const name = boards.find((board) => board.id === id)!.name;
  await page.goto(`/?${new URLSearchParams({ q: name })}`);
  const show = page.getByRole("button", { name: `Show ${name} details`, exact: true });
  if ((page.viewportSize()?.width ?? 1280) < 1024) await show.click();
  else await expect(page.getByRole("complementary").getByRole("heading", { name, exact: true, level: 2 })).toBeVisible();
}

/** A pad on the board picture, by the physical number lettered on it. */
const picturePad = (board: Locator, position: number) =>
  board.locator(".bv-pad").filter({ has: board.page().locator("text", { hasText: new RegExp(`^${position}$`) }) });

async function fitsViewport(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

async function selectStatic(page: Page) {
  const tab = page.getByRole("tab", { name: "Static", exact: true });
  // A cold streamed page can expose tabs before their handlers hydrate.
  await expect(async () => {
    await tab.tap();
    await expect(tab).toHaveAttribute("aria-selected", "true");
  }).toPass();
}

async function expectStaticPinMap(page: Page, id: string) {
  const reference = page.getByRole("tabpanel", { name: "Static", exact: true });
  const pins = boards.find((board) => board.id === id)!.pinout!.pins!;
  const ordered = pins.left.flatMap((left, index) => [left, pins.right[index]]);
  const pads = reference.locator('span[aria-label^="Pin "]');
  await expect(pads).toHaveCount(ordered.length);
  await expect(pads).toHaveText(ordered.map((pin) => String(pin.position)));
  // Pin 1 alone is square, as on a board's silkscreen; the rest are round.
  const square = await pads.evaluateAll((elements) => elements.flatMap((element) => (getComputedStyle(element).borderRadius === "6px" ? [element.textContent] : [])));
  expect(square).toEqual(["1"]);
  await expect(reference.locator(".pi-workbench, .pi-canvas, .bv-stage-wrap, svg[role='img']")).toHaveCount(0);
  await expect(reference.getByLabel("Pin role legend")).toBeVisible();
  const signals = reference.locator(".ph-pin-label");
  await expect(signals).toHaveText(ordered.map((pin) => pin.label));
  expect(await signals.evaluateAll((elements) => elements.every((element) => element.scrollWidth <= element.clientWidth))).toBe(true);
  // Preserve physical pairs: Pico is 1/40, 2/39; GPIO is 1/2, 3/4.
  const bounds = await pads.evaluateAll((elements) => elements.map((element) => {
    const rect = element.getBoundingClientRect();
    return { x: rect.x, y: rect.y };
  }));
  for (let index = 0; index < bounds.length; index += 2) {
    expect(bounds[index].x).toBeLessThan(bounds[index + 1].x);
    expect(Math.abs(bounds[index].y - bounds[index + 1].y)).toBeLessThan(1);
    if (index > 0) expect(bounds[index].y).toBeGreaterThan(bounds[index - 2].y);
  }
  return reference;
}

for (const viewport of viewports) {
  test.describe(`Raspberry Pi at ${viewport.width}x${viewport.height}`, () => {
    test.use({ viewport, isMobile: true, hasTouch: true, userAgent: devices["Pixel 5"].userAgent,
      permissions: ["clipboard-read", "clipboard-write"] });

    for (const model of primaryModels) {
      test(`${model.name} reference and interactive workflows`, async ({ page }, testInfo) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await openInCatalog(page, model.id);
        await selectStatic(page);
        const reference = await expectStaticPinMap(page, model.id);
        await fitsViewport(page);
        await reference.scrollIntoViewIfNeeded();
        await page.screenshot({ path: testInfo.outputPath("static.png"), scale: "css", animations: "disabled" });
        await reference.getByRole("button", { name: `Copy pin 1, ${model.firstPin}`, exact: true }).tap();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(`Pin 1: ${model.firstPin}`);
        // In the row above, which both views share.
        await page.getByRole("button", { name: "Copy pin table as Markdown" }).tap();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(model.firstPin);
        await page.getByRole("tab", { name: "Dynamic", exact: true }).tap();
        const interactive = page.getByRole("region", { name: `${model.name} dynamic pinout`, exact: true });
        const picker = interactive.getByRole("combobox", { name: "Select physical pin" });
        await picker.selectOption({ index: 1 });
        await expect(interactive.getByRole("button", { name: `Copy pin 1, ${model.firstPin}`, exact: true })).toBeVisible();
        await interactive.getByRole("button", { name: "Clear selection", exact: true }).tap();
        const connector = interactive.getByRole("group", { name: "Select a physical pin from the connector" });
        await connector.getByRole("button", { name: /^Pin 1,/ }).tap();
        await expect(connector.getByRole("button", { name: /^Pin 1,/ })).toHaveAttribute("aria-pressed", "true");
        await expect(picker).not.toHaveValue("");
        // The fitted board and the enlarged header share the same selected pin.
        const physical = interactive.getByLabel(new RegExp(`^${model.name} physical board`));
        await expect(physical).toBeVisible();
        await expect(picturePad(physical, 1)).toHaveAttribute("data-selected", "true");
        const frame = interactive.locator(".board-view-frame");
        await expect(frame).toHaveAttribute("data-board-view", "fit");
        const diagram = interactive.getByRole("group", { name: "Connector diagram, zoomable" });
        if (await diagram.count()) {
          // A 40-pin header's labels only fit sideways on the board, so it
          // zooms on the level connector diagram below the board and readout.
          await expect(diagram).toHaveAttribute("data-board-view", "fit");
          await interactive.getByRole("button", { name: "Zoom to touch size", exact: true }).tap();
          await expect(diagram).toHaveAttribute("data-board-view", "zoomed");
          expect(await diagram.locator('.bv-label[transform*="rotate"]').count()).toBe(0);
          const hit = await diagram.locator('.bv-pad[aria-pressed="true"] > circle[fill="transparent"]').boundingBox();
          expect(Math.min(hit!.width, hit!.height)).toBeGreaterThanOrEqual(44);
          // A list selection pans the zoomed diagram to it; a tap there selects.
          await connector.getByRole("button", { name: /^Pin 40,/ }).tap();
          await diagram.evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
          const pad38 = diagram.getByRole("button", { name: /^Pin 38,/ });
          await pad38.tap();
          await expect(connector.getByRole("button", { name: /^Pin 38,/ })).toHaveAttribute("aria-pressed", "true");
          await expect(picturePad(physical, 38)).toHaveAttribute("data-selected", "true");
          await fitsViewport(page);
          await interactive.getByRole("button", { name: "Fit diagram", exact: true }).tap();
          await expect(diagram).toHaveAttribute("data-board-view", "fit");
        } else {
          // The Pico's own drawing reads level, so the picture zooms in place.
          await interactive.getByRole("button", { name: "Zoom to touch size", exact: true }).tap();
          await expect(frame).toHaveAttribute("data-board-view", "touch");
          expect(await physical.locator('.bv-label[transform*="rotate"]').count()).toBe(0);
          const hit = await physical.locator('.bv-pad > circle[fill="transparent"]').first().boundingBox();
          expect(Math.min(hit!.width, hit!.height)).toBeGreaterThanOrEqual(44);
          const pad40 = physical.getByRole("button", { name: /^Pin 40,/ });
          await pad40.scrollIntoViewIfNeeded();
          await pad40.tap();
          await expect(connector.getByRole("button", { name: /^Pin 40,/ })).toHaveAttribute("aria-pressed", "true");
          await fitsViewport(page);
          await interactive.getByRole("button", { name: "Fit whole board", exact: true }).tap();
          await expect(frame).toHaveAttribute("data-board-view", "fit");
        }
        expect((await frame.boundingBox())!.width).toBeLessThanOrEqual(viewport.width);
        await interactive.getByText("Highlight pin roles", { exact: true }).tap();
        await interactive.getByRole("button", { name: /^Power —/ }).tap();
        await expect(interactive.getByRole("button", { name: "Show all roles", exact: true })).toBeVisible();
        await interactive.getByRole("button", { name: "Show all roles", exact: true }).tap();
        await interactive.scrollIntoViewIfNeeded();
        await page.screenshot({ path: testInfo.outputPath("dynamic.png"), scale: "css", animations: "disabled" });
        const inspect = interactive.getByRole("button", { name: "Inspect", exact: true });
        await inspect.tap();
        const dialog = page.getByRole("dialog", { name: `${model.name} pinout inspector` });
        await expect(dialog.getByRole("button", { name: "Close inspector" })).toBeFocused();
        await fitsViewport(page);
        await page.screenshot({ path: testInfo.outputPath("inspector.png"), scale: "css", animations: "disabled" });
        await page.keyboard.press("Escape");
        await expect(dialog).toBeHidden();
        await expect(inspect).toBeFocused();
        await page.getByRole("tab", { name: "Dynamic", exact: true }).focus();
        await page.keyboard.press("ArrowLeft");
        await expect(page.getByRole("tab", { name: "Static", exact: true })).toHaveAttribute("aria-selected", "true");
        expect(errors).toEqual([]);
      });
    }
  });
}

test.describe("Raspberry Pi workbench in landscape", () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, userAgent: devices["Pixel 5"].userAgent });

  // A tap's pointerdown switches the readout to that pin before the click is
  // dispatched. When the board was centred against the readout column it slid
  // under the finger, so the click landed on another element and the pad never
  // pinned. The pad's page position must not depend on what the readout shows.
  test("pads stay put while the readout changes", async ({ page }) => {
    await openInCatalog(page, "raspberry-pi-5");
    const tab = page.getByRole("tab", { name: "Dynamic", exact: true });
    await expect(async () => {
      await tab.tap();
      await expect(tab).toHaveAttribute("aria-selected", "true");
    }).toPass();
    const interactive = page.getByRole("region", { name: "Raspberry Pi 5 dynamic pinout", exact: true });
    const pad = picturePad(interactive.getByRole("img", { name: /physical board/ }), 1);
    // Measure the fixed hit area. The selected ring changes the SVG group bounds.
    const padTop = () => pad.locator('circle[fill="transparent"]').evaluate((element) => element.getBoundingClientRect().top + window.scrollY);
    const empty = await padTop();

    await interactive.getByRole("combobox", { name: "Select physical pin" }).selectOption({ index: 1 });
    await expect(interactive.getByRole("button", { name: "Copy pin 1, 3V3", exact: true })).toBeVisible();
    expect(await padTop()).toBeCloseTo(empty, 0);

    await interactive.getByRole("button", { name: "Clear selection", exact: true }).tap();
    expect(await padTop()).toBeCloseTo(empty, 0);
    await pad.tap();
    await expect(pad).toHaveAttribute("data-selected", "true");
  });
});

for (const viewport of [...viewports, { width: 1280, height: 800 }]) {
  test(`catalog dynamic Pi map is usable without a giant clipped board at ${viewport.width}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.goto("/?q=raspberry+pi+5");
    if (viewport.width < 1024) await page.getByRole("button", { name: "Show Raspberry Pi 5 details", exact: true }).click();
    await page.getByRole("tab", { name: "Dynamic", exact: true }).click();
    const map = page.getByRole("region", { name: "Raspberry Pi 5 dynamic pinout", exact: true });
    await expect(map).toBeVisible();
    const connector = map.getByRole("group", { name: "Select a physical pin from the connector" });
    const first = connector.getByRole("button", { name: /^Pin 1,/ });
    await expect(first).toContainText("3V3");
    await expect(connector.getByRole("button")).toHaveCount(40);
    const layout = await connector.evaluate((element) => ({ height: element.clientHeight, width: element.clientWidth, contentWidth: element.scrollWidth }));
    expect(layout.height).toBeLessThanOrEqual(320);
    expect(layout.contentWidth).toBeLessThanOrEqual(layout.width);
    expect((await first.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await first.click();
    await expect(map.getByRole("button", { name: "Copy pin 1, 3V3", exact: true })).toBeVisible();
    const bounds = await map.boundingBox();
    const readout = await map.locator(".pi-readout").boundingBox();
    expect(readout!.y - bounds!.y).toBeLessThan(650);
    await first.focus();
    await page.keyboard.press("End");
    const last = connector.getByRole("button", { name: /^Pin 40,/ });
    await expect(last).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(map.getByRole("button", { name: /^Copy pin 40,/ })).toBeVisible();
    // The pin viewport stays inside the panel while the drawing pans.
    const physical = map.getByRole("img", { name: /^Raspberry Pi 5 physical board/ });
    await expect(physical).toBeVisible();
    await expect(picturePad(physical, 40)).toHaveAttribute("data-selected", "true");
    for (const view of await map.locator(".board-view-scroll").all()) {
      expect((await view.boundingBox())!.width).toBeLessThanOrEqual(bounds!.width);
    }
    expect(await map.locator(".board-view-frame").evaluate((element) => element.closest("details, [inert], [aria-hidden='true']"))).toBeNull();
    await connector.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath("labelled-connector.png"), scale: "css", animations: "disabled" });
    await fitsViewport(page);
  });
}

test.describe("remaining Raspberry Pi models", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: devices["Pixel 5"].userAgent });
  for (const id of otherModels) {
    test(`${id} has source-derived static and dynamic pins`, async ({ page }) => {
      await openInCatalog(page, id);
      await selectStatic(page);
      await expectStaticPinMap(page, id);
      await fitsViewport(page);
      await page.getByRole("tab", { name: "Dynamic", exact: true }).tap();
      await expect(page.getByRole("combobox", { name: "Select physical pin" }).locator("option")).toHaveCount(41);
      await page.getByRole("combobox", { name: "Select physical pin" }).selectOption({ index: 40 });
      await expect(page.getByRole("button", { name: /^Copy pin 40,/ })).toBeVisible();
      await fitsViewport(page);
    });
  }
});

test("compact non-Pi physical pin map keeps signal names readable", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openInCatalog(page, "esp32-devkit-v1");
  await page.getByRole("tab", { name: "Static", exact: true }).click();
  await expectStaticPinMap(page, "esp32-devkit-v1");
  await fitsViewport(page);
});

test("catalog inline Pi pinout and full inspector share the artwork", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Show Raspberry Pi 5 details", exact: true }).click();
  await page.getByRole("tab", { name: "Static", exact: true }).click();
  await expectStaticPinMap(page, "raspberry-pi-5");
  await fitsViewport(page);
  await page.getByRole("tab", { name: "Dynamic", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Select physical pin" })).toBeVisible();
  await fitsViewport(page);
  await page.getByRole("link", { name: "Open the Raspberry Pi 5 full pinout", exact: true }).click();
  await expect(page).toHaveURL(/\/boards\/raspberry-pi-5#pins$/);
  await expect(picturePad(page.getByRole("img", { name: /physical board/ }), 1)).toBeVisible();
  await expect(page.getByRole("group", { name: /connector diagram/ }).getByRole("button", { name: /^Pin 1,/ })).toBeVisible();
  await expect(page.locator(".bv-stage-wrap").getByText("BCM2712", { exact: true })).toBeVisible();
  await fitsViewport(page);
  await page.screenshot({ path: testInfo.outputPath("full-inspector.png"), scale: "css", animations: "disabled" });
});

test("desktop catalog Pi workbench takes keyboard pin selection in both themes", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openInCatalog(page, "raspberry-pi-4-model-b");
  await page.getByRole("tab", { name: "Dynamic", exact: true }).click();
  // Keyboard selection on the diagram's pads; the picture above is one image.
  const pin = page.getByRole("group", { name: /connector diagram —/ }).getByRole("button", { name: /^Pin 1,/ });
  await pin.focus();
  await page.keyboard.press("Enter");
  await expect(pin).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Clear selection" })).toBeVisible();
  // The catalog panel is ~27-32rem wide even on a large screen, so the
  // readout stacks under the board there, as the redesign specifies for
  // narrow panels.
  await page.locator(".pi-workbench").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("desktop-light.png"), scale: "css", animations: "disabled" });
  await page.getByRole("button", { name: "Use dark theme", exact: true }).click();
  await page.locator(".pi-workbench").scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("desktop-dark.png"), scale: "css", animations: "disabled" });
  await fitsViewport(page);
});
