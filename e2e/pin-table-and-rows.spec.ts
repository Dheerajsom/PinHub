import { expect, test } from "@playwright/test";

test("picking a pin in the same instant as a filter keeps the filter", async ({ page }) => {
  // Regression: Next applies a pushed URL in a transition, and the pin click was
  // built on the state before it, which switched I2C back off.
  await page.goto("/boards/raspberry-pi-5");
  const i2c = page.getByRole("group", { name: "Show pins", exact: true }).getByRole("button", { name: "I2C", exact: true });
  // One ordinary press first, so the page is known to be listening.
  await i2c.click();
  await expect(i2c).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Show all pins" }).click();
  await expect(i2c).toHaveAttribute("aria-pressed", "false");

  await page.evaluate(() => {
    const press = (selector: string, text: string) =>
      [...document.querySelectorAll<HTMLButtonElement>(selector)].find((item) => item.textContent?.trim() === text)!.click();
    press('[role="group"] button', "I2C");
    press(".ph-pin-table button", "GPIO2");
  });
  await expect(page).toHaveURL(/pin=[^&]+&show=i2c$/);
  await expect(i2c).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".ph-pin-table button")).toHaveCount(2);
});

test("the pin table names each header above its own pins", async ({ page }) => {
  await page.goto("/boards/esp32-devkitc");
  await expect(page.locator(".ph-pin-table tbody th[colspan]")).toHaveText(["J2", "J3"]);
});

test("searching a header's name lists that header's pins", async ({ page }) => {
  await page.goto("/boards/esp32-devkitc");
  const search = page.getByRole("textbox", { name: "Search pins", exact: true });
  await search.fill("J3");
  await expect(page.getByRole("heading", { name: "Showing 19 of 38 pins" })).toBeVisible();
  await expect(page.locator(".ph-pin-table tbody th[colspan]")).toHaveText(["J3"]);

  // This board's record does not split its pins by header, and the page says so.
  await page.goto("/boards/esp32-s3-devkitc-1");
  await search.fill("J1");
  await expect(page.getByText("PinHub doesn’t record which of these pins are on J1.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "All 44 pins" })).toBeVisible();
  await expect(page.getByText("matching “J1”")).toHaveCount(0);
});

for (const width of [1024, 1280, 1366]) {
  test(`no catalog row cuts off its logic level at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const more = page.getByRole("button", { name: /^Show \d+ more/ });
    while (await more.count()) {
      const before = await page.locator(".ph-row").count();
      await more.click();
      await expect.poll(() => page.locator(".ph-row").count()).toBeGreaterThan(before);
    }
    const cut = await page.locator(".ph-row-logic").evaluateAll((items) =>
      items.flatMap((item) => {
        const box = item.getBoundingClientRect();
        const row = item.closest(".ph-row-meta")!.getBoundingClientRect();
        const whole = box.right <= row.right + 0.5 && item.scrollWidth <= item.clientWidth + 1;
        return whole ? [] : [item.textContent];
      }),
    );
    expect(cut).toEqual([]);
  });
}

test("a board name never leaves a scrap of itself on the last line", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/boards/esp32-c3-devkitc-02");
  const lines = await page.locator("h1 span").last().evaluate((name) => {
    const text = name.firstChild as Text;
    const range = document.createRange();
    const rows = new Map<number, string>();
    for (let index = 0; index < text.length; index += 1) {
      range.setStart(text, index);
      range.setEnd(text, index + 1);
      const top = Math.round(range.getBoundingClientRect().top);
      rows.set(top, (rows.get(top) ?? "") + text.data[index]);
    }
    return [...rows.values()];
  });
  expect(lines.at(-1)!.length).toBeGreaterThan(2);
});

for (const colorway of ["workbench", "fab-purple"]) {
  test(`a button lights under the pointer in the dark theme (${colorway})`, async ({ page }) => {
    await page.addInitScript((id) => {
      localStorage.setItem("pinhub.theme", "dark");
      if (id !== "workbench") localStorage.setItem("pinhub.colorway", id);
    }, colorway);
    await page.goto("/boards/raspberry-pi-5");
    const link = page.getByRole("link", { name: "Plan pins on this board" });
    const fill = () => link.evaluate((item) => getComputedStyle(item).backgroundColor);
    const rest = await fill();
    await link.hover();
    await expect.poll(fill).not.toBe(rest);
  });
}
