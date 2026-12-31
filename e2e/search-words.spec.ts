import { expect, test } from "@playwright/test";

const names = "#board-results .ph-row h2";

test.describe("searches as people type them", () => {
  test.use({ viewport: { width: 1366, height: 800 } });

  test('"raspberry pi pinout" opens on a Raspberry Pi', async ({ page }) => {
    await page.goto("/?q=raspberry+pi+pinout");
    await expect(page.locator(names).first()).toContainText("Raspberry Pi");
    await expect(page.locator(".ph-bench-board .ph-board-name")).toContainText("Raspberry Pi");
    await expect(page.locator(".ph-respelled")).toHaveCount(0);
  });

  test('"5V tolerant no wifi" lists only boards that state tolerance, with limits', async ({ page }) => {
    await page.goto("/?q=5V+tolerant+no+wifi");
    const rows = page.locator("#board-results .ph-row");
    await expect(rows).toHaveCount(3);
    for (const row of await rows.all()) await expect(row).toContainText(/not 5 V[- ]tolerant/i);
  });

  test("a misspelled maker is corrected, said, and counted the same", async ({ page }) => {
    await page.goto("/");
    const field = page.getByRole("textbox", { name: "Search boards" });
    await field.fill("arduino");
    const all = page.getByRole("group", { name: "Platform" }).getByRole("button").first();
    await expect(page).toHaveURL(/q=arduino/);
    const count = await all.textContent();
    await field.fill("ardiuno");
    await expect(page.locator(".ph-respelled")).toHaveText("No board matches “ardiuno”. Showing arduino.");
    await expect(all).toHaveText(count!);
    await expect(field).toHaveValue("ardiuno");
    // A part number is never read as another part.
    await field.fill("rp2060");
    await expect(page.getByRole("heading", { name: "No boards match that filter" })).toBeVisible();
    await expect(page.locator(".ph-respelled")).toHaveCount(0);
  });

  test("a misspelled board still finds its pins", async ({ page }) => {
    await page.goto("/?q=fether+sda");
    await expect(page.getByRole("region", { name: "Pin lookup" })).toContainText("for “feather sda”");
    await expect(page.locator(".ph-respelled")).toContainText("fether");
  });

  test("Compare corrects the same way", async ({ page }) => {
    await page.goto("/compare?q=ardiuno");
    await expect(page.locator(".ph-respelled")).toContainText("Showing arduino");
    await expect(page.locator("#board-results")).toContainText("Arduino");
  });
});
