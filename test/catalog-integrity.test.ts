import { describe, expect, it } from "vitest";
import {
  boards,
  type Board,
  type Pin,
  type PinRole,
  type Pinout,
  type SourceLink,
} from "@/lib/boards";
import { validateBoardSources } from "@/lib/source-trust";

const pinRoles = new Set<PinRole>([
  "power",
  "ground",
  "gpio",
  "i2c",
  "spi",
  "uart",
  "adc",
  "dac",
  "pwm",
  "debug",
  "system",
  "special",
  "reserved",
]);

const sourceTypes = new Set<SourceLink["type"]>([
  "Docs",
  "Pinout",
  "Datasheet",
  "Schematic",
  "Manual",
]);

const requiredStringFields = [
  "id",
  "name",
  "vendor",
  "family",
  "processor",
  "logicLevel",
  "power",
  "formFactor",
  "description",
] as const satisfies readonly (keyof Board)[];

function expectUniqueStrings(values: readonly string[], context: string) {
  const normalized = values.map((value) => value.trim());
  for (const value of values) {
    expect(value.trim(), `${context} contains an empty value`).not.toBe("");
  }
  expect(new Set(normalized).size, `${context} contains duplicates`).toBe(
    values.length,
  );
}

function expectValidPins(pins: readonly Pin[], context: string) {
  const positions = new Set<number>();
  for (const pin of pins) {
    expect(
      Number.isSafeInteger(pin.position),
      `${context}/${pin.label} position`,
    ).toBe(true);
    expect(pin.position, `${context}/${pin.label} position`).toBeGreaterThan(0);
    expect(positions.has(pin.position), `${context} repeats position ${pin.position}`).toBe(false);
    positions.add(pin.position);
    expect(pin.label.trim(), `${context} has an empty pin label`).not.toBe("");
    expect(pinRoles.has(pin.role), `${context}/${pin.label} has invalid role`).toBe(true);
    if (pin.aliases) expectUniqueStrings(pin.aliases, `${context}/${pin.label} aliases`);
    if (pin.note !== undefined) {
      expect(pin.note.trim(), `${context}/${pin.label} has an empty note`).not.toBe(
        "",
      );
    }
  }
}

describe("board catalog integrity", () => {
  it("keeps at least one official source on every catalog entry", () => {
    expect(validateBoardSources(boards)).toEqual([]);
  });

  // Regression: newer entries grew paragraph-length descriptions (up to 430
  // characters), processor fields (up to 153), and logic levels (up to 144)
  // that turned each catalog card into a wall of text. The card shows these
  // three fields; details belong in highlights, warnings, and pin notes.
  it.each([
    ["description", 100],
    ["processor", 36],
    ["logicLevel", 32],
  ] as const)("keeps every card %s within %i characters", (field, limit) => {
    const tooLong = boards
      .filter((board) => board[field].length > limit)
      .map((board) => `${board.id} (${board[field].length})`);
    expect(tooLong).toEqual([]);
  });

  it("keeps board identity, search fields, and source metadata valid", () => {
    const ids = new Set<string>();

    for (const board of boards) {
      expect(ids.has(board.id), `duplicate board id ${board.id}`).toBe(false);
      expect(
        board.id,
        `${board.id}.id must be a route-safe kebab-case identifier`,
      ).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      ids.add(board.id);

      for (const field of requiredStringFields) {
        expect(String(board[field]).trim(), `${board.id}.${field} is empty`).not.toBe("");
      }
      expectUniqueStrings(board.tags, `${board.id}.tags`);
      expectUniqueStrings(board.highlights, `${board.id}.highlights`);
      expectUniqueStrings(board.interfaces, `${board.id}.interfaces`);
      expect(board.warnings.length, `${board.id}.warnings`).toBeGreaterThan(0);
      expectUniqueStrings(board.warnings, `${board.id}.warnings`);
      expect(board.sourceLinks.length, `${board.id}.sourceLinks`).toBeGreaterThan(0);

      for (const source of board.sourceLinks) {
        expect(source.label.trim(), `${board.id} has an empty source label`).not.toBe("");
        const parsed = new URL(source.url);
        expect(parsed.protocol, `${board.id}/${source.label} must use HTTPS`).toBe("https:");
        expect(sourceTypes.has(source.type), `${board.id}/${source.label} has invalid type`).toBe(true);
      }
    }
  });

  it("keeps every represented connector complete and internally consistent", () => {
    for (const board of boards) {
      const pinout = board.pinout;
      if (!pinout) continue;

      expect(pinout.connector.trim(), `${board.id} connector label`).not.toBe("");
      expect(pinout.notes.length, `${board.id} pinout notes`).toBeGreaterThan(0);
      expectUniqueStrings(pinout.notes, `${board.id} pinout notes`);

      if (pinout.layout === "dual-row") {
        expect(pinout.pins, `${board.id} dual-row pins`).toBeDefined();
        expect(pinout.pins?.left.length, `${board.id} left row`).toBeGreaterThan(0);
        expect(pinout.pins?.right.length, `${board.id} right row`).toBeGreaterThan(0);
        expectValidPins(
          [...(pinout.pins?.left ?? []), ...(pinout.pins?.right ?? [])],
          `${board.id}/dual-row`,
        );
      } else {
        expect(pinout.groups?.length, `${board.id} grouped pinout`).toBeGreaterThan(0);
        const groupLabels = pinout.groups?.map((group) => group.label) ?? [];
        expectUniqueStrings(groupLabels, `${board.id} group labels`);
        for (const group of pinout.groups ?? []) {
          expect(group.pins.length, `${board.id}/${group.label}`).toBeGreaterThan(0);
          expectValidPins(group.pins, `${board.id}/${group.label}`);
        }
      }
    }
  });

  it("matches the cited connector counts for the newly researched boards", () => {
    const expectedGroupCounts: Record<string, number[]> = {
      "nxp-frdm-kl25z": [16, 20, 16, 12],
      "digilent-nexys-a7-100t": [12, 12, 12, 12, 12],
      "terasic-de10-lite": [40, 8, 10, 8, 6],
      // Single-connector boards whose vendor docs publish one flat pin list.
      "flipper-zero": [18],
      "esp32-p4-function-ev-board": [40],
      // Six 12-pin Pmod ports (JA-JF). JF is the PS/MIO-connected port.
      "digilent-zybo-z7-20": [12, 12, 12, 12, 12, 12],
      // Four 12-pin Pmods, then the shield header split by row function.
      "digilent-arty-s7-50": [12, 12, 12, 12, 10, 4, 6, 6, 16, 3, 4, 8],
      "digilent-cmod-a7-35t": [24, 24, 12],
      // Espressif module kits: J1/J3. Counts differ from their DevKitC
      // siblings, which is the whole reason these are separate entries.
      "esp32-c61-devkitc-1": [16, 16],
      "esp8684-devkitm-1": [15, 15],
      "esp32-s3-devkitm-1": [22, 22],
      "esp32-c6-devkitm-1": [15, 15],
      "arduino-nicla-sense-me": [8, 9, 8],
      "milkv-duo-s-v12": [26, 26, 16, 15, 4],
      "esp32-c5-devkitc-1": [16, 16],
    };

    for (const [id, counts] of Object.entries(expectedGroupCounts)) {
      const board = boards.find((candidate) => candidate.id === id);
      expect(board, id).toBeDefined();
      expect(board?.pinout?.layout, id).toBe("grouped");
      expect(board?.pinout?.groups?.map((group) => group.pins.length), id).toEqual(counts);
    }
  });

  it("keeps the revision-scoped ROCK 3A header on its V1.3/V1.31 assignments", () => {
    // Radxa documents two different 40-pin tables for this board. The catalog
    // entry is scoped to V1.3/V1.31, so the pins that differ from V1.2 are the
    // ones worth pinning down: a silent drift back to the V1.2 values would
    // put a signal where this revision has a 3.3 V rail.
    const pinout = boards.find((board) => board.id === "radxa-rock-3a")?.pinout;
    const byPosition = (position: number) =>
      [...(pinout?.pins?.left ?? []), ...(pinout?.pins?.right ?? [])].find(
        (pin) => pin.position === position,
      );

    expect(byPosition(7)?.label).toBe("GPIO0_B5");
    expect(byPosition(16)?.label).toBe("GPIO0_B6");
    expect(byPosition(17)?.label).toBe("+3.3V");
    expect(byPosition(17)?.role).toBe("power");
    expect(byPosition(22)?.label).toBe("GPIO0_C1");
    expect(byPosition(27)?.label).toBe("GPIO0_B4");
    expect(byPosition(28)?.label).toBe("GPIO0_B3");
    expect(byPosition(37)?.label).toBe("SARADC_VIN5");
  });

  it("marks the ESP32-P4 J1 pins that need a board rework as reserved", () => {
    const pinout = boards.find(
      (board) => board.id === "esp32-p4-function-ev-board",
    )?.pinout;
    const pins = pinout?.groups?.[0]?.pins ?? [];
    for (const position of [22, 23, 27, 28, 40]) {
      const pin = pins.find((candidate) => candidate.position === position);
      expect(pin?.role, `J1 pin ${position}`).toBe("reserved");
    }
  });

  it("keeps pin-planner boards' wiring identical to the connector map they share", () => {
    // Planner data is chip-specific, so pilot boards carry it on a copy of the
    // shared map. Everything else on that copy must stay the shared data, so a
    // correction to the shared map still reaches every board.
    const byId = (id: string) => boards.find((board) => board.id === id)?.pinout;
    const withoutPlannerFields = (pinout: Pinout | undefined) =>
      JSON.parse(
        JSON.stringify(pinout, (key, value) =>
          key === "mcu" || key === "functions" || key === "flags" ? undefined : value,
        ),
      );
    for (const [pilot, sharer] of [
      ["raspberry-pi-5", "raspberry-pi-4-model-b"],
      ["raspberry-pi-pico", "raspberry-pi-pico-w"],
      ["arduino-uno-rev3", "arduino-uno-r4-minima"],
      ["raspberry-pi-4-model-b", "raspberry-pi-zero-2-w"],
      ["arduino-uno-r4-minima", "arduino-uno-r4-wifi"],
      ["stm32-nucleo-f401re", "stm32-nucleo-f103rb"],
    ]) {
      expect(byId(pilot), pilot).not.toBe(byId(sharer));
      expect(withoutPlannerFields(byId(pilot)), pilot).toEqual(
        withoutPlannerFields(byId(sharer)),
      );
    }
    // Same pads, different chip: only the notes may differ.
    for (const [rp2040, rp2350] of [
      ["raspberry-pi-pico", "raspberry-pi-pico-2"],
      ["raspberry-pi-pico", "raspberry-pi-pico-2-w"],
      ["raspberry-pi-pico", "waveshare-rp2350-plus"],
      ["waveshare-rp2040-zero", "waveshare-rp2350-zero"],
    ]) {
      expect(byId(rp2350), rp2350).toBeDefined();
      expect({ ...withoutPlannerFields(byId(rp2350)), notes: undefined }, rp2350).toEqual({
        ...withoutPlannerFields(byId(rp2040)),
        notes: undefined,
      });
    }
  });

  it("names the bus line on shared Nucleo-64 and ESP32-DevKitC bus pins", () => {
    // A pin that only says "I2C" or "SPI" does not tell someone wiring a
    // sensor which wire goes where. These maps previously left it implicit.
    const busLine = /\b(SDA|SCL|MOSI|MISO|SCK|CLK|CS|RX|TX)\b/;
    for (const id of ["stm32-nucleo-f401re", "esp32-devkitc"]) {
      const pins = boards
        .find((board) => board.id === id)
        ?.pinout?.groups?.flatMap((group) => group.pins) ?? [];
      const busPins = pins.filter((pin) => ["i2c", "spi", "uart"].includes(pin.role));
      expect(busPins.length, id).toBeGreaterThan(0);
      for (const pin of busPins) {
        expect(
          [pin.label, ...(pin.aliases ?? [])].join(" "),
          `${id} ${pin.label}`,
        ).toMatch(busLine);
      }
    }
  });
});

describe("Waveshare Zero edge pads", () => {
  // Schematic P1 on both boards. The catalog once numbered 5V as 21 and 3V3 as
  // 23, so anyone counting pads would have swapped the two supplies.
  it.each(["waveshare-rp2040-zero", "waveshare-rp2350-zero"])("numbers %s like the schematic", (id) => {
    const pins = boards.find((board) => board.id === id)!.pinout!.groups!.flatMap((group) => group.pins);
    expect(pins.map((pin) => pin.position)).toEqual(Array.from({ length: 23 }, (_, index) => index + 1));
    expect(pins.map((pin) => pin.label).join(" ")).toBe(
      "GP0 GP1 GP2 GP3 GP4 GP5 GP6 GP7 GP8 GP9 GP10 GP11 GP12 GP13 GP14 GP15 GP26 GP27 GP28 GP29 3V3 GND 5V",
    );
  });
});

describe("RP2350 and ESP32-H2 notes", () => {
  const rp2350Boards = boards.filter((board) => /RP235\d/.test(board.processor));

  // The Pico 2 boards and the RP2350-Zero reuse an RP2040 board's pads. They
  // once reused its notes too, and called their own chip an RP2040.
  it("never describes a board's pins with the other RP2 chip's name", () => {
    for (const board of boards) {
      const chip = board.processor.match(/RP2040|RP235\d/)?.[0];
      if (!chip) continue;
      const other = chip === "RP2040" ? /RP235\d/ : /RP2040/;
      for (const note of board.pinout?.notes ?? []) expect(note, board.id).not.toMatch(other);
    }
  });

  // Raspberry Pi's datasheet: 5 V tolerant while powered, 3.3 V failsafe when not.
  it("does not state that RP2350 GPIO is never 5 V tolerant, and still advises caution", () => {
    expect(rp2350Boards.length).toBeGreaterThan(0);
    for (const board of rp2350Boards) {
      const text = [board.logicLevel, ...board.warnings, ...(board.pinout?.notes ?? [])].join("\n");
      expect(text, board.id).not.toMatch(/not 5 V tolerant/i);
      expect(text, board.id).toMatch(/3\.3 V/);
    }
  });

  it("warns about the RP2350 A2 input erratum on every RP2350 board", () => {
    for (const board of rp2350Boards) expect(board.warnings.join("\n"), board.id).toMatch(/A2 stepping .*erratum \(E9\)/);
  });

  it("marks GPIO25 as a strapping pin on every ESP32-H2 board that exposes it", () => {
    for (const board of boards.filter((candidate) => /ESP32-H2/.test(candidate.processor))) {
      const pinout = board.pinout;
      const pins = pinout?.pins ? [...pinout.pins.left, ...pinout.pins.right] : (pinout?.groups ?? []).flatMap((group) => group.pins);
      const pin = pins.find((candidate) => [candidate.label, ...(candidate.aliases ?? [])].includes("GPIO25"));
      if (!pin) continue;
      expect(pin.note, board.id).toMatch(/Strapping pin/);
      expect(board.warnings.join("\n"), board.id).toMatch(/GPIO25 is also a strapping pin/);
    }
  });
});
