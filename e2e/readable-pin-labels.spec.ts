import { expect, test } from "@playwright/test";

// The Dynamic pin map used to draw the Nucleo-64's shield headers, the
// micro:bit's edge fingers and every 40-pin header with each label turned 90°.
// Whatever a reader can zoom into must read left to right.
test.use({ viewport: { width: 1280, height: 900 } });

const rotatedLabels = (scope: import("@playwright/test").Locator) =>
  scope.locator('.bv-label[transform*="rotate"], .bv-label [transform*="rotate"]').count();

const boards = [
  { name: "STM32 Nucleo-F401RE", q: "F401RE" },
  { name: "Arduino Mega 2560 Rev3", q: "Mega 2560" },
  { name: "BBC micro:bit V2", q: "micro:bit" },
  { name: "Raspberry Pi 5", q: "raspberry pi 5" },
  { name: "Orange Pi 5", q: "Orange Pi 5" },
];
for (const { name, q } of boards) {
  test(`${name}'s Dynamic pin map labels read left to right when zoomed`, async ({ page }) => {
    await page.goto(`/?${new URLSearchParams({ q })}`);
    // Wide screens open the first result beside the list; phones need a tap.
    const show = page.getByRole("button", { name: `Show ${name} details`, exact: true });
    const dynamic = page.getByRole("tab", { name: "Dynamic", exact: true });
    await expect(show.or(dynamic).first()).toBeVisible();
    if (await show.isVisible()) await show.click();
    await expect(page.getByRole("heading", { name, exact: true }).first()).toBeVisible();
    await page.getByRole("tab", { name: "Dynamic", exact: true }).click();
    const map = page.getByRole("tabpanel", { name: "Dynamic" });
    const canvas = map.getByRole("group", { name: "Connector diagram, zoomable" });
    await expect(canvas).toBeVisible();
    await canvas.getByRole("button", { name: /^Pin 1,/ }).first().waitFor();
    expect(await canvas.locator(".bv-label").count()).toBeGreaterThan(10);
    await map.getByRole("button", { name: "Zoom to touch size" }).click();
    await expect(canvas).toHaveAttribute("data-board-view", "zoomed");
    expect(await rotatedLabels(map)).toBe(0);
    // Every label of four or more characters is wider than it is tall on
    // screen: it runs across the page, not up it.
    const upright = await canvas.locator(".bv-label").evaluateAll((labels) => labels
      .filter((label) => (label.textContent ?? "").length >= 4)
      .filter((label) => { const box = label.getBoundingClientRect(); return box.height > box.width; })
      .map((label) => label.textContent));
    expect(upright).toEqual([]);
  });
}

// GPIO11 used to wrap after its first 1, so the Nano ESP32's A4 read as GPIO1,
// which is A0. A name longer than nine characters may break after "_" or "-".
for (const { id, name, width, filters } of [
  { id: "nano esp32", name: "Arduino Nano ESP32", width: 1430, filters: false },
  { id: "raspberry pi 5", name: "Raspberry Pi 5", width: 1440, filters: true },
  { id: "teensy 4.1", name: "Teensy 4.1", width: 1440, filters: true },
  { id: "DOIT ESP32", name: "DOIT ESP32 DevKit V1 (30-pin)", width: 390, filters: false },
  { id: "radxa zero 3w", name: "Radxa ZERO 3W", width: 360, filters: false },
]) {
  test(`no pin name is cut in two: ${name} at ${width} px${filters ? " with Filters open" : ""}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`/?${new URLSearchParams({ q: id })}`);
    const show = page.getByRole("button", { name: `Show ${name} details`, exact: true });
    const select = page.getByRole("button", { name: `Select ${name}`, exact: true });
    await show.or(select).click();
    if (filters) await page.locator("button:visible", { hasText: "Filters" }).first().click();
    await expect(page.getByRole("heading", { level: 2, name, exact: true }).last()).toBeVisible();
    await expect(page.locator(".ph-pin-aliases:visible").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const names = () => page.locator(".ph-pin-label:visible, .ph-pin-aliases:visible").evaluateAll((parts) => {
      const cut: string[] = [];
      let count = 0;
      for (const part of parts) {
        // Every character with the line it is on, whichever element holds it.
        const characters: { text: string; top: number }[] = [];
        const walker = document.createTreeWalker(part, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          [...node.textContent!].forEach((text, at) => {
            const range = document.createRange();
            range.setStart(node, at);
            range.setEnd(node, at + 1);
            characters.push({ text, top: Math.round(range.getBoundingClientRect().top) });
          });
        }
        const line = characters.map(({ text }) => text).join("");
        for (const match of line.matchAll(/[^\s,/]+/g)) {
          count += 1;
          const inName = characters.slice(match.index, match.index + match[0].length);
          const breaks = inName.filter((character, at) => at > 0 && character.top !== inName[at - 1].top
            && !(match[0].length > 9 && /[_-]/.test(inName[at - 1].text)));
          if (breaks.length) cut.push(match[0]);
        }
      }
      return { count, cut };
    });
    const result = await names();
    expect(result.count).toBeGreaterThan(25);
    expect(result.cut).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
