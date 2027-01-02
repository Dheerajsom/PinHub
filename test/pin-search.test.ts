import { describe, expect, it } from "vitest";
import { boards } from "@/lib/boards";
import { summarizeBoard } from "@/lib/board-summary";
import { createBoardSearchIndex } from "@/lib/board-search";
import { createFacetCounter } from "@/lib/catalog-facets";
import { defaultCatalogState } from "@/lib/catalog-state";
import { pinsForKeys } from "@/lib/pin-keys";
import { lookupPins, searchPins } from "@/lib/pin-lookup";
import { createPinIndex } from "@/lib/server/pin-index";

const search = createBoardSearchIndex(boards.map(summarizeBoard));
const index = createPinIndex();
const answer = (query: string) => [...searchPins(query, search, index).values()];

describe("searchPins", () => {
  // Regression: the list matched only the board words, so "esp32 gpio27" chose an
  // ESP32-C3 with no GPIO27 and "gpio14" listed 8 of the boards that have it.
  it.each([
    ["esp32 gpio27", "esp32-devkitc"],
    ["gpio14", "raspberry-pi-5"],
    ["pico sda", "raspberry-pi-pico"],
    ["rpi5 spi", "raspberry-pi-5"],
    ["esp32 adc", "esp32-devkitc"],
  ])("finds every board with the pin for %j, the best first", (query, first) => {
    const found = answer(query);
    const looked = lookupPins(query, search, index, 512).boards;
    expect(found.map((board) => board.id)).toEqual(looked.map((board) => board.id));
    expect(found[0].id).toBe(first);
    expect(found.every((board) => board.pinCount > 0)).toBe(true);
    expect(found.map((board) => board.rank)).toEqual(found.map((_, rank) => rank));
  });

  it("lists every board that records GPIO14, and no ESP32 without GPIO27", () => {
    const having = index.filter((board) => board.pins.some((pin) =>
      [pin.label, ...(pin.aliases ?? [])].some((name) => name.toUpperCase() === "GPIO14"))).map((board) => board.id);
    expect(answer("gpio14").map((board) => board.id).sort()).toEqual(having.sort());
    expect(answer("esp32 gpio27").map((board) => board.id)).not.toContain("esp32-c3-devkitc-02");
  });

  it("keeps a board named by the whole search, though a pin has that label too", () => {
    expect(answer("arty a7").map((board) => board.id)).toEqual(["digilent-arty-a7", "digilent-arty-s7-50"]);
    expect(answer("d1")[0].id).toBe("lolin-d1-mini");
  });

  it("finds nothing when no pin matches, so the board results stand", () => {
    expect(answer("esp32 gpio99")).toEqual([]);
    expect(answer("not-a-board sda")).toEqual([]);
  });

  it("counts filters over the boards it found", () => {
    const found = searchPins("gpio14", search, index);
    const counts = createFacetCounter(search, { ...defaultCatalogState, query: "gpio14" }, new Set(), found)("platform");
    const platforms = [...new Set(search.map((entry) => entry.board.discovery.computeClass))];
    expect(counts.total).toBe(found.size);
    expect(platforms.reduce((sum, platform) => sum + counts.of(platform), 0)).toBe(found.size);
  });
});

describe("pinsForKeys", () => {
  it("resolves every key in the pin index to the pin it names", () => {
    for (const { id, pins } of index) {
      const pinout = boards.find((board) => board.id === id)!.pinout!;
      for (const pin of pins) {
        const [found] = pinsForKeys(pinout, [pin.key]);
        expect({ label: found?.label, position: found?.position }, `${id} ${pin.key}`).toEqual({ label: pin.label, position: pin.position });
      }
    }
  });

  it("ignores keys the board does not have", () => {
    const pinout = boards.find((board) => board.pinout)!.pinout!;
    expect(pinsForKeys(pinout, ["g99:0", "e:9999", "pL:9999", "nonsense"]).size).toBe(0);
  });
});
