// @vitest-environment jsdom

import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { boards, type Board } from "@/lib/boards";
import { summarizeBoard } from "@/lib/board-summary";
import { BoardDetailPanel } from "@/components/BoardDetailPanel";
import { sharedPinNotes } from "@/lib/pin-reference";
import { setPinoutTab } from "@/lib/pinout-tab";
import { dynamicPinout } from "@/components/board-visual/dynamic-view";

function catalogBoard(id: string): Board {
  const found = boards.find((item) => item.id === id);
  if (!found) throw new Error(`${id} missing from the catalog`);
  return found;
}

function renderPanel(board: Board) {
  return render(
    <BoardDetailPanel
      expectedBoard={summarizeBoard(board)}
      detailState={{ status: "ready", board }}
      onRetry={() => {}}
      onBackToResults={() => {}}
    />,
  );
}

beforeAll(async () => {
  // The Dynamic drawing loads apart from the page (test/split-views.test.tsx covers the wait).
  await dynamicPinout.preload();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});

afterEach(cleanup);

describe("BoardDetailPanel header card", () => {
  it("keeps late hardware warnings visible and provides section headings", () => {
    const board = catalogBoard("milkv-duo-s-v12");
    renderPanel(board);
    const cautions = screen.getByRole("region", { name: "Before you wire" });
    for (const warning of board.warnings) expect(within(cautions).getByText(warning)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Interfaces" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Source references" })).toBeTruthy();
  });
  it("links to the board page and, separately, to the planner", () => {
    const board = catalogBoard("raspberry-pi-pico");
    renderPanel(board);

    const page = screen.getByRole("link", { name: /Board page/ });
    expect(page.getAttribute("href")).toBe("/boards/raspberry-pi-pico");
    const plan = screen.getByRole("link", { name: /Plan pins/ });
    expect(plan.getAttribute("href")).toBe("/planner?board=raspberry-pi-pico");
    expect(plan.getAttribute("target")).toBeNull();
  });

  it("offers no planner link for a board without a pin map", () => {
    const board = boards.find((item) => !item.pinout);
    if (!board) return;
    renderPanel(board);
    expect(screen.getByRole("link", { name: /Board page/ })).toBeTruthy();
    expect(screen.queryByRole("link", { name: /Plan pins/ })).toBeNull();
  });

  it("names the board once and keeps the specs, without eyebrow or duplicate lines", () => {
    // Regression: the card repeated itself — a "Selected board" eyebrow, a
    // category chip, a vendor / family line, and Collection + Compare buttons
    // that duplicated the More menu and the catalog row.
    const board = catalogBoard("raspberry-pi-5");
    const { container } = renderPanel(board);
    const card = container.querySelector("section")!;

    expect(card.textContent).not.toMatch(/Selected board/i);
    expect(card.textContent).not.toContain(`${board.vendor} / ${board.family}`);
    expect(screen.getAllByRole("heading", { name: board.name })).toHaveLength(1);
    for (const label of ["Processor", "Logic", "Power", "Format"]) {
      expect(within(container).getAllByText(label, { selector: "dt" })).toHaveLength(1);
    }
    expect(screen.queryByRole("button", { name: "Collection" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Compare" })).toBeNull();
    expect(screen.getByRole("button", { name: "More board actions" })).toBeTruthy();
  });

  it("states each caution and pin note once", () => {
    // Regression: a "Revision notes" list repeated cautions and pin notes that
    // the same panel already showed, on 73 boards.
    const board = catalogBoard("esp32-devkitc");
    const { container } = renderPanel(board);
    container.querySelector(".pin-print-reference")?.remove();
    const items = [...container.querySelectorAll("li")].map((item) => item.textContent);
    for (const text of new Set([...board.warnings, ...board.pinout!.notes])) {
      expect(items.filter((item) => item === text), text).toHaveLength(1);
    }
  });

  it("is not shown while the board details are still loading", () => {
    const board = catalogBoard("raspberry-pi-pico");
    render(
      <BoardDetailPanel
        expectedBoard={summarizeBoard(board)}
        detailState={{ status: "loading", board: null, id: board.id }}
        onRetry={() => {}}
        onBackToResults={() => {}}
      />,
    );
    expect(screen.queryByRole("link", { name: /Board page/ })).toBeNull();
  });
});

describe("notes several pins share", () => {
  afterEach(() => act(() => setPinoutTab("static")));

  it("follow the cautions, come before the pins, and are written once", () => {
    const esp = catalogBoard("esp32-devkitc");
    renderPanel(esp);
    const key = screen.getByRole("region", { name: "Notes on several pins" });
    for (const text of sharedPinNotes(esp.pinout!, esp.pinFunctions?.flagNotes).keys()) {
      expect(within(key).getAllByText(text)).toHaveLength(1);
    }
    const follows = (first: Element, second: Element) =>
      Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
    expect(follows(screen.getByRole("region", { name: "Before you wire" }), key)).toBe(true);
    expect(follows(key, screen.getByRole("list", { name: "Cautions for VP" }))).toBe(true);
  });

  it("leave with the Static map, whose pins point to them", () => {
    renderPanel(catalogBoard("esp32-devkitc"));
    act(() => setPinoutTab("dynamic"));
    expect(screen.queryByRole("region", { name: "Notes on several pins" })).toBeNull();
  });
});
