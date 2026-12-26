import { expect, test, type Page } from "@playwright/test";

// The catalog from 1024 px up: one frame holding the controls, the list, and
// the selected board (docs/DESIGN.md, section 27).
test.use({ viewport: { width: 1360, height: 860 } });

const row = (page: Page, name: string) => page.getByRole("button", { name: `Select ${name}`, exact: true });

/** How far each end of the trace is from the thing it should touch, in px. */
const traceGaps = (page: Page, id: string) =>
  page.evaluate((boardId) => {
    const svg = document.querySelector(".ph-bench-trace svg")!;
    const top = svg.getBoundingClientRect().top;
    const center = (element: Element) => {
      const box = element.getBoundingClientRect();
      return box.top + box.height / 2 - top;
    };
    const [from, to] = [...svg.querySelectorAll("circle")].map((pad) => Number(pad.getAttribute("cy")));
    return Math.max(
      Math.abs(from - center(document.getElementById(`board-result-${boardId}`)!)),
      Math.abs(to - center(document.querySelector(".ph-bench-board .ph-board-name")!)),
    );
  }, id);

test("choosing a board shows its pin map on the first screen, joined to its row", async ({ page }) => {
  await page.goto("/");
  await row(page, "Arduino UNO R4 WiFi").click();
  const board = page.locator(".ph-bench-board");
  await expect(board.getByRole("heading", { name: "Arduino UNO R4 WiFi" })).toBeVisible();
  const map = (await board.locator(".ph-board-map").boundingBox())!;
  expect(map.y).toBeLessThan(860 / 2);
  expect(map.width).toBeGreaterThan(500);
  await expect.poll(() => traceGaps(page, "arduino-uno-r4-wifi")).toBeLessThan(2);

  // It keeps hold of the row while the list scrolls.
  await page.locator(".ph-bench-list").evaluate((list) => list.scrollTo({ top: 120, behavior: "instant" }));
  await expect.poll(() => traceGaps(page, "arduino-uno-r4-wifi")).toBeLessThan(2);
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
      const parts = document.querySelectorAll(".ph-bench-bar > *, .ph-bench-board .ph-inspector > *, .ph-bench-board .ph-identity > *");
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
