import { afterEach, describe, expect, it, vi } from "vitest";

async function configuredOutput(flag: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NEXT_OUTPUT_STANDALONE", flag);
  return (await import("../next.config")).default.output;
}

describe("Next.js build output", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("keeps the default output that next start serves in CI", async () => {
    expect(await configuredOutput(undefined)).toBeUndefined();
  });

  it("builds the standalone server when the Docker build asks for it", async () => {
    expect(await configuredOutput("1")).toBe("standalone");
  });
});
