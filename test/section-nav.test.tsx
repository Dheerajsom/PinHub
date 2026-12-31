// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CatalogSearchContext } from "@/components/header/catalog-search";
import { SectionNav } from "@/components/SectionNav";
import { siteToolGroups, siteTools } from "@/components/site-sections";

afterEach(cleanup);

describe("SectionNav", () => {
  it("shows Updates beside the other sections and marks the current one", () => {
    render(<SectionNav current="/updates" />);
    const nav = screen.getByRole("navigation", { name: "PinHub sections" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/", "/prices", "/updates"]);
    const updates = screen.getByRole("link", { name: /^Updates/ });
    expect(updates.getAttribute("aria-current")).toBe("page");
    // The date is on the catalog's update line, not up here.
    expect(updates.textContent).not.toMatch(/\d/);
    expect(screen.getByRole("link", { name: "Pin Maps" }).getAttribute("aria-current")).toBeNull();
  });

  it("puts the catalog back as it opened when Pin Maps is pressed on it", () => {
    // Regression: the link cleared the address and left the search and results.
    const onHome = vi.fn();
    render(
      <CatalogSearchContext value={{ query: "esp32", onQuery: () => {}, inputRef: createRef(), onHome }}>
        <SectionNav current="/" />
      </CatalogSearchContext>,
    );
    const link = screen.getByRole("link", { name: "Pin Maps" });
    expect(link.getAttribute("aria-current")).toBe("page");
    expect(fireEvent.click(link)).toBe(false);
    expect(onHome).toHaveBeenCalledOnce();
    // Asking for a new tab stays the browser's to handle.
    for (const key of ["metaKey", "ctrlKey", "shiftKey", "altKey"]) fireEvent.click(link, { [key]: true });
    expect(onHome).toHaveBeenCalledOnce();
  });

  it("lists every tool with a plain description behind the Tools button", () => {
    render(<SectionNav current="/" />);
    const button = screen.getByRole("button", { name: /^Tools/ });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    for (const tool of siteTools) {
      const link = screen.getByRole("link", { name: new RegExp(tool.label) });
      expect(link.getAttribute("href")).toBe(tool.href);
      expect(link.textContent).toContain(tool.summary);
    }
  });

  it("groups the tools, with Compare among the ways to choose a board", () => {
    render(<SectionNav current="/compare" />);
    fireEvent.click(screen.getByRole("button", { name: /^Tools.*current: Compare boards/ }));
    for (const group of siteToolGroups) {
      const list = screen.getByRole("list", { name: group.label });
      expect(within(list).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(
        group.tools.map((tool) => tool.href),
      );
    }
    const choose = screen.getByRole("list", { name: "Choose a board" });
    expect(within(choose).getByRole("link", { name: /^Compare boards/ }).getAttribute("aria-current")).toBe("page");
  });

  it("keeps the update log out of client components", () => {
    // The nav and the catalog line read it on the server; a client component
    // importing either would send the whole log to every visitor.
    for (const file of ["PinHubApp.tsx", "DiscoveryApp.tsx", "PricesApp.tsx", "ToolsMenu.tsx", "header/HeaderSearch.tsx", "header/catalog-search.ts", "updates/CarrierTape.tsx", "updates/UpdateSignals.tsx"]) {
      const source = readFileSync(join(process.cwd(), "src", "components", file), "utf8");
      expect(source, file).not.toMatch(/from "@\/(components\/(SiteHeader|SectionNav|updates\/.+)|lib\/updates)"/);
    }
  });

  it("closes the tool list on Escape and returns focus to the button", () => {
    render(<SectionNav current="/" />);
    const button = screen.getByRole("button", { name: /^Tools/ });
    fireEvent.click(button);
    fireEvent.keyDown(screen.getByRole("link", { name: /Code check/ }), { key: "Escape" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("link", { name: /Code check/ })).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("closes the tool list on a click outside it", () => {
    render(<div><SectionNav current="/" /><p>Outside</p></div>);
    fireEvent.click(screen.getByRole("button", { name: /^Tools/ }));
    fireEvent.pointerDown(screen.getByText("Outside"));
    expect(screen.queryByRole("link", { name: /Code check/ })).toBeNull();
  });

  it("marks Tools and the current tool when a tool page is open", () => {
    render(<SectionNav current="/planner" />);
    const button = screen.getByRole("button", { name: /^Tools.*current: Pin planner/ });
    fireEvent.click(button);
    expect(screen.getByRole("link", { name: /Pin planner/ }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /Code check/ }).getAttribute("aria-current")).toBeNull();
  });

  it("keeps hover fills out of bg-white utilities the light theme paints at rest", () => {
    for (const file of ["SectionNav.tsx", "ToolsMenu.tsx"]) {
      const source = readFileSync(join(process.cwd(), "src", "components", file), "utf8");
      expect(source, file).not.toMatch(/hover:bg-white\//);
    }
  });
});
