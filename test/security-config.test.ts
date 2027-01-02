import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hasRemoteMatch } from "next/dist/shared/lib/match-remote-pattern";
import { vendorDomains, vendorFaviconUrl } from "@/lib/vendor-domains";
import nextConfig from "../next.config";

function repositoryFile(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
}

describe("deployment security headers", () => {
  it("keeps HSTS and core browser protections on every route", async () => {
    const rules = await nextConfig.headers?.();
    const headers = new Map(
      (rules ?? []).flatMap((rule) =>
        rule.headers.map((header) => [header.key, header.value] as const),
      ),
    );

    expect(headers.get("Strict-Transport-Security")).toBe(
      "max-age=31536000; includeSubDomains",
    );
    expect(headers.get("Content-Security-Policy")).toContain(
      "frame-ancestors 'none'",
    );
    expect(headers.get("Content-Security-Policy")).toContain("base-uri 'none'");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(headers.get("Cross-Origin-Resource-Policy")).toBe("same-origin");
    expect(headers.get("X-Permitted-Cross-Domain-Policies")).toBe("none");
  });

  it("lets a page load nothing from another origin, and run no inline handlers", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const policy = rules[0].headers.find((header) => header.key === "Content-Security-Policy")!.value;
    const directives = new Map(policy.split("; ").map((part) => {
      const [name, ...sources] = part.split(" ");
      return [name, sources.join(" ")];
    }));
    expect(directives.get("default-src")).toBe("'none'");
    expect(directives.get("script-src")).toBe("'self' 'unsafe-inline'");
    expect(directives.get("script-src-attr")).toBe("'none'");
    expect(directives.get("connect-src")).toBe("'self'");
    expect(directives.get("img-src")).toBe("'self' data:");
    expect(directives.get("object-src")).toBe("'none'");
    expect(directives.get("form-action")).toBe("'self'");
    // Hosts that only development or an uninstalled package would contact.
    expect(policy).not.toMatch(/https?:|wss?:/);
    // One nonce or hash makes browsers ignore 'unsafe-inline', which Next.js's
    // own inline scripts need: every page would break.
    expect(policy).not.toMatch(/'(?:nonce|sha\d+)-/);
  });

  it("optimizes only the vendor marks the site draws", () => {
    // Regression: any domain's favicon and any local file could be resized
    // through /_next/image, which the project pays for.
    const { localPatterns, remotePatterns = [] } = nextConfig.images!;
    const allowed = (url: string) => hasRemoteMatch([], remotePatterns as Parameters<typeof hasRemoteMatch>[1], new URL(url));
    const marks = Object.values(vendorDomains).map(vendorFaviconUrl);
    for (const mark of marks) expect(allowed(mark), mark).toBe(true);
    const [mark] = marks;
    for (const other of [
      "https://www.google.com/s2/favicons?domain=example.com&sz=128",
      mark.replace("sz=128", "sz=256"),
      `${mark}&x=1`,
      mark.replace("https:", "http:"),
      mark.replace("www.google.com", "www.google.com.example.com"),
      mark.replace("/s2/favicons", "/s2/other"),
      "https://www.google.com/s2/favicons",
    ]) expect(allowed(other), other).toBe(false);
    expect(localPatterns).toEqual([]);
    // Next.js refuses to build with more.
    expect(remotePatterns.length).toBeLessThanOrEqual(50);
  });

  it("keeps CI tokens ephemeral and audits every installed dependency", () => {
    const web = repositoryFile(".github/workflows/web-ci.yml");
    const cli = repositoryFile(".github/workflows/cli-ci.yml");

    for (const workflow of [web, cli]) {
      expect(workflow).toContain("persist-credentials: false");
      expect(workflow).toContain("timeout-minutes: 20");
    }
    expect(cli).toContain("npm audit --audit-level=high");
    // Web CI audits the full tree through the dated exception policy.
    expect(web).toContain("npm run audit:ci");
    expect(repositoryFile("package.json")).toContain('"audit:ci": "tsx scripts/audit.ts"');
    const script = repositoryFile("scripts/audit.ts");
    expect(script).toContain('"npm audit --json"');
    expect(script).not.toContain("--omit");
    expect(web).not.toContain("--audit-level=critical");
    expect(web).not.toContain("npm audit --omit=dev");
  });

  it("leaves dependency auditing to Web CI so a new advisory cannot stop price publishing", () => {
    const prices = repositoryFile(".github/workflows/update-prices.yml");
    expect(prices).not.toMatch(/npm (run audit|audit)/);
    // The gate still exists, on every push and pull request to main.
    expect(repositoryFile(".github/workflows/web-ci.yml")).toContain("npm run audit:ci");
  });

  it("runs only the price tests before publishing, and leaves the full checks to Web CI", () => {
    const prices = repositoryFile(".github/workflows/update-prices.yml");
    expect(prices).toContain("- run: npm run test:prices");
    expect(prices.indexOf("npm run test:prices")).toBeLessThan(
      prices.indexOf("npm run publish-prices"),
    );

    const web = repositoryFile(".github/workflows/web-ci.yml");
    for (const command of ["npm run lint", "npm run typecheck", "npm test", "npm run build"]) {
      expect(web).toContain(`- run: ${command}`);
      expect(prices).not.toContain(`- run: ${command}`);
    }
  });

  it("lints the CLI in its own CI, since the root config skips it", () => {
    expect(repositoryFile("eslint.config.mjs")).toContain('"cli/**"');
    expect(repositoryFile(".github/workflows/cli-ci.yml")).toContain("- run: npm run lint");
  });

  it("checks the CLI's generated catalog whenever shared board code changes", () => {
    const web = repositoryFile(".github/workflows/web-ci.yml");
    expect(web).toContain("npm --prefix cli ci");
    expect(web).toContain("npm --prefix cli run check:boards");
  });

  it("runs web CI when files covered by its repository assertions change", () => {
    const web = repositoryFile(".github/workflows/web-ci.yml");
    const triggerBlocks = [
      web.match(/  push:\r?\n[\s\S]*?(?=  pull_request:)/)?.[0],
      web.match(/  pull_request:\r?\n[\s\S]*?(?=\r?\npermissions:)/)?.[0],
    ];

    expect(triggerBlocks.every(Boolean)).toBe(true);
    for (const block of triggerBlocks) {
      expect(block).toContain('".claude/launch.json"');
      expect(block).toContain('".github/workflows/cli-ci.yml"');
    }
  });

  it("keeps repository launchers inside the PinHub workspace", () => {
    const launch = JSON.parse(repositoryFile(".claude/launch.json")) as {
      configurations: Array<{ name: string; runtimeArgs: string[] }>;
    };

    expect(launch.configurations.map((config) => config.name)).toEqual([
      "pinhub-prod",
      "pinhub-dev",
    ]);
    expect(JSON.stringify(launch)).not.toMatch(/[A-Za-z]:[\\/]/);
    expect(
      launch.configurations.flatMap((config) => config.runtimeArgs),
    ).not.toContain("--prefix");
  });
});
