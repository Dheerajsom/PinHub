import { describe, expect, it } from "vitest";
import { boardPinSnippet, fiveVoltCaution, fiveVoltLimits, revisionNotesFor, statedFiveVoltTolerance } from "@/lib/board-utilities";
import { boards } from "@/lib/boards";
import type { Board } from "@/lib/boards";

const board: Board = {
  id: "test-board",
  name: "Test Board",
  vendor: "Vendor",
  category: "Microcontroller",
  family: "Test",
  processor: "MCU",
  logicLevel: "3.3 V",
  power: "USB",
  formFactor: "Breadboard",
  description: "Test",
  tags: [],
  interfaces: ["I2C", "GPIO"],
  highlights: [],
  warnings: ["Revision B changes the LED pin."],
  sourceLinks: [{ label: "Docs", url: "https://example.com/docs", type: "Docs" }],
  pinout: {
    connector: "Header",
    layout: "dual-row",
    notes: [],
    pins: {
      left: [{ position: 1, label: "GPIO2", role: "i2c", aliases: ["SDA"] }],
      right: [{ position: 2, label: "GPIO4", role: "gpio" }],
    },
  },
};

describe("board utilities", () => {
  it("builds a factual starter lookup from mapped pins", () => {
    expect(boardPinSnippet(board)).toContain('physical: 1, signal: "GPIO2"');
    expect(boardPinSnippet(board)).toContain("verify warnings before wiring");
  });

  it("extracts revision-specific caveats without inventing them", () => {
    expect(revisionNotesFor(board)).toEqual(["Revision B changes the LED pin."]);
  });

  it("shows a revision note once when it appears in both warnings and pinout notes", () => {
    const shared = "Check the PCB revision.";
    expect(revisionNotesFor({
      ...board, warnings: [shared], pinout: { ...board.pinout!, notes: [shared] },
    })).toEqual([shared]);
  });
});


describe("fiveVoltCaution", () => {
  const caution = (logicLevel: string, warnings: string[] = []) =>
    fiveVoltCaution({ logicLevel, warnings });

  it("repeats an explicit statement and defaults conservatively otherwise", () => {
    expect(caution("3.3 V GPIO", ["GPIO is 3.3 V only and is not 5 V tolerant."])).toBe("Not 5 V tolerant");
    expect(caution("3.3 V logic (not 5 V tolerant)")).toBe("Not 5 V tolerant");
    expect(caution("3.3 V GPIO", ["GPIO uses 3.3 V logic; never apply 5 V to an IO pin."])).toBe("Not 5 V tolerant");
    expect(caution("3.3 V GPIO", ["IO is not 5V-tolerant."])).toBe("Not 5 V tolerant");
    expect(caution("3.3 V GPIO")).toBe("Treat as not 5 V tolerant");
  });

  it("stays silent when the record states some 5 V tolerance itself", () => {
    // Regression: the old heuristic labelled these boards "not 5V tolerant"
    // even though their records describe tolerant or limited-tolerance pins.
    expect(caution("3.3 V GPIO", ["5 V tolerant behavior is limited; check PJRC electrical notes before wiring."])).toBeNull();
    expect(caution("3.3 V GPIO (many pins 5 V tolerant)", ["Only FT-marked pins are 5 V tolerant; PA0 is NOT 5 V tolerant."])).toBeNull();
  });

  it("does not read a record that only mentions tolerance as stating it", () => {
    // Regression: any mention of tolerance removed the caution, so boards that
    // say they are "not stated as 5 V tolerant" showed none at all.
    for (const words of [
      "GPIO is 3.3 V and is not stated as 5 V tolerant.",
      "The manual does not document 5 V tolerance.",
      "A 5 V supply does not imply 5 V tolerance.",
      "Use an external 5 V tolerant buffer.",
    ]) expect(caution("3.3 V GPIO", [words]), words).toBe("Treat as not 5 V tolerant");
    expect(caution("3.3 V GPIO (5 V tolerance not documented by Espressif)")).toBe("Treat as not 5 V tolerant");
    const byId = (id: string) => boards.find((record) => record.id === id)!;
    for (const id of ["orange-pi-5-plus", "orange-pi-zero-2w", "libre-computer-alta", "libre-computer-solitude"]) {
      expect(fiveVoltCaution(byId(id)), id).toBe("Treat as not 5 V tolerant");
    }
  });

  it("never settles a record that contradicts itself in favour of 5 V", () => {
    const byId = (id: string) => boards.find((record) => record.id === id)!;
    expect(fiveVoltCaution(byId("teensy-lc"))).toBe("Not 5 V tolerant");
    expect(fiveVoltCaution(byId("sparkfun-thing-plus-rp2350"))).toBe("Treat as not 5 V tolerant");
    expect(fiveVoltCaution(byId("sparkfun-iot-redboard-rp2350"))).toBe("Treat as not 5 V tolerant");
  });

  it("reads connector notes, where many records state tolerance", () => {
    expect(fiveVoltCaution({
      logicLevel: "3.3 V GPIO",
      warnings: ["GPIO is 3.3 V only; level-shift 5 V peripherals."],
      pinout: { connector: "J8", layout: "dual-row", notes: ["GPIO pins are 3.3 V logic and are not 5 V tolerant."], pins: { left: [], right: [] } },
    })).toBe("Not 5 V tolerant");
    expect(fiveVoltCaution(boards.find((record) => record.id === "raspberry-pi-5")!)).toBe("Not 5 V tolerant");
    expect(fiveVoltCaution(boards.find((record) => record.id === "stm32f103-blue-pill")!)).toBeNull();
  });

  it("does not caption non-3.3 V logic", () => {
    expect(caution("5 V GPIO")).toBeNull();
    expect(caution("5 V operating voltage")).toBeNull();
  });

  it("stays silent on exactly the 3.3 V boards whose record states some tolerance", () => {
    const silent = boards.filter((record) => !fiveVoltCaution(record) && statedFiveVoltTolerance(record) !== null);
    expect(silent.map((record) => record.id).sort()).toEqual([
      "arduino-uno-q", "stm32f103-blue-pill", "teensy-32", "weact-black-pill-stm32f411",
    ]);
    for (const record of silent) expect(fiveVoltLimits(record), record.id).toBeTruthy();
    expect(fiveVoltLimits(boards.find((record) => record.id === "raspberry-pi-5")!)).toBeNull();
  });
});
