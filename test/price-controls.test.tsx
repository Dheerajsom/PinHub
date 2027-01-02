// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { HeaderSearch } from "@/components/header/HeaderSearch";
import { PricesApp } from "@/components/PricesApp";
import { flushUrl } from "@/lib/url-writer";
import { boardPrices, stockValidForMs, priceFreshForMs, priceStaleAfterMs } from "@/lib/board-prices";

// Keep the router snapshot behind history to reproduce fast consecutive actions.
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("category=SBC"),
}));

afterEach(() => { cleanup(); history.replaceState(null, "", "/"); });

it("preserves reset, sorting, and search when router rendering lags behind input", () => {
  history.replaceState(null, "", "/prices?category=SBC");
  render(<PricesApp header={<HeaderSearch />} listings={[]} now={Date.now()} />);
  fireEvent.click(screen.getAllByRole("button", { name: "Show all boards" })[0]);
  fireEvent.change(screen.getByRole("combobox", { name: "Sort by" }), { target: { value: "price-asc" } });
  expect(location.search).toBe("?sort=price-asc");
  fireEvent.change(screen.getByRole("textbox", { name: "Search board prices" }), { target: { value: "N8R8" } });
  // The address bar waits for a pause in typing; the page does not.
  expect(location.search).toBe("?sort=price-asc");
  expect((screen.getByRole("textbox", { name: "Search board prices" }) as HTMLInputElement).value).toBe("N8R8");
  expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("price-asc");
  act(() => flushUrl());
  expect(location.search).toBe("?q=N8R8&sort=price-asc");
  fireEvent.click(screen.getByRole("checkbox", { name: "In stock at recent check" }));
  expect(location.search).toBe("?q=N8R8&sort=price-asc&stock=in");
});

const price = { ...boardPrices[0], amount: 13000, stock: "in-stock" as const, checkedAt: "2026-09-02T14:00:00Z", name: "Raspberry Pi 5", vendor: "Raspberry Pi", category: "SBC" };
const checked = Date.parse(price.checkedAt);

it("keeps board-scoped search explicit and removes only the board constraint", () => {
  history.replaceState(null, "", `/prices?board=${price.boardId}&q=4+GB&category=SBC&sort=price-asc&stock=in`);
  render(<PricesApp header={<HeaderSearch />} listings={[price]} now={checked} />);
  expect(screen.getByText(/Search is limited to this board/)).toBeTruthy();
  fireEvent.change(screen.getByRole("textbox", { name: "Search board prices" }), { target: { value: "Adafruit" } });
  expect(new URLSearchParams(location.search).get("board")).toBe(price.boardId);
  fireEvent.click(screen.getByRole("button", { name: "Remove board filter: Raspberry Pi 5" }));
  expect(location.search).toBe("?q=Adafruit&category=SBC&sort=price-asc&stock=in");
  expect(screen.queryByText(/Search is limited/)).toBeNull();
});

it("lets users dismiss an unknown board and restores controls on Back/Forward events", () => {
  history.replaceState(null, "", "/prices?board=missing");
  render(<PricesApp header={<HeaderSearch />} listings={[price]} now={checked} />);
  fireEvent.click(screen.getByRole("button", { name: "Remove board filter: missing" }));
  expect(screen.getByRole("status").textContent).toContain("1 of 1");
  act(() => {
    history.replaceState(null, "", "/prices?q=restored&category=SBC&sort=name&stock=in");
    window.dispatchEvent(new PopStateEvent("popstate"));
  });
  expect((screen.getByRole("textbox", { name: "Search board prices" }) as HTMLInputElement).value).toBe("restored");
  expect((screen.getByRole("combobox") as HTMLSelectElement).value).toBe("name");
  expect((screen.getByRole("checkbox") as HTMLInputElement).checked).toBe(true);
});

it.each([
  [stockValidForMs, "Recent check"],
  [priceFreshForMs + 1, "Older check"],
  [priceStaleAfterMs + 1, "Needs new check"],
])("retains reference amounts but expires stock at age %i", (elapsed, label) => {
  history.replaceState(null, "", "/prices");
  render(<PricesApp header={<HeaderSearch />} listings={[price]} now={checked + Number(elapsed)} />);
  expect(screen.getByText("$130.00")).toBeTruthy();
  expect(screen.getByText(String(label))).toBeTruthy();
  expect(screen.getByText("Check with seller")).toBeTruthy();
  fireEvent.click(screen.getByRole("checkbox"));
  expect(screen.getByRole("status").textContent).toContain("0 of 1");
});

it("rechecks freshness while the page remains open", () => {
  vi.useFakeTimers();
  try {
    history.replaceState(null, "", "/prices");
    vi.setSystemTime(checked + priceFreshForMs - 1);
    render(<PricesApp header={<HeaderSearch />} listings={[price]} now={checked + priceFreshForMs - 1} />);
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByText("Older check")).toBeTruthy();
  } finally { cleanup(); vi.useRealTimers(); }
});

it("opens the price notes from the header link and from a #price-notes URL", () => {
  // The link landed on a closed disclosure, so the notes it promised stayed hidden.
  render(<PricesApp header={<HeaderSearch />} listings={[price]} now={checked} />);
  const notes = document.getElementById("price-notes") as HTMLDetailsElement;
  expect(notes.open).toBe(false);
  fireEvent.click(screen.getByRole("link", { name: /Hourly checks|Reference prices/ }));
  expect(notes.open).toBe(true);
  cleanup();
  history.replaceState(null, "", "/prices#price-notes");
  render(<PricesApp header={<HeaderSearch />} listings={[price]} now={checked} />);
  expect((document.getElementById("price-notes") as HTMLDetailsElement).open).toBe(true);
});

it("shows stock with the shared indicator, on the page's own clock", () => {
  // The stock column used bare text, without the LED indicator the board
  // pages and compare table use.
  const { container } = render(<PricesApp header={<HeaderSearch />} listings={[price]} now={checked + 60_000} />);
  const status = container.querySelector(".ph-stock");
  expect(status?.getAttribute("data-tone")).toBe("in-stock");
  expect(status?.textContent).toBe("In stock at check");
});

it("has one search, and offers the pin maps when no price matches it", () => {
  history.replaceState(null, "", "/prices?q=lattice");
  render(<PricesApp header={<HeaderSearch />} listings={[price]} now={checked} />);
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  expect(screen.queryByRole("searchbox")).toBeNull();
  const offer = screen.getByRole("link", { name: "Search pin maps for “lattice”" });
  expect(offer.getAttribute("href")).toBe("/?q=lattice");
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(screen.queryByRole("heading", { name: "No matching listings" })).toBeNull();
});
