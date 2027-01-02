// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Board } from "@/lib/boards";
import { summarizeBoard } from "@/lib/board-summary";
import { maxCatalogQueryLength } from "@/lib/catalog-state";
import { PinHubApp } from "@/components/PinHubApp";
import { SiteHeader } from "@/components/SiteHeader";
import { LatestUpdate } from "@/components/updates/LatestUpdate";
import { flushUrl } from "@/lib/url-writer";

// The detail panel is exercised by its own tests; here it is stubbed so these
// cases stay about the result list, its empty states, and its paging.
vi.mock("@/components/PinoutTabs", () => ({
  PinoutTabs: () => <div>Pin map</div>,
}));

function board(overrides: Partial<Board> = {}): Board {
  return {
    id: "test-board",
    name: "Test Board",
    vendor: "Test Vendor",
    category: "Microcontroller",
    family: "Test",
    processor: "Test MCU",
    logicLevel: "3.3 V",
    power: "USB",
    formFactor: "Test",
    description: "Fixture board",
    tags: ["test"],
    interfaces: ["GPIO"],
    highlights: ["Fixture"],
    warnings: ["Verify before wiring."],
    sourceLinks: [
      { label: "Vendor documentation", url: "https://example.com", type: "Docs" },
    ],
    ...overrides,
  };
}

const pi5 = board({ id: "raspberry-pi-5", name: "Raspberry Pi 5", vendor: "Raspberry Pi" });
const hat = board({
  id: "sensor-hat",
  name: "Sensor HAT",
  vendor: "Acme",
  description: "Stacks onto the Raspberry Pi 5 and Raspberry Pi 4.",
});
const extras = Array.from({ length: 30 }, (_, index) =>
  board({ id: `filler-${index}`, name: `Filler Board ${index}` }),
);
const catalog = [pi5, hat, ...extras].map(summarizeBoard);

function setViewport(desktop: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: query.includes("min-width: 1024px") ? desktop : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

function renderApp() {
  return render(
    <PinHubApp catalog={catalog} initialBoard={pi5} header={<SiteHeader current="/" />} latestUpdate={<LatestUpdate />} />,
  );
}

beforeEach(() => {
  history.replaceState(null, "", "/");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify(pi5))),
  );
  window.HTMLElement.prototype.scrollIntoView = () => {};
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
});

describe("PinHubApp result list", () => {
  it("discloses a board's details inline on a phone, and hides them again", () => {
    setViewport(false);
    renderApp();

    const open = screen.getByRole("button", { name: "Show Sensor HAT details" });
    expect(open.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(open);

    const toggle = screen.getByRole("button", { name: "Hide Sensor HAT details" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const detail = screen.getByRole("region", { name: "Sensor HAT details" });
    // The detail belongs to the row it was opened from, not the end of the list.
    expect(detail.previousElementSibling?.id).toBe("board-result-sensor-hat");

    fireEvent.click(toggle);
    expect(
      screen.getByRole("button", { name: "Show Sensor HAT details" }).getAttribute("aria-expanded"),
    ).toBe("false");
    expect(screen.queryByRole("region", { name: "Sensor HAT details" })).toBeNull();
  });

  it("returns focus to the mobile result after closing its details", () => {
    setViewport(false);
    renderApp();

    fireEvent.click(
      screen.getByRole("button", { name: "Show Sensor HAT details" }),
    );
    const back = screen.getByRole("button", { name: "Back to results" });
    back.focus();
    fireEvent.click(back);

    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Show Sensor HAT details" }),
    );
  });

  it("keeps the desktop layout selecting a board rather than disclosing one", () => {
    setViewport(true);
    renderApp();

    const select = screen.getByRole("button", { name: "Select Sensor HAT" });
    expect(select.getAttribute("aria-expanded")).toBeNull();
    fireEvent.click(select);
    expect(select.getAttribute("aria-pressed")).toBe("true");
  });

  // Regression: every result carried a "name match" chip, which only repeats
  // the visible name. Name and spec hits are self-evident and show no chip;
  // a less obvious reason, such as a description hit, still does.
  it("ranks an exact board name first and badges only non-obvious matches", () => {
    setViewport(true);
    renderApp();

    fireEvent.change(screen.getByLabelText("Search boards"), {
      target: { value: "Raspberry Pi 5" },
    });

    const results = screen
      .getByRole("region", { name: "Board results" })
      .querySelectorAll('article[id^="board-result-"]');
    expect(results[0].id).toBe("board-result-raspberry-pi-5");
    expect(within(results[0] as HTMLElement).queryByText(/Matched by/)).toBeNull();
    expect(
      within(results[1] as HTMLElement).getByText("Matched by description"),
    ).toBeTruthy();
  });

  it("filters by manufacturer from the themed menu, with board counts", () => {
    setViewport(true);
    renderApp();

    expect(document.querySelector("#mobile-filters select")).toBeNull();
    const trigger = screen.getByRole("button", { name: /^Manufacturer All manufacturers/ });
    fireEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");

    const narrow = screen.getByRole("combobox", { name: "Narrow manufacturer list" });
    fireEvent.change(narrow, { target: { value: "acm" } });
    const acme = screen.getByRole("option", { name: /^Acme/ });
    expect(acme.textContent).toContain("1");
    expect(screen.queryByRole("option", { name: /^Raspberry Pi/ })).toBeNull();

    fireEvent.keyDown(narrow, { key: "Enter" });
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    const results = screen
      .getByRole("region", { name: "Board results" })
      .querySelectorAll('article[id^="board-result-"]');
    expect([...results].map((result) => result.id)).toEqual(["board-result-sensor-hat"]);
  });

  it("bounds scripted search input before storing or filtering it", () => {
    setViewport(true);
    renderApp();

    const search = screen.getByLabelText("Search boards") as HTMLInputElement;
    fireEvent.change(search, { target: { value: "x".repeat(10_000) } });

    expect(search.value).toHaveLength(maxCatalogQueryLength);
    flushUrl();
    expect(new URLSearchParams(location.search).get("q")).toHaveLength(
      maxCatalogQueryLength,
    );
  });

  it("offers a favorites-specific empty state, not the filter one", () => {
    setViewport(true);
    renderApp();

    fireEvent.click(screen.getByRole("button", { name: /Favorites/ }));

    expect(screen.getByText("No saved boards yet")).toBeTruthy();
    expect(screen.queryByText("No boards match that filter")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Browse the catalog" }));
    expect(screen.queryByText("No saved boards yet")).toBeNull();
    expect(
      within(screen.getByRole("region", { name: "Board results" })).getByRole(
        "heading",
        { name: "Raspberry Pi 5" },
      ),
    ).toBeTruthy();
  });

  it("pages in more results and keeps the count honest", () => {
    setViewport(true);
    renderApp();

    const status = screen
      .getAllByRole("status")
      .find((node) => node.textContent?.startsWith("Showing"));
    expect(status?.textContent).toContain(`Showing 16 of ${catalog.length}`);

    fireEvent.click(screen.getByRole("button", { name: /Show \d+ more/ }));

    expect(location.search).toContain("page=2");

    expect(status?.textContent).toContain(
      `Showing ${catalog.length} of ${catalog.length}`,
    );
    // Everything is on screen, so the control retires rather than no-opping.
    expect(screen.queryByRole("button", { name: /Show \d+ more/ })).toBeNull();
  });

  it("keeps search in the URL and moves focus through result cards", () => {
    setViewport(true);
    renderApp();

    fireEvent.change(screen.getByLabelText("Search boards"), {
      target: { value: "Raspberry" },
    });
    // The address bar waits for a pause in typing.
    expect(new URLSearchParams(location.search).get("q")).toBeNull();
    flushUrl();
    expect(new URLSearchParams(location.search).get("q")).toBe("Raspberry");

    fireEvent.change(screen.getByLabelText("Search boards"), {
      target: { value: "" },
    });
    const sensor = screen.getByRole("button", { name: "Select Sensor HAT" });
    sensor.focus();
    fireEvent.keyDown(sensor, { key: "ArrowDown" });
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Select Filler Board 0" }),
    );
  });
});

describe("PinHubApp regressions (2026-09-24 cleanup)", () => {
  it("shows a removable chip for every facet a shared URL applies", async () => {
    // Discovery-only facets (connector, platform, wireless) used to filter
    // the home results with no chip, so only a full Reset could clear them.
    setViewport(true);
    const qwiic = board({ id: "qwiic-board", name: "Qwiic Board", formFactor: "Feather with Qwiic connector", tags: ["Qwiic"] });
    const withQwiic = [qwiic, pi5, hat].map(summarizeBoard);
    const connector = withQwiic.find((item) => item.id === "qwiic-board")!.discovery.connectorEcosystems[0];
    expect(connector).toBeTruthy();
    history.replaceState(null, "", `/?connector=${encodeURIComponent(connector)}`);
    render(<PinHubApp catalog={withQwiic} initialBoard={pi5} />);

    const chip = await screen.findByRole("button", { name: `Remove Connector: ${connector} filter` });
    fireEvent.click(chip);
    expect(screen.queryByRole("button", { name: `Remove Connector: ${connector} filter` })).toBeNull();
    expect(screen.getByRole("button", { name: "Select Sensor HAT" })).toBeTruthy();
  });

  it("keeps the category disclosure open when its filter is cleared from inside it", async () => {
    // The <details> followed `category.length`, so clearing the filter with
    // its own "All" button collapsed the panel under the reader's focus.
    setViewport(true);
    history.replaceState(null, "", "/?category=Microcontroller");
    renderApp();
    const summary = screen.getByText("Catalog category", { selector: "summary" });
    const disclosure = summary.closest("details")!;
    await waitFor(() => expect(disclosure.open).toBe(true));
    const allButton = within(disclosure).getAllByRole("button").find((button) => button.textContent?.startsWith("All"))!;
    allButton.focus();
    fireEvent.click(allButton);
    await waitFor(() => expect(within(disclosure).getAllByRole("button")[0].getAttribute("aria-pressed")).toBe("true"));
    expect(disclosure.open).toBe(true);
    expect(disclosure.contains(document.activeElement)).toBe(true);
    // The reader can still close it.
    fireEvent.click(summary);
    disclosure.open = false;
    fireEvent(disclosure, new Event("toggle"));
    expect(disclosure.open).toBe(false);
  });

  it("on a phone, keeps the filter panel open when a facet is cleared and returns focus when a choice closes it", async () => {
    // Clearing the category from inside the phone filter panel closed the
    // whole panel and dropped focus on <body>.
    setViewport(false);
    history.replaceState(null, "", "/?category=Microcontroller");
    renderApp();
    const toggle = screen.getByRole("button", { name: /^Filters/ });
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    const disclosure = screen.getByText("Catalog category", { selector: "summary" }).closest("details")!;
    await waitFor(() => expect(disclosure.open).toBe(true));
    const options = () => within(disclosure).getAllByRole("button");
    const allButton = options().find((button) => button.textContent?.startsWith("All"))!;
    allButton.focus();
    fireEvent.click(allButton);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(allButton);
    const choice = options().find((button) => !button.textContent?.startsWith("All"))!;
    choice.focus();
    fireEvent.click(choice);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });

  it("opens, and never closes, the selected board's details on Enter", () => {
    setViewport(false);
    renderApp();
    const search = screen.getByLabelText("Search boards");
    fireEvent.change(search, { target: { value: "sensor" } });
    fireEvent.keyDown(search, { key: "Enter" });
    expect(screen.getByRole("region", { name: "Sensor HAT details" })).toBeTruthy();
    fireEvent.keyDown(search, { key: "Enter" });
    expect(screen.getByRole("region", { name: "Sensor HAT details" })).toBeTruthy();
  });

  it("keeps the first screen free of filler text and duplicate controls", () => {
    // Regression: the catalog announced its result count visibly, labelled
    // rows "Board diagram", counted its own "reference picks", carried a
    // "Curation notes" card, and gave every row a Compare icon that the
    // board's More menu already offers.
    setViewport(true);
    renderApp();

    const status = screen
      .getAllByRole("status")
      .find((node) => node.textContent?.startsWith("Showing"));
    expect(status?.className).toContain("sr-only");
    expect(screen.queryByText("Board diagram")).toBeNull();
    expect(screen.queryByText(/reference picks/)).toBeNull();
    expect(screen.queryByText("Curation notes")).toBeNull();
    expect(screen.queryByText("Common boards")).toBeNull();
    expect(screen.queryByRole("link", { name: /^Compare Raspberry Pi/ })).toBeNull();
    // Active filters are marked by their pressed styling alone, not a dot.
    const active = screen.getAllByRole("button", { pressed: true, name: /^All/ })[0];
    expect(active.querySelector(".rounded-full.bg-cyan-300")).toBeNull();
  });

  it("says what the search box understands, and offers searches to try", () => {
    setViewport(true);
    renderApp();
    expect(screen.getByRole("textbox", { name: "Search boards" }).getAttribute("placeholder")).toBe(
      "Search boards, pins or interfaces…",
    );
    fireEvent.focus(screen.getByRole("textbox", { name: "Search boards" }));
    const tries = screen.getByRole("group", { name: "Searches to try" });
    fireEvent.click(within(tries).getByRole("button", { name: "I2C" }));
    expect(screen.getByRole("textbox", { name: "Search boards" })).toHaveProperty("value", "I2C");
    expect(screen.queryByRole("group", { name: "Searches to try" })).toBeNull();
  });

  it("puts the latest update above the list and drops it while searching", async () => {
    setViewport(true);
    renderApp();
    const update = screen.getByRole("link", { name: /See what changed/ });
    expect(update.getAttribute("href")).toBe("/updates");
    const list = document.querySelector(".ph-results")!;
    expect(update.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox", { name: "Search boards" }), { target: { value: "sensor" } });
    await waitFor(() => expect(screen.queryByRole("link", { name: /See what changed/ })).toBeNull());
  });
});

describe("PinHubApp list controls", () => {
  it("keeps Favorites and the sort above the list, with or without a search", async () => {
    setViewport(true);
    const { container } = renderApp();
    const tools = container.querySelector<HTMLElement>(".ph-bench-bar")!;
    const list = container.querySelector(".ph-results")!;
    const favorites = () => within(tools).getByRole("button", { name: /^Favorites/ });
    const sort = () => within(tools).getByRole("combobox", { name: "Sort boards" });
    expect(tools.parentElement!.contains(list)).toBe(true);
    expect(tools.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(favorites() && sort()).toBeTruthy();

    // The filter panel has an I2C token too, folded away.
    fireEvent.click(within(container.querySelector<HTMLElement>(".ph-queries")!).getByRole("button", { name: "I2C" }));
    expect((screen.getByLabelText("Search boards") as HTMLInputElement).value).toBe("I2C");
    await waitFor(() => expect(container.querySelector(".ph-queries")).toBeNull());
    expect(favorites() && sort()).toBeTruthy();
  });
});

describe("PinHubApp active filters", () => {
  it("lists them above the boards and adds only a count to the header", async () => {
    setViewport(true);
    history.replaceState(null, "", "/?category=Microcontroller&pinout=yes");
    const { container } = renderApp();
    const group = await screen.findByRole("group", { name: "Active filters" });
    expect(group.closest("section")!.id).toBe("board-results");
    const header = container.querySelector("[data-sticky-header]")!;
    expect(header.contains(group)).toBe(false);
    expect(within(header as HTMLElement).getByRole("button", { name: /^Filters\s*2$/ })).toBeTruthy();
    expect(group.textContent).toMatch(/^Active filters 2/);
    expect(within(group).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Reset",
      "Microcontroller",
      "In-app pin map",
    ]);
  });

  it("keeps focus on the bench as filters are removed", async () => {
    setViewport(true);
    history.replaceState(null, "", "/?category=Microcontroller&pinout=yes");
    renderApp();
    const pinMap = await screen.findByRole("button", { name: "Remove In-app pin map filter" });
    fireEvent.click(pinMap);
    expect(screen.getByRole("group", { name: "Active filters" }).textContent).toMatch(/^Active filters 1/);
    const category = screen.getByRole("button", { name: "Remove Microcontroller filter" });
    expect(document.activeElement).toBe(category);
    fireEvent.click(category);
    expect(screen.queryByRole("group", { name: "Active filters" })).toBeNull();
    expect(document.activeElement).toBe(
      within(screen.getByRole("group", { name: "Platform" })).getAllByRole("button")[0],
    );
  });
});

describe("the brand on the catalog", () => {
  it("starts the catalog over: search, filters, open panels, and selected board", async () => {
    setViewport(true);
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    history.replaceState(null, "", "/?q=filler&category=Microcontroller");
    renderApp();
    const search = screen.getByLabelText("Search boards") as HTMLInputElement;
    await screen.findByRole("group", { name: "Active filters" });
    expect(search.value).toBe("filler");
    fireEvent.click(screen.getByRole("button", { name: "Select Filler Board 1" }));

    const brand = within(screen.getByRole("heading", { level: 1, name: "PinHub" })).getByRole("link");
    expect(brand.getAttribute("href")).toBe("/");
    expect(fireEvent.click(brand)).toBe(false);

    expect(search.value).toBe("");
    expect(screen.queryByRole("group", { name: "Active filters" })).toBeNull();
    expect(screen.getByRole("heading", { level: 2, name: "Raspberry Pi 5" })).toBeTruthy();
    expect(location.pathname + location.search).toBe("/");
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
  });

  it("closes the board that is open on a phone", () => {
    setViewport(false);
    vi.stubGlobal("scrollTo", vi.fn());
    renderApp();
    fireEvent.click(screen.getByRole("button", { name: "Show Sensor HAT details" }));
    expect(screen.getByRole("region", { name: "Sensor HAT details" })).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "PinHub" }));
    expect(screen.queryByRole("region", { name: "Sensor HAT details" })).toBeNull();
  });

  it("leaves a click that asks for a new tab to the browser", () => {
    setViewport(true);
    renderApp();
    const search = screen.getByLabelText("Search boards") as HTMLInputElement;
    fireEvent.change(search, { target: { value: "sensor" } });
    fireEvent.click(screen.getByRole("link", { name: "PinHub" }), { ctrlKey: true });
    expect(search.value).toBe("sensor");
  });
});
