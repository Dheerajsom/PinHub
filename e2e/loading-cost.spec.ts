import { expect, test, type Page } from "@playwright/test";

// What a page fetches, and when: nothing for marks no one can see, and the
// board drawings only once the reader goes for them.

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

/** Counts requests for background marks, answering them without the favicon service. */
async function countMarks(page: Page) {
  const urls: string[] = [];
  await page.route("**/_next/image?*", (route) => {
    // Background marks are drawn at 34px and up, the vendor marks in the page
    // at 30px and below, so only the background asks for more than 32px.
    const url = new URL(route.request().url());
    if (Number(url.searchParams.get("w")) > 32) urls.push(url.href);
    return route.fulfill({ body: png, contentType: "image/png" });
  });
  return urls;
}

for (const { path, width } of [
  { path: "/", width: 1280 },
  { path: "/", width: 1900 },
  { path: "/boards/raspberry-pi-pico", width: 1280 },
]) {
  test(`${path} at ${width} fetches no background marks, as none fit`, async ({ page }) => {
    const marks = await countMarks(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto(path);
    // The probe draws its own copy of the marks once the page is running.
    await expect(page.locator(".ph-probe .ph-logo-field")).toBeAttached();
    await page.mouse.move(4, 700);
    await page.waitForLoadState("networkidle");
    expect(marks).toEqual([]);
  });
}

test("a wide screen still shows the marks, and the probe lights loaded ones", async ({ page }) => {
  const marks = await countMarks(page);
  await page.setViewportSize({ width: 2560, height: 1440 });
  await page.goto("/boards/raspberry-pi-pico");
  const dim = page.locator(".ph-backdrop > .ph-logo-field .ph-logo").first();
  await expect(dim).toBeVisible();
  await expect.poll(() => marks.length).toBeGreaterThan(0);
  const box = (await dim.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.locator(".ph-probe")).toHaveAttribute("data-lit", "true");
  await expect
    .poll(() => page.locator(".ph-probe .ph-logo").first().evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0))
    .toBe(true);
});

/** Fails every script asked for from now on, until the returned function is called. */
async function breakScripts(page: Page) {
  const pattern = "**/_next/static/chunks/**";
  await page.route(pattern, (route) => route.abort());
  return () => page.unroute(pattern);
}

test("the Dynamic tab keeps the Static map through a failed download, then loads", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const dynamic = page.getByRole("tab", { name: "Dynamic", exact: true });
  const repair = await breakScripts(page);
  await dynamic.click();
  await expect(page.getByText("The Dynamic map could not be loaded.")).toBeVisible();
  await expect(page.getByRole("tabpanel", { name: "Static" })).toBeVisible();

  await repair();
  await dynamic.click();
  await expect(dynamic).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("region", { name: "Raspberry Pi 5 dynamic pinout", exact: true })).toBeVisible();
});

test("the planner recovers from a failed workspace download", async ({ page }) => {
  const repair = await breakScriptsAfterLoad(page, "/planner");
  await page.getByRole("button", { name: "Raspberry Pi Pico", exact: true }).first().click();
  await expect(page.getByText("The board details could not be loaded.")).toBeVisible();
  await repair();
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: /change board/i })).toBeVisible();
});

/** Opens a page with its idle downloads held back, then breaks scripts. */
async function breakScriptsAfterLoad(page: Page, path: string) {
  await page.addInitScript(() => {
    window.requestIdleCallback = () => 0;
  });
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  return breakScripts(page);
}
