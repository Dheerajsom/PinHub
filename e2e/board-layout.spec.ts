import { expect, test, type Page } from "@playwright/test";

// Where the pin map and the rest of a board's record land
// (docs/DESIGN.md, sections 27 and 28).
const box = async (page: Page, selector: string) => {
  const part = page.locator(selector).first();
  await expect(part).toBeVisible();
  return (await part.boundingBox())!;
};

async function open(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Search boards" }).fill(name);
  await page.getByRole("button", { name: `Select ${name}`, exact: true }).click();
  await expect(page.locator(".ph-bench-board .ph-board-name")).toHaveText(name);
}

for (const width of [1280, 1440, 1920]) {
  test(`the space beside a long pin map is used at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page, "Raspberry Pi 5");
    const map = await box(page, ".ph-bench-board .ph-board-map");
    const specs = await box(page, ".ph-bench-board .ph-spec-table");
    const notes = page.locator(".ph-bench-board .ph-board-notes > *");
    for (const note of await notes.all()) {
      const place = (await note.boundingBox())!;
      expect(place.x).toBeGreaterThan(map.x + map.width);
      expect(Math.abs(place.x - specs.x)).toBeLessThan(1);
    }
    const last = (await notes.last().boundingBox())!;
    expect(Math.abs(last.y + last.height - (map.y + map.height))).toBeLessThan(240);
  });
}

test("under a short pin map the rest spreads into columns", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "Seeed Studio XIAO RP2350");
  const map = await box(page, ".ph-bench-board .ph-board-map");
  const notes = await page.locator(".ph-bench-board .ph-board-notes > *").evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect().toJSON()));
  // Fractions of a pixel round differently in the two measurements.
  for (const note of notes) expect(note.top).toBeGreaterThan(map.y + map.height - 1);
  expect(new Set(notes.map((note) => Math.round(note.left))).size).toBeGreaterThan(1);
});

for (const [name, slack] of [["STM32 Nucleo-H753ZI", 420], ["NXP FRDM-MCXA346", 420], ["Arduino GIGA R1 WiFi", 40]] as const) {
  test(`the connectors of ${name} widen below the facts beside them`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, name);
    const facts = await box(page, ".ph-bench-board .ph-board-facts");
    const panels = await page.locator(".ph-bench-board .ph-pin-group").evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect().toJSON()));
    const bottom = facts.y + facts.height;
    for (const panel of panels) {
      if (panel.top < bottom) expect(panel.right).toBeLessThan(facts.x);
      else expect(Math.abs(panel.right - (facts.x + facts.width))).toBeLessThan(3);
    }
    const last = panels.at(-1)!;
    expect(last.right).toBeGreaterThan(facts.x);
    const firstWide = panels.find((panel) => panel.right > facts.x)!;
    expect(firstWide.top - bottom).toBeLessThan(slack);
    for (const note of await page.locator(".ph-bench-board .ph-board-notes > *").all()) {
      expect((await note.boundingBox())!.y).toBeGreaterThan(last.bottom);
    }
  });
}

test("a long connector keeps the rest of the record beside it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "Arduino Mega 2560 Rev3");
  const map = await box(page, ".ph-bench-board .ph-board-map");
  const notes = await page.locator(".ph-bench-board .ph-board-notes > *").evaluateAll((parts) => parts.map((part) => part.getBoundingClientRect().toJSON()));
  for (const note of notes) expect(note.left).toBeGreaterThan(map.x + map.width);
  // One long header would otherwise stand beside about 600 px of nothing.
  expect(map.y + map.height - Math.max(...notes.map((note) => note.bottom))).toBeLessThan(480);
});

test("the map's notes fill the strip beside a long map", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "ESP32-S2-Saola-1");
  const notes = await box(page, ".ph-bench-board .ph-map-notes[data-aside]");
  const pins = await box(page, ".ph-bench-board .ph-map-header");
  const facts = await box(page, ".ph-bench-board .ph-board-facts");
  expect(notes.x).toBeGreaterThan(pins.x + pins.width);
  expect(Math.abs(notes.x - facts.x)).toBeLessThan(2);
  for (const part of await page.locator(".ph-bench-board .ph-board-notes > *").all()) {
    const place = (await part.boundingBox())!;
    expect(notes.y).toBeGreaterThanOrEqual(place.y + place.height);
  }
  const panel = await box(page, ".ph-bench-board .ph-inspector");
  expect(panel.y + panel.height).toBeGreaterThanOrEqual(notes.y + notes.height);
  // Back under the map once there is a single column.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".ph-map-notes[data-aside]")).toHaveCount(0);
});

test("a note several pins share is written once, above the pins", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Search boards" }).fill("ESP32-DevKitC V4");
  await page.getByRole("button", { name: "Show ESP32-DevKitC V4 details" }).click();
  const key = page.getByRole("region", { name: "Notes on several pins" });
  await expect(key.getByText(/ADC2 pins cannot be used when Wi-Fi is used/)).toHaveCount(1);
  await expect(page.getByText("ADC conflicts with Wi-Fi, note B").first()).toBeVisible();
  expect((await key.boundingBox())!.y).toBeLessThan((await page.locator(".ph-pin-group").first().boundingBox())!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

for (const name of ["ESP32-DevKitC V4", "SparkFun ESP32 Thing"]) {
  test(`the shared notes of ${name} stand under the cautions, beside the pins`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, name);
    const key = page.getByRole("region", { name: "Notes on several pins" });
    await expect(key).toHaveCount(1);
    const notes = (await key.boundingBox())!;
    const cautions = await box(page, ".ph-bench-board .ph-cautions");
    const pins = await box(page, ".ph-bench-board .ph-map-field");
    expect(notes.y).toBeGreaterThanOrEqual(cautions.y + cautions.height);
    expect(notes.x).toBeGreaterThan(pins.x + pins.width);
    expect(pins.y).toBeLessThan(notes.y);
    // Only the Static map's pins point to the letters.
    await page.getByRole("tab", { name: "Dynamic" }).click();
    await expect(key).toHaveCount(0);
  });
}

test("a pin's lettered note opens under the pin", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "ESP32-DevKitC V4");
  const cautions = page.getByRole("list", { name: "Cautions for VP" });
  await cautions.getByRole("button", { name: "Input only, note A" }).click();
  await expect(cautions).toContainText(/GPIO34-39 can only be set as input/);
  await expect(cautions.getByRole("button")).toHaveAttribute("aria-expanded", "true");
});

test("one row names the connector and holds the map's controls", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "ESP32-C3-DevKitM-1");
  const head = await box(page, ".ph-bench-board .ph-map-head");
  expect(head.height).toBeLessThan(50);
  await expect(page.locator(".ph-bench-board").getByText("Pin map", { exact: true })).toHaveCount(0);
  // From the line under the board's name to the first pins: one row and the legend.
  const name = await box(page, ".ph-bench-board .ph-identity");
  const pins = await box(page, ".ph-bench-board .ph-map-field");
  expect(pins.y - (name.y + name.height)).toBeLessThan(100);
});

test("sources with a row to themselves spread across it", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "Raspberry Pi Pico 2");
  const sources = await box(page, ".ph-bench-board .ph-sources[data-below]");
  const panel = await box(page, ".ph-bench-board .ph-inspector");
  expect(sources.width).toBeGreaterThan(panel.width - 30);
  const tops = await page.locator(".ph-bench-board .ph-source-row").evaluateAll((rows) => rows.slice(0, 2).map((row) => Math.round(row.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1);
});

test("choosing a connector shows its pins alone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("textbox", { name: "Search boards" }).fill("STM32 Nucleo-H753ZI");
  await page.getByRole("button", { name: "Show STM32 Nucleo-H753ZI details" }).click();
  const picker = page.getByRole("group", { name: "Connector" });
  await picker.getByRole("button", { name: /^CN10/ }).click();
  await expect(page.locator(".ph-pin-group")).toHaveCount(1);
  await expect(page.locator(".ph-pin-group h4")).toContainText("CN10");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  expect((await picker.boundingBox())!.height).toBeLessThan(60);
});

test("the drawing stays beside a long pin table", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/boards/stm32-nucleo-h753zi");
  await expect(page.locator(".ph-pin-stage[style*='--above']")).toBeVisible();
  const row = page.locator(".ph-pin-table tbody tr").nth(75);
  await row.scrollIntoViewIfNeeded();
  const diagram = page.locator(".ph-pin-stage .diagram-canvas");
  await expect(diagram).toBeInViewport({ ratio: 0.95 });
  // Probing changes the readout's height, and must not move the drawing.
  const before = (await diagram.boundingBox())!.y;
  await row.getByRole("button").first().hover();
  await expect(page.locator(".ph-pin-stage")).toContainText(/Pin · CN/i);
  expect((await diagram.boundingBox())!.y).toBe(before);
});

test("many cautions leave the board page's pin map on the first screen", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/boards/esp32-devkitc");
  const cautions = await box(page, ".ph-board-page > .ph-cautions");
  const map = await box(page, "#pins");
  expect(map.y).toBeLessThan(540);
  expect(cautions.y + cautions.height).toBeLessThanOrEqual(map.y);
  await expect(page.locator(".ph-board-page > .ph-cautions li")).toHaveCount(6);
});

test("platform tabs count what the search would list", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?q=pico");
  const tab = page.getByRole("group", { name: "Platform" }).getByRole("button", { name: /^Linux SBC/ });
  const count = Number((await tab.textContent())!.match(/\d+$/)![0]);
  expect(count).toBeLessThan(20);
  await tab.click();
  await expect(page.locator("#board-results article")).toHaveCount(count);
});

test("source names are shown in full in the side column", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "Raspberry Pi 5");
  const cut = await page.locator(".ph-bench-board .ph-source-name > :last-child").evaluateAll((names) =>
    names.filter((name) => name.scrollWidth > name.clientWidth + 1).map((name) => name.textContent));
  expect(cut).toEqual([]);
});

test("a narrow window shows cautions, then pins, on the first screen", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await open(page, "Raspberry Pi 5");
  const cautions = await box(page, ".ph-bench-board .ph-cautions");
  const map = await box(page, ".ph-bench-board .ph-board-map");
  expect(cautions.y + cautions.height).toBeLessThanOrEqual(map.y);
  await expect(page.locator(".ph-bench-board .ph-pin-pad").first()).toBeInViewport({ ratio: 1 });
  expect((await box(page, ".ph-bench-board .ph-portrait")).y).toBeGreaterThan(map.y + map.height);
});

for (const [width, limit] of [[1440, 520], [1024, 540]]) {
  test(`the board page reaches its pin map by ${limit}px at ${width}px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/boards/raspberry-pi-5");
    const map = await box(page, "#pins");
    const cautions = await box(page, ".ph-board-page > .ph-cautions");
    expect(map.y).toBeLessThan(limit);
    expect(cautions.y + cautions.height).toBeLessThanOrEqual(map.y);
    expect((await box(page, ".ph-price-card")).y).toBeGreaterThan(map.y + map.height);
  });
}

test("on a phone the board page shows cautions, the map, then the drawing and price", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/boards/raspberry-pi-5");
  const tops = await Promise.all([".ph-board-page > .ph-cautions", "#pins", ".ph-board-page > .ph-portrait", ".ph-price-card"].map((part) => box(page, part)));
  expect(tops.map((part) => part.y)).toEqual(tops.map((part) => part.y).toSorted((a, b) => a - b));
});

test("opening the More menu leaves the board's name where it was", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "Raspberry Pi 5");
  const lines = async () => [(await box(page, ".ph-bench-board .ph-board-name")).y, (await box(page, ".ph-board-line")).y];
  const before = await lines();
  await page.locator(".ph-bench-board").getByRole("button", { name: "More board actions" }).click();
  const tools = page.getByRole("region", { name: "Board tools" });
  await expect(tools).toBeVisible();
  expect(await lines()).toEqual(before);
  const icons = await tools.locator(".board-tool > svg").evaluateAll((marks) => marks.map((mark) => Math.round(mark.getBoundingClientRect().left)));
  expect(new Set(icons).size).toBe(1);
});
