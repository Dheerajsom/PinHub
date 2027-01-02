import { expect, test } from "@playwright/test";

// The Content-Security-Policy has to fit what the pages really load. A browser
// is the only thing that can tell.

const routes = ["/", "/boards/raspberry-pi-pico", "/compare", "/planner", "/find", "/link", "/check", "/prices", "/collections", "/updates", "/privacy", "/no-such-page"];

test("no page breaks its own security policy", async ({ page }) => {
  const violations: string[] = [];
  await page.exposeFunction("reportViolation", (text: string) => { violations.push(text); });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      (window as unknown as { reportViolation: (text: string) => void }).reportViolation(
        `${location.pathname}: ${event.violatedDirective} blocked ${event.blockedURI}`,
      );
    });
  });
  // Wide enough for the background marks, which load through the optimizer.
  await page.setViewportSize({ width: 1920, height: 1080 });
  for (const route of routes) {
    const response = await page.goto(route);
    expect(response!.headers()["content-security-policy"], route).toContain("default-src 'none'");
    await expect(page.locator("main").first()).toBeVisible();
    await page.waitForLoadState("load");
  }
  expect(violations).toEqual([]);

  // Proof that the listener works, and that an injected handler does not run.
  const ran = await page.evaluate(async () => {
    const image = document.createElement("img");
    image.setAttribute("onerror", "window.injected = true");
    image.src = "data:image/png;base64,broken";
    document.body.append(image);
    await new Promise((resolve) => setTimeout(resolve, 200));
    return "injected" in window;
  });
  expect(ran).toBe(false);
  await expect.poll(() => violations).toEqual([expect.stringContaining("script-src-attr")]);
});
