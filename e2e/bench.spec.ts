import { expect, test, type Page } from "@playwright/test";

// The catalog from 1024 px up: one frame holding the controls, the list, and
// the selected board (docs/DESIGN.md, section 27).
test.use({ viewport: { width: 1360, height: 860 } });

const row = (page: Page, name: string) => page.getByRole("button", { name: `Select ${name}`, exact: true });

test("choosing a board shows its pin map on the first screen", async ({ page }) => {
  await page.goto("/");
  await row(page, "Arduino UNO R4 WiFi").click();
  const board = page.locator(".ph-bench-board");
  await expect(board.getByRole("heading", { name: "Arduino UNO R4 WiFi" })).toBeVisible();
  const map = (await board.locator(".ph-board-map").boundingBox())!;
  expect(map.y).toBeLessThan(860 / 3);
  expect(map.width).toBeGreaterThan(500);
});

test("the static map is centred, each pin joined to its signal", async ({ page }) => {
  await page.goto("/");
  const map = page.locator(".ph-map-header");
  await expect(map).toBeVisible();
  const gaps = await map.evaluate((field) => {
    const box = field.getBoundingClientRect();
    return [...field.querySelectorAll(".ph-pin-row")].map((line) => {
      const [left, right] = [...line.querySelectorAll(".ph-pin-pad")].map((pad) => pad.getBoundingClientRect());
      const signals = [...line.querySelectorAll(".ph-pin-label")].map((label) => label.getBoundingClientRect());
      return {
        offCentre: Math.abs((left.left + right.right) / 2 - (box.left + box.right) / 2),
        crossed: signals[0].right > left.left || signals[1].left < right.right,
        // The middle of the name's first 20 px line against the middle of its pad.
        slanted: Math.max(Math.abs(signals[0].top + 10 - (left.top + left.height / 2)), Math.abs(signals[1].top + 10 - (right.top + right.height / 2))),
      };
    });
  });
  expect(gaps).toHaveLength(20);
  for (const gap of gaps) {
    expect(gap.offCentre).toBeLessThan(1);
    expect(gap.crossed).toBe(false);
    expect(gap.slanted).toBeLessThan(2);
  }
});

test("selection is a fill and focus is neutral, with no accent outline", async ({ page }) => {
  await page.goto("/");
  const selected = page.locator(".ph-row-selected");
  await expect(selected).toHaveCSS("border-left-width", "0px");
  await expect(selected).toHaveCSS("box-shadow", "none");
  const search = page.getByRole("textbox", { name: "Search boards" });
  await search.focus();
  await page.waitForTimeout(250);
  await row(page, "Raspberry Pi 4 Model B").focus();
  await page.keyboard.press("Tab");
  // Every edge drawn on the page is grey or carries a meaning, never the accent.
  const accent = await page.evaluate(() => {
    const [r, g, b] = getComputedStyle(document.documentElement).getPropertyValue("--ph-accent-rgb").trim().split(" ");
    return [...document.querySelectorAll("body *")].filter((node) => {
      const style = getComputedStyle(node);
      const edges = [
        ...(["Top", "Right", "Bottom", "Left"] as const).map((side) => (style[`border${side}Width`] === "0px" ? "" : style[`border${side}Color`])),
        style.outlineStyle === "none" ? "" : style.outlineColor,
      ];
      return edges.some((edge) => edge.includes(`${r}, ${g}, ${b}`));
    }).map((node) => node.className);
  });
  expect(accent).toEqual([]);
});

test("a board chosen from deep in the last one starts at its name", async ({ page }) => {
  await page.goto("/");
  await expect(row(page, "Raspberry Pi 5")).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 1500, behavior: "instant" }));
  await expect(page.locator(".ph-bench-board .ph-board-name")).not.toBeInViewport();
  // The list and its controls stay in reach.
  await expect(page.getByRole("button", { name: /^Favorites/ })).toBeInViewport({ ratio: 1 });
  await row(page, "Raspberry Pi Pico").click();
  const name = page.locator(".ph-bench-board .ph-board-name");
  await expect(name).toHaveText("Raspberry Pi Pico");
  await expect(name).toBeInViewport({ ratio: 1 });
  const bar = (await page.locator(".ph-bench-bar").boundingBox())!;
  expect((await name.boundingBox())!.y).toBeGreaterThanOrEqual(bar.y + bar.height);
});

test("arrow keys in the search keep the selected row in view", async ({ page }) => {
  await page.goto("/");
  await expect(row(page, "Raspberry Pi 5")).toBeVisible();
  const search = page.getByRole("textbox", { name: "Search boards" });
  for (let step = 0; step < 20; step += 1) await search.press("ArrowDown");
  const selected = page.locator(".ph-row-selected");
  await expect(selected).toHaveCount(1);
  await expect(selected).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("filters dock beside the list and stay open while they are used", async ({ page }) => {
  await page.goto("/");
  const toggle = page.locator("#catalog-workspace").getByRole("button", { name: /^Filters/ });
  const panel = page.locator("#mobile-filters");
  await expect(panel).toBeHidden();
  await toggle.click();
  await panel.getByRole("button", { name: /^CAN,/ }).click();
  await expect(panel).toBeVisible();
  await expect(toggle).toHaveText(/Filters\s*1/);
  await expect(page.getByRole("button", { name: "Remove CAN filter" })).toBeInViewport({ ratio: 1 });
  await toggle.click();
  await expect(panel).toBeHidden();
});

for (const width of [1024, 1360, 1920]) {
  test(`nothing spills out of the bench at ${width}px, filters open or shut`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const spill = () => page.evaluate(() => {
      const frame = document.querySelector(".ph-bench")!.getBoundingClientRect();
      const parts = document.querySelectorAll(".ph-bench-bar > *, .ph-bench-board :is(.ph-inspector, .ph-identity, .ph-board-facts, .ph-board-notes) > *");
      return document.documentElement.scrollWidth > document.documentElement.clientWidth
        || [...parts].some((part) => part.getBoundingClientRect().right > frame.right + 1);
    });
    await expect(page.locator(".ph-bench-board .ph-board-map")).toBeVisible();
    expect(await spill()).toBe(false);
    await page.locator("#catalog-workspace").getByRole("button", { name: /^Filters/ }).click();
    await expect(page.locator("#mobile-filters")).toBeVisible();
    expect(await spill()).toBe(false);
  });
}

test("tabs and filters that would list nothing stay readable in every colorway", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?q=pico");
  await page.getByRole("button", { name: /^Filters/ }).first().click();
  await expect(page.locator(".ph-option[data-empty]").filter({ visible: true }).first()).toBeVisible();
  await page.addStyleTag({ content: "* { transition: none !important; }" });
  const faint = await page.evaluate(() => {
    const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
    const luminance = (layers: string[]) => {
      for (const layer of layers) {
        context.fillStyle = layer;
        context.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((part) => {
        const channel = part / 255;
        return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (node: Element) => {
      const layers: string[] = [];
      for (let part: Element | null = node; part; part = part.parentElement) layers.unshift(getComputedStyle(part).backgroundColor);
      const [light, dark] = [luminance(layers), luminance([...layers, getComputedStyle(node).color])].sort((a, b) => b - a);
      return (light + 0.05) / (dark + 0.05);
    };
    const root = document.documentElement;
    const found: string[] = [];
    for (const colorway of ["workbench", "fab-purple", "blueprint", "silkscreen", "anodized"]) {
      for (const theme of ["dark", "light"]) {
        root.dataset.colorway = colorway;
        root.dataset.theme = theme;
        for (const node of document.querySelectorAll(".ph-platforms button[data-empty], .ph-option[data-empty], .ph-option[data-empty] span, .ph-token[data-empty]")) {
          if (contrast(node) < 4.5) found.push(`${colorway} ${theme}: ${node.textContent} ${contrast(node).toFixed(2)}`);
        }
      }
    }
    return found;
  });
  expect(faint).toEqual([]);
});
