import { expect, test, type Page } from "@playwright/test";

const pages = ["/", "/compare", "/find", "/planner", "/check", "/link", "/prices", "/updates", "/collections", "/privacy", "/boards/raspberry-pi-pico", "/compare?boards=raspberry-pi-5,raspberry-pi-pico"];
const search = (page: Page) => page.locator(".ph-bar-search input");

for (const viewport of [
  { width: 1600, height: 900 },
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 360, height: 800 },
  { width: 844, height: 390 },
]) {
  test(`the brand, nav, and search never move between pages at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    const oneRow = viewport.width >= 1024 || viewport.height <= 500;
    let first: Record<string, number[]> | undefined;
    for (const path of pages) {
      await page.goto(path);
      // A streamed page is in the document, hidden, a moment before it shows.
      await expect(page.locator(".ph-header")).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      const at = await page.evaluate(() => {
        const box = (selector: string) => {
          const { x, y, width, height } = document.querySelector(selector)!.getBoundingClientRect();
          return [x, y, width, height].map((value) => Math.round(value * 10) / 10);
        };
        return {
          bar: box(".ph-header"),
          brand: box(".ph-home"),
          maps: box(".ph-navigation > :nth-child(1)"),
          tools: box(".ph-navigation > :nth-child(2)"),
          prices: box(".ph-navigation > :nth-child(3)"),
          updates: box(".ph-navigation > :nth-child(4)"),
          settings: box(".ph-settings-trigger"),
          searchTop: [box(".ph-search-shell")[1]],
        };
      });
      first ??= at;
      expect(at, path).toEqual(first);
      expect(at.bar[3], path).toBe(oneRow ? 65 : 103);
      const field = (await search(page).boundingBox())!;
      expect(field.width, `${path} search width`).toBeGreaterThanOrEqual(170);
      // Search never runs into the nav or the buttons beside it.
      const overlap = await page.evaluate(() => {
        const boxes = [".ph-home", ".ph-navigation", ".ph-search-shell", ".ph-bar-tools"].map((s) => document.querySelector(s)!.getBoundingClientRect());
        return boxes.some((a, i) => boxes.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
      });
      expect(overlap, path).toBe(false);
    }
  });
}

test("search suggests boards on any page and opens the board page", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => requests.push(new URL(request.url()).pathname));
  await page.goto("/privacy");
  await expect(search(page)).toBeVisible();
  expect(requests).not.toContain("/api/boards");
  await page.keyboard.press("/");
  await expect(search(page)).toBeFocused();
  await page.keyboard.type("esp32-s3-devkitc");
  const options = page.getByRole("listbox", { name: "Boards" }).getByRole("option");
  await expect(options.first()).toBeVisible();
  const href = await options.first().getAttribute("href");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(new RegExp(`${href}$`));

  // From one board straight to another, by pointer.
  await search(page).fill("uno rev3");
  await page.getByRole("option", { name: /^Arduino UNO Rev3/ }).click();
  await expect(page).toHaveURL(/\/boards\/arduino-uno-rev3$/);
  await expect(page.getByRole("listbox", { name: "Boards" })).toHaveCount(0);
  expect(requests.filter((path) => path === "/api/boards")).toHaveLength(1);
});

test("a search that names no board continues in the catalog", async ({ page }) => {
  await page.goto("/updates");
  await search(page).fill("strap pins");
  await expect(page.getByText("No board is named “strap pins”.")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/\?q=strap\+pins$/);
  await expect(search(page)).toHaveValue("strap pins");
  await expect(page.locator(".ph-results article").first()).toBeVisible();
});

test("the brand starts the catalog over, and Back returns to the search", async ({ page }) => {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/?q=esp32&interface=I2C");
    const rows = page.locator(".ph-results article");
    await expect(search(page)).toHaveValue("esp32");
    await expect(rows.first()).toContainText("ESP32");
    await page.evaluate(() => window.scrollTo({ top: 900, behavior: "instant" }));

    const brand = page.locator(".ph-home").getByRole("link", { name: "PinHub" });
    const box = (await brand.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    await brand.click();
    await expect(page).toHaveURL(/:\d+\/$/);
    await expect(search(page)).toHaveValue("");
    await expect(rows.first()).toContainText("Raspberry Pi 5");
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);

    await page.goBack();
    await expect(search(page)).toHaveValue("esp32");
    await expect(rows.first()).toContainText("ESP32");
  }
});

test("typing from deep in the list brings the first match into view", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo({ top: 2500, behavior: "instant" }));
  await search(page).fill("esp32");
  const first = page.locator(".ph-results article").first();
  await expect(first).toBeInViewport({ ratio: 1 });
  await expect.poll(async () =>
    (await first.boundingBox())!.y - (await page.locator(".ph-header").boundingBox())!.height,
  ).toBeGreaterThan(0);
});

test.describe("phone header", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("suggestions use the screen's width and stay on it", async ({ page }) => {
    await page.goto("/updates");
    await search(page).tap();
    await search(page).fill("feather");
    const options = page.getByRole("option");
    await expect(options.first()).toBeVisible();
    const panel = (await page.locator(".ph-jump").boundingBox())!;
    expect(panel.x).toBe(16);
    expect(panel.width).toBe(358);
    expect(panel.y + panel.height).toBeLessThanOrEqual(844);
    for (const option of await options.all()) expect(Math.round((await option.boundingBox())!.height)).toBeGreaterThanOrEqual(44);
    await options.first().tap();
    await expect(page).toHaveURL(/\/boards\//);
  });

  test("the theme is chosen in Settings", async ({ page }) => {
    await page.goto("/prices");
    await expect(page.getByRole("button", { name: /^Use (light|dark) theme$/ })).toBeHidden();
    await page.getByRole("button", { name: "Settings" }).tap();
    await page.getByRole("dialog").getByText("Light", { exact: true }).tap();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });
});

test("the current section has a line, Prices is green, and the rest are neutral", async ({ page }) => {
  for (const colorway of ["", "fab-purple"]) {
    await page.goto("/privacy");
    await page.evaluate((id) => localStorage.setItem("pinhub.colorway", id), colorway || "workbench");
    await page.goto("/updates");
    const styles = await page.locator(".ph-navigation .ph-section-link").evaluateAll((links) =>
      links.map((link) => ({
        name: link.textContent,
        current: link.classList.contains("ph-current"),
        color: getComputedStyle(link).color,
        fill: getComputedStyle(link).backgroundColor,
        line: getComputedStyle(link, "::after").backgroundColor,
        type: [link, ...link.querySelectorAll("span:not(.sr-only)")].map((node) => {
          const { fontSize, fontWeight, textTransform, letterSpacing } = getComputedStyle(node);
          return `${fontSize} ${fontWeight} ${textTransform} ${letterSpacing}`;
        }),
      })),
    );
    const current = styles.filter((style) => style.current);
    const prices = styles.find((style) => style.name === "Prices")!;
    const rest = styles.filter((style) => !style.current && style !== prices);
    expect(current).toHaveLength(1);
    expect(current[0].line).toBe(current[0].color);
    expect(new Set(rest.map((style) => style.color)).size).toBe(1);
    expect(rest[0].color).not.toBe(current[0].color);
    expect([rest[0].color, current[0].color]).not.toContain(prices.color);
    for (const style of [...rest, prices]) expect(style.line).toBe("rgba(0, 0, 0, 0)");
    expect(new Set(styles.flatMap((style) => style.type))).toEqual(new Set(["14px 550 none normal"]));
    for (const style of styles) expect(style.fill).toBe("rgba(0, 0, 0, 0)");
  }
});
