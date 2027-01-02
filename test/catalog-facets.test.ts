import { describe, expect, it } from "vitest";
import { boards } from "@/lib/boards";
import { createBoardSearchIndex, matchBoardSearchEntry, tokenizeQuery } from "@/lib/board-search";
import { summarizeBoard } from "@/lib/board-summary";
import { createFacetCounter } from "@/lib/catalog-facets";
import { defaultCatalogState, matchesCatalogFilters, type CatalogState } from "@/lib/catalog-state";
import { pinBoardQuery } from "@/lib/pin-match";

const entries = createBoardSearchIndex(boards.map(summarizeBoard));
const none = new Set<string>();

/** What the list shows for a state, found the slow way. */
function listed(state: CatalogState, favorites: ReadonlySet<string> = none) {
  const tokens = tokenizeQuery(pinBoardQuery(state.query));
  return entries.filter((entry) => matchesCatalogFilters(entry.board, state, favorites) && matchBoardSearchEntry(entry, tokens)).length;
}

describe("createFacetCounter", () => {
  const platforms = [...new Set(entries.map((entry) => entry.board.discovery.computeClass))];

  it.each([
    ["nothing", {}],
    ["a search", { query: "pico" }],
    ["a search and another filter", { query: "esp32", vendor: ["Espressif"] }],
    ["a platform already chosen", { query: "pi", platform: ["Linux SBC"] }],
  ] satisfies [string, Partial<CatalogState>][])("counts what each tab would list, with %s", (_, patch) => {
    const state = { ...defaultCatalogState, ...patch };
    const counts = createFacetCounter(entries, state, none)("platform");
    expect(counts.total).toBe(listed({ ...state, platform: [] }));
    for (const platform of platforms) {
      expect(counts.of(platform), platform).toBe(listed({ ...state, platform: [platform] }));
    }
  });

  it("counts boards with several interfaces once each, and nothing for an unknown value", () => {
    const state = { ...defaultCatalogState, query: "feather" };
    const counts = createFacetCounter(entries, state, none)("interface");
    for (const item of ["I2C", "SPI", "CAN"]) expect(counts.of(item)).toBe(listed({ ...state, interface: [item] }));
    expect(counts.of("Telepathy")).toBe(0);
  });

  it("follows favorites and the yes, no, or either filters", () => {
    const favorites = new Set([entries[0].board.id, entries[1].board.id]);
    const state = { ...defaultCatalogState, favoritesOnly: true };
    const countsFor = createFacetCounter(entries, state, favorites);
    expect(countsFor("platform").total).toBe(2);
    const wireless = countsFor("wirelessCapability");
    expect(wireless.total).toBe(2);
    expect(wireless.of("has") + wireless.of("none")).toBe(2);
  });
});
