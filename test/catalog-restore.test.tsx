// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useCatalogUrlState } from "@/components/catalog/useCatalogUrlState";
import { catalogRestoreScript } from "@/lib/catalog-restore";
import { catalogUrl, defaultCatalogState } from "@/lib/catalog-state";

const waiting = () => document.documentElement.hasAttribute("data-catalog-restoring");
const boot = (url: string) => {
  document.documentElement.removeAttribute("data-catalog-restoring");
  history.replaceState(null, "", url);
  new Function(catalogRestoreScript)();
  return waiting();
};

afterEach(() => { cleanup(); vi.unstubAllGlobals(); boot("/"); });

it("holds the catalog back only for a link that carries catalog state", () => {
  expect(boot("/")).toBe(false);
  expect(boot("/?utm_source=mail")).toBe(false);
  expect(boot("/compare?boards=raspberry-pi-5")).toBe(false);
  expect(boot("/prices?q=pico")).toBe(false);
  expect(boot("/?vendor=Espressif")).toBe(true);
  expect(boot("/compare?boards=raspberry-pi-5&q=pico")).toBe(true);
  // Every filter the catalog itself writes is recognized.
  expect(boot(catalogUrl({ ...defaultCatalogState, favoritesOnly: true }, "/"))).toBe(true);
  expect(boot(catalogUrl({ ...defaultCatalogState, page: 2 }, "/"))).toBe(true);
  expect(boot(catalogUrl({ ...defaultCatalogState, officialDocumentation: "has" }, "/"))).toBe(true);
});

it("shows the catalog once the link's state is applied", async () => {
  let frame: FrameRequestCallback | undefined;
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => { frame = callback; return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  boot("/?vendor=Espressif");
  const seen: [string, boolean][] = [];
  function Probe() {
    const [state] = useCatalogUrlState("/");
    seen.push([state.vendor.join(), waiting()]);
    return null;
  }
  render(<Probe />);
  expect(waiting()).toBe(true);
  await act(async () => frame?.(0));
  expect(seen.at(-1)).toEqual(["Espressif", true]);
  expect(waiting()).toBe(false);
});

it("has a CSS way out when the page's JavaScript never runs", () => {
  const css = readFileSync("src/app/globals.css", "utf8");
  expect(css).toMatch(/\[data-catalog-restoring\] \[data-catalog-view\] \{\s*visibility: hidden;\s*animation: catalog-view-reveal/);
});
