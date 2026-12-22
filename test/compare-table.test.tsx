// @vitest-environment jsdom

import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Board } from "@/lib/boards";
import { CompareTable } from "@/components/CompareTable";
import { DiscoveryApp } from "@/components/DiscoveryApp";
import { summarizeBoard } from "@/lib/board-summary";
import { unknownBoards } from "@/lib/compare-params";
import { formatPrice, formatPriceDate, priceForBoard } from "@/lib/board-prices";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/compare" }));

beforeEach(() => { push.mockReset(); });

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
    highlights: [],
    warnings: [],
    sourceLinks: [
      { label: "Docs", url: "https://example.com", type: "Docs" },
    ],
    ...overrides,
  };
}

const boards = [
  board({ id: "a", name: "Board A", processor: "RP2350", logicLevel: "3.3 V" }),
  board({ id: "b", name: "Board B", processor: "ATmega328P", logicLevel: "5 V" }),
];

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("CompareTable", () => {
  it("deals every board's value into stacked cards for narrow screens", () => {
    render(<CompareTable boards={boards} />);

    // Both boards are named in the mobile roster, so neither is hidden past a
    // horizontal scroll edge.
    const roster = screen.getByRole("region", {
      name: "Boards in this comparison",
    });
    expect(within(roster).getByText("Comparing 2 boards")).toBeTruthy();
    expect(within(roster).getAllByRole("link", { name: "Board A" })).toHaveLength(1);
    expect(within(roster).getAllByRole("link", { name: "Board B" })).toHaveLength(1);

    // Each differing attribute becomes one card listing both values.
    const processorHeadings = screen.getAllByRole("heading", { name: "Processor" });
    const card = processorHeadings[0].closest("section") as HTMLElement;
    expect(within(card).getByText("RP2350")).toBeTruthy();
    expect(within(card).getByText("ATmega328P")).toBeTruthy();
    expect(within(card).getByText("Differs")).toBeTruthy();
  });

  it("keeps the desktop table, with a focusable scroll region", () => {
    render(<CompareTable boards={boards} />);

    const table = screen.getByRole("table");
    expect(within(table).getByRole("columnheader", { name: "Attribute" })).toBeTruthy();

    const region = screen.getByRole("region", {
      name: "Board comparison table, scrolls horizontally",
    });
    expect(region.getAttribute("tabindex")).toBe("0");
  });

  it("shows identical attributes on request in both layouts", () => {
    render(<CompareTable boards={boards} />);

    expect(screen.queryByRole("heading", { name: "Power" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show identical" }));

    expect(screen.getByRole("heading", { name: "Power" })).toBeTruthy();
    expect(screen.getAllByText("Same").length).toBeGreaterThan(0);
  });

  it("lists only attributes the catalog records", () => {
    render(<CompareTable boards={boards} />);
    fireEvent.click(screen.getByRole("button", { name: "Show identical" }));
    // No board record has these, so the rows could only ever say "not documented".
    for (const label of ["Flash", "RAM", "GPIO count"]) {
      expect(screen.queryByRole("rowheader", { name: label })).toBeNull();
    }
  });

  it("removes a board through the router and keeps the reader's place", () => {
    const three = [...boards, board({ id: "c", name: "Board C" })];
    const view = render(<CompareTable boards={three} />);
    fireEvent.click(screen.getByRole("button", { name: "Show identical" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Remove Board B from comparison" })[0]);
    expect(push).toHaveBeenCalledExactlyOnceWith("/compare?boards=a,c", { scroll: false });
    expect(document.activeElement?.getAttribute("role")).toBe("status");

    view.rerender(<CompareTable boards={[three[0], three[2]]} />);
    expect(screen.queryByRole("columnheader", { name: /Board B/ })).toBeNull();
    expect(screen.getByRole("button", { name: "Differences only" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Clear comparison" }));
    expect(push).toHaveBeenLastCalledWith("/compare");
  });

  it("opens the picker from its top when one board is left", () => {
    render(<CompareTable boards={boards} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Remove Board A from comparison" })[0]);
    expect(push).toHaveBeenCalledExactlyOnceWith("/compare?boards=b");
    // No one-board table flashes by on the way.
    expect(screen.getByRole("columnheader", { name: /Board A/ })).toBeTruthy();
  });

  it("reports clipboard failures instead of silently ignoring them", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    render(<CompareTable boards={boards} />);

    fireEvent.click(screen.getByRole("button", { name: "Share" }));

    expect(await screen.findByText("Share failed")).toBeTruthy();
  });

  it("shows dated exact-variant prices and missing data in desktop and mobile rows", () => {
    const price = priceForBoard("raspberry-pi-5")!;
    render(<CompareTable boards={[board({ id: "raspberry-pi-5", name: "Raspberry Pi 5" }), board({ id: "unpriced", name: "Unpriced board" })]} />);
    const desktopRow = screen.getByRole("rowheader", { name: "Reference price" }).closest("tr")!;
    const mobileRow = screen.getByRole("heading", { name: "Reference price" }).closest("section")!;
    for (const row of [desktopRow, mobileRow]) {
      expect(within(row).getByRole("link", { name: `${formatPrice(price)} at ${price.retailer} (opens in a new tab)` }).getAttribute("href")).toBe(price.url);
      expect(within(row).getByText(price.variant)).toBeTruthy();
      // The visible label is relative ("3 min ago") or a date depending on the
      // check's age, so assert the exact check time it is anchored to.
      const time = row.querySelector(`time[datetime="${price.checkedAt}"]`);
      expect([formatPriceDate(price.checkedAt), "just now"]).toContain(time?.textContent?.replace(/^\d+ (min|hr) ago$/, "just now"));
      expect(within(row).getByText("No price recorded")).toBeTruthy();
      expect(within(row).queryByText(/in stock/i)).toBeNull();
    }
  });
});

describe("the comparison picker", () => {
  it("counts one wiring caution in the singular", () => {
    const catalog = [
      board({ id: "one", name: "One", warnings: ["Verify."] }),
      board({ id: "two", name: "Two", warnings: ["Verify.", "Again."] }),
    ].map(summarizeBoard);
    render(<DiscoveryApp catalog={catalog} />);
    expect(screen.getByText("1 wiring caution")).toBeTruthy();
    expect(screen.getByText("2 wiring cautions")).toBeTruthy();
  });

  it("names the boards a link asked for that PinHub does not have", () => {
    const known = new Set(["one"]);
    expect(unknownBoards(["one"], known)).toBeUndefined();
    const catalog = [board({ id: "one", name: "One" })].map(summarizeBoard);
    const view = render(<DiscoveryApp catalog={catalog} initialCompareIds={["one"]} unknownBoards={unknownBoards(["one", "nope-board"], known)} />);
    expect(screen.getByText(/1 board in this link isn’t in PinHub/).textContent).toContain("nope-board");
    // Text that is not shaped like a board id is counted, never repeated.
    view.rerender(<DiscoveryApp catalog={catalog} unknownBoards={unknownBoards(["nope-board", "Call 555 now!"], known)} />);
    const notice = screen.getByText(/2 boards in this link aren’t in PinHub/).textContent;
    expect(notice).toContain("nope-board");
    expect(notice).not.toContain("555");
  });
});
