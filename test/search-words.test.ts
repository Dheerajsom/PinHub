import { describe, expect, it } from "vitest";
import { boards } from "@/lib/boards";
import { statedFiveVoltTolerance } from "@/lib/board-utilities";
import { summarizeBoard } from "@/lib/board-summary";
import { createBoardNameIndex, createBoardSearchIndex, matchBoardSearchEntry, type BoardSearchEntry } from "@/lib/board-search";
import { createFacetCounter } from "@/lib/catalog-facets";
import { defaultCatalogState } from "@/lib/catalog-state";
import { respellQuery, searchTokens } from "@/lib/search-words";

const index = createBoardSearchIndex(boards.map(summarizeBoard));
const names = createBoardNameIndex(boards);

function found(query: string, entries: readonly BoardSearchEntry<{ id: string; name: string }>[] = index): string[] {
  const tokens = searchTokens(query, entries);
  return entries
    .flatMap((entry) => {
      const match = matchBoardSearchEntry(entry, tokens);
      return match ? [{ id: entry.board.id, name: entry.board.name, score: match.score }] : [];
    })
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .map((hit) => hit.id);
}
const boardOf = (id: string) => index.find((entry) => entry.board.id === id)!.board;
const wireless = (id: string) => boardOf(id).discovery.wireless;

describe("the word pinout", () => {
  // Regression: "pinout" had to appear in the record, so "raspberry pi pinout"
  // listed six boards by other makers and no Raspberry Pi.
  it.each([
    ["raspberry pi pinout", "raspberry pi"],
    ["Raspberry Pi 5 pinout", "raspberry pi 5"],
    ["pinout arduino nano", "arduino nano"],
    ["arduino nano pinouts", "arduino nano"],
    ["esp32 pinout diagram", "esp32"],
    ["esp32 pin diagram", "esp32"],
    ["pico pin out", "pico"],
    ["pico pin map", "pico"],
  ])("answers %j as it answers %j", (query, plain) => {
    expect(found(plain).length).toBeGreaterThan(0);
    expect(found(query)).toEqual(found(plain));
  });

  it("does not empty the list while the word is being typed", () => {
    for (const query of ["raspberry pi pino", "raspberry pi pinou"]) expect(found(query)).toEqual(found("raspberry pi"));
  });

  it("still searches for the word when it is all there is", () => {
    expect(searchTokens("pinout", index)).toEqual(["pinout"]);
    expect(searchTokens("pin map", index)).toEqual(["pin", "map"]);
  });

  it("suggests the board in the header too", () => {
    expect(found("raspberry pi 5 pinout", names)[0]).toBe("raspberry-pi-5");
  });
});

describe("leaving something out", () => {
  // Regression: the "no" of "no wifi" was read as "not 5 V tolerant", so this
  // listed eight Wi-Fi boards that are not 5 V tolerant.
  it.each(["5V tolerant no wifi", "no wifi 5V tolerant", "5 V tolerant without Wi-Fi", "5v tolerant -wifi", "5V tolerant non-wifi", "5V tolerant not wifi"])(
    "answers %j with 5 V tolerant boards that have no Wi-Fi",
    (query) => {
      const expected = boards.filter((board) => statedFiveVoltTolerance(board) === "some" && !wireless(board.id).includes("Wi-Fi"));
      expect(expected.length).toBeGreaterThan(0);
      expect(found(query).sort()).toEqual(expected.map((board) => board.id).sort());
    },
  );

  it.each(["not 5V tolerant no wifi", "no wifi not 5V tolerant"])("keeps both denials in %j apart", (query) => {
    const ids = found(query);
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(statedFiveVoltTolerance(boards.find((board) => board.id === id)!), id).toBe("not");
      expect(wireless(id), id).not.toContain("Wi-Fi");
    }
  });

  it("never answers a 5 V tolerant search with a board that is not", () => {
    for (const query of ["5V tolerant no soldering", "5V tolerant no", "5V tolerant without headers", "5V tolerant no wi"]) {
      for (const id of found(query)) expect(statedFiveVoltTolerance(boards.find((board) => board.id === id)!), `${query}: ${id}`).toBe("some");
    }
  });

  it("works without a voltage claim", () => {
    const ids = found("arduino no wifi");
    expect(ids).toContain("arduino-uno-rev3");
    for (const id of ids) expect(wireless(id), id).not.toContain("Wi-Fi");
    for (const id of found("esp32 no wifi or bluetooth")) expect(wireless(id), id).toEqual(expect.not.arrayContaining(["Wi-Fi", "Bluetooth"]));
    for (const id of found("no wireless")) expect(wireless(id), id).toEqual([]);
    for (const id of found("arduino no ble")) expect(wireless(id), id).not.toContain("Bluetooth");
  });

  it("searches for the words when no board states the thing", () => {
    // Cautions say "not recommended"; no board is catalogued as recommended.
    expect(found("not recommended").length).toBeLessThan(10);
    // One board is tagged "secure boot".
    expect(searchTokens("no boot", index)).toEqual(["no", "boot"]);
  });

  it("gives no header suggestions, whose names cannot say what a board lacks", () => {
    expect(found("arduino no wifi", names)).toEqual([]);
  });
});

describe("spellings of one thing", () => {
  it.each([
    [["wifi", "Wi-Fi", "wi fi", "WiFi"], (id: string) => wireless(id).includes("Wi-Fi")],
    [["riscv", "RISC-V", "risc v"], (id: string) => /risc-?v/i.test(boardOf(id).processor)],
    [["canbus", "can bus", "CAN-bus"], (id: string) => boardOf(id).interfaces.includes("CAN")],
  ] as const)("finds the same boards for %j", (spellings, has) => {
    const [first, ...others] = spellings.map((query) => found(query).sort());
    for (const other of others) expect(other).toEqual(first);
    const recorded = index.map((entry) => entry.board.id).filter(has);
    expect(recorded.length).toBeGreaterThan(5);
    expect(first).toEqual(expect.arrayContaining(recorded));
  });

  it("does not find Pico in Pi-compatible", () => {
    const ids = found("Raspberry Pi Pico");
    expect(ids[0]).toBe("raspberry-pi-pico");
    expect(ids).not.toContain("libre-computer-le-potato");
  });

  it("does not find sbc inside usb-c", () => {
    const usbC = index.find((entry) => /usb-c/i.test(entry.text) && !entry.text.includes("sbc"))!;
    expect(matchBoardSearchEntry(usbC, ["usbc"])).not.toBeNull();
    expect(matchBoardSearchEntry(usbC, ["sbc"])).toBeNull();
  });
});

describe("respellQuery", () => {
  it.each([
    ["ardiuno", "arduino"],
    ["raspbery pi", "raspberry pi"],
    ["rasberry pi 5", "raspberry pi 5"],
    ["Adruino nano", "arduino nano"],
    ["nucelo", "nucleo"],
    ["fether sda", "feather sda"],
  ])("reads %j as %j and says so", (query, read) => {
    const result = respellQuery(query, index);
    expect(result.query.toLowerCase()).toBe(read);
    expect(result.changes).toHaveLength(1);
    expect(found(result.query).length).toBeGreaterThan(0);
  });

  it("never changes a part number, a short word, or a word some board matches", () => {
    for (const query of ["rp2060", "esp8267", "stm32f999", "atmega999p", "pcio", "arduino uno", "tolerant", "strap pins", "without", "5V tolerant no wifi"]) {
      expect(respellQuery(query, index), query).toEqual({ query, changes: [] });
    }
  });

  it("leaves words that are not in the catalog alone", () => {
    for (const query of ["weather", "soldering", "pimoroni", "olimex", "lilygo", "sipeed", "robots", "thermal", "robotics"]) {
      expect(respellQuery(query, index).changes, query).toEqual([]);
    }
  });

  it("stays small for a pasted wall of text", () => {
    const query = "ardiuno ".repeat(5000);
    const result = respellQuery(query, index);
    expect(result.changes.length).toBeLessThanOrEqual(1);
    expect(result.query.length).toBeLessThanOrEqual(256);
  });
});

it("counts filters over the boards these searches list", () => {
  for (const query of ["raspberry pi pinout", "5V tolerant no wifi", "wifi", "arduino no wifi"]) {
    expect(createFacetCounter(index, { ...defaultCatalogState, query }, new Set())("platform").total, query).toBe(found(query).length);
  }
});
