import { describe, expect, it } from "vitest";
import { catalogRestoreScript } from "@/lib/catalog-restore";
import { parseSelectedBoard, selectedBoardSearch } from "@/lib/selected-board";

const known = new Set(["raspberry-pi-5", "teensy-41"]);
const parse = (search: string) => parseSelectedBoard(new URLSearchParams(search), known);

describe("the selected board in the URL", () => {
  it("round-trips a board the catalog has", () => {
    expect(selectedBoardSearch("teensy-41")).toBe("board=teensy-41");
    expect(parse(selectedBoardSearch("teensy-41"))).toBe("teensy-41");
    expect(parse("q=teensy&board=teensy-41&vendor=PJRC")).toBe("teensy-41");
  });

  it("ignores boards it does not know, malformed ids, and repeats", () => {
    for (const search of ["", "board=", "board=not-a-board", "board=Teensy-41", "board=../teensy-41", "board=%3Cscript%3E",
      `board=${"a".repeat(5000)}`, "board=teensy-41&board=raspberry-pi-5"]) {
      expect(parse(search), search.slice(0, 40)).toBeNull();
    }
  });

  it("never writes an id that would not be read back", () => {
    for (const id of [null, "", "Not An Id", "<script>"]) expect(selectedBoardSearch(id)).toBe("");
  });

  it("holds the first paint for a restored board, as it does for a search", () => {
    expect(catalogRestoreScript).toContain('"board"');
  });
});
