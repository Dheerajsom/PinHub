// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderSearch } from "@/components/header/HeaderSearch";
import { boardIndex } from "@/lib/board-index";
import {
  loadBoardNames,
  maxBoardIndexBytes,
  parseBoardNames,
  resetBoardNamesCache,
} from "@/lib/board-index-client";
import { maxCatalogQueryLength } from "@/lib/catalog-state";

const payload = JSON.stringify({ count: 0, boards: boardIndex() });
const fetcher = vi.fn(async (): Promise<Response> => new Response(payload));

beforeEach(() => {
  fetcher.mockReset().mockImplementation(async () => new Response(payload));
  vi.stubGlobal("fetch", fetcher);
  resetBoardNamesCache();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const field = () => screen.getByRole("combobox", { name: "Find a board" }) as HTMLInputElement;
function type(value: string) {
  fireEvent.focus(field());
  fireEvent.change(field(), { target: { value } });
}
/** Records where a click would have gone, since jsdom does not navigate. */
function followed() {
  const hrefs: string[] = [];
  document.addEventListener("click", (event) => {
    const link = (event.target as HTMLElement).closest("a");
    if (link) hrefs.push(link.getAttribute("href")!);
    event.preventDefault();
  }, { capture: true, once: true });
  return hrefs;
}

describe("HeaderSearch away from the catalog", () => {
  it("fetches the board names on first use, once, and not before", async () => {
    const view = render(<HeaderSearch />);
    expect(field().placeholder).toBe("Search boards, pins or interfaces…");
    expect(fetcher).not.toHaveBeenCalled();
    type("pico");
    await screen.findAllByRole("option");
    view.unmount();
    render(<HeaderSearch />);
    type("nano");
    await screen.findAllByRole("option");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("offers searches to try until something is typed", () => {
    render(<HeaderSearch />);
    expect(screen.queryByRole("group", { name: "Searches to try" })).toBeNull();
    fireEvent.focus(field());
    const tries = screen.getByRole("group", { name: "Searches to try" });
    expect(within(tries).getByRole("link", { name: "rpi5 uart" }).getAttribute("href")).toBe("/?q=rpi5+uart");
    type("pico");
    expect(screen.queryByRole("group", { name: "Searches to try" })).toBeNull();
  });

  it("links each suggestion to its board page and opens the highlighted one on Enter", async () => {
    render(<HeaderSearch />);
    type("raspberry pi 5");
    const [first] = await screen.findAllByRole("option");
    expect(first.getAttribute("href")).toBe("/boards/raspberry-pi-5");
    expect(first.getAttribute("aria-selected")).toBe("true");
    expect(field().getAttribute("aria-expanded")).toBe("true");
    expect(field().getAttribute("aria-activedescendant")).toBe(first.id);

    const hrefs = followed();
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(hrefs).toEqual(["/boards/raspberry-pi-5"]);
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field().value).toBe("");
  });

  it("walks the suggestions with the arrow keys", async () => {
    render(<HeaderSearch />);
    type("nano");
    const options = await screen.findAllByRole("option");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(options[1].getAttribute("aria-selected")).toBe("true");
    const hrefs = followed();
    fireEvent.keyDown(field(), { key: "Enter" });
    expect(hrefs).toEqual([options[1].getAttribute("href")]);
  });

  it("suggests the board of a pin query", async () => {
    render(<HeaderSearch />);
    type("rpi5 spi");
    const [first] = await screen.findAllByRole("option");
    expect(first.getAttribute("href")).toBe("/boards/raspberry-pi-5");
  });

  it("sends a query that names no board to the catalog instead of a random match", async () => {
    render(<HeaderSearch />);
    type("strap pins");
    await screen.findByText("No board is named “strap pins”.");
    expect(screen.queryAllByRole("option")).toEqual([]);
    const hrefs = followed();
    fireEvent.submit(screen.getByRole("search"));
    expect(hrefs).toEqual(["/?q=strap+pins"]);
  });

  it("still reaches the catalog when the names cannot load, and tries again next time", async () => {
    fetcher.mockImplementationOnce(async () => new Response("", { status: 503 }));
    render(<HeaderSearch />);
    type("pico");
    await screen.findByText("Board suggestions could not load.");
    expect(screen.getByRole("link", { name: /Search the full catalog/ }).getAttribute("href")).toBe("/?q=pico");
    type("pico w");
    expect((await screen.findAllByRole("option")).length).toBeGreaterThan(0);
  });

  it("closes on Escape and on a click outside, and keeps the query after the click", async () => {
    render(<div><HeaderSearch /><p>Page</p></div>);
    type("pico");
    await screen.findAllByRole("option");
    fireEvent.pointerDown(screen.getByText("Page"));
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field().value).toBe("pico");
    expect(field().getAttribute("aria-expanded")).toBe("false");
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(screen.getByRole("listbox")).toBeTruthy();
    fireEvent.keyDown(field(), { key: "Escape" });
    expect(screen.queryByRole("listbox")).toBeNull();
    expect(field().value).toBe("");
  });

  it("opens from the / key, bounds the query, and falls back to a plain form", () => {
    render(<HeaderSearch />);
    fireEvent.keyDown(document.body, { key: "/" });
    expect(document.activeElement).toBe(field());
    type("x".repeat(maxCatalogQueryLength + 50));
    expect(field().value).toHaveLength(maxCatalogQueryLength);
    // Submitted before the page is interactive, it still reaches the catalog.
    expect(screen.getByRole("search").getAttribute("action")).toBe("/");
    expect(field().name).toBe("q");
  });

  it("says who makes each board and what chip it carries", async () => {
    render(<HeaderSearch />);
    type("arduino uno rev3");
    const [first] = await screen.findAllByRole("option");
    expect(within(first).getByText("Arduino UNO Rev3")).toBeTruthy();
    expect(first.textContent).toMatch(/Arduino, .*ATmega328P/);
  });
});

describe("the header's board index", () => {
  it("drops malformed boards and refuses a payload that is not an index", () => {
    const good = { id: "a-board", name: "A", vendor: "V", processor: "P", extra: 1 };
    expect(parseBoardNames({
      boards: [good, null, { ...good, id: "../evil" }, { ...good, name: "" }, { ...good, vendor: "v".repeat(201) }, { ...good, processor: 5 }],
    })).toEqual([{ id: "a-board", name: "A", vendor: "V", processor: "P" }]);
    expect(() => parseBoardNames({ boards: "no" })).toThrow();
    expect(() => parseBoardNames(null)).toThrow();
  });

  it("keeps every board in today's catalog within the limits", async () => {
    expect(parseBoardNames(JSON.parse(payload))).toHaveLength(boardIndex().length);
    expect(payload.length).toBeLessThan(maxBoardIndexBytes / 2);
  });

  it("refuses an oversized response", async () => {
    const huge = vi.fn(async () => new Response("x".repeat(maxBoardIndexBytes + 1)));
    await expect(loadBoardNames(huge as unknown as typeof fetch)).rejects.toThrow(/too large/);
    await waitFor(() => expect(huge).toHaveBeenCalledTimes(1));
  });
});
