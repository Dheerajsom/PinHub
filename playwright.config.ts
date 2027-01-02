import { defineConfig, devices } from "@playwright/test";

// Playwright looks for Chrome where its installer puts it. Set this to run the
// suite with a Chrome kept somewhere else, such as a Flatpak's.
const chromePath = process.env.PLAYWRIGHT_CHROME_PATH;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(chromePath ? { launchOptions: { executablePath: chromePath } } : { channel: "chrome" }),
      },
    },
  ],
  webServer: {
    // CI tests the production build it has already made: the dev server
    // compiles routes on first request, and parallel workers racing those
    // compiles time out tests that pass against `next start`.
    command: process.env.CI ? "npm run start -- --port 3100" : "npm run dev -- --port 3100",
    url: "http://localhost:3100",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
