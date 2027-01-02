import { describe, expect, it } from "vitest";
import { boards } from "@/lib/boards";
import { buildBoardGeometry, type PinAnchor } from "@/lib/board-visual-geometry";
import { searchHeader } from "@/components/board-visual/pin-header-search";
import {
  filterPinAnchors,
  pinMatchesCategory,
  pinMatchesQuery,
} from "@/components/board-visual/PinoutTable";

function anchor(
  partial: Partial<PinAnchor["pin"]> &
    Pick<PinAnchor, "key" | "group"> & { position?: number },
): PinAnchor {
  const { key, group, position = 1, ...pin } = partial;
  return {
    key,
    group,
    pin: {
      position,
      label: "GPIO1",
      role: "gpio",
      ...pin,
    },
    cx: 0,
    cy: 0,
    side: "left",
    labelX: 0,
    labelY: 0,
    labelAnchor: "middle",
    rotateLabel: false,
  };
}

describe("pinout explorer search and categories", () => {
  const pins = [
    anchor({ key: "j8-1", group: "Power", position: 1, label: "3V3", role: "power" }),
    anchor({ key: "j8-3", group: "Digital", position: 3, label: "GPIO2", role: "i2c", aliases: ["SDA1"] }),
    anchor({ key: "j8-5", group: "Boot", position: 5, label: "GPIO0", role: "system", note: "Boot strap: keep high at reset" }),
    anchor({ key: "j8-7", group: "Reserved", position: 7, label: "FLASH", role: "reserved", note: "Connected to module flash" }),
    anchor({ key: "j8-9", group: "Analog", position: 9, label: "ADC1", role: "adc" }),
  ];

  it("searches physical position, group, aliases, and notes", () => {
    expect(pinMatchesQuery(pins[1], "3")).toBe(true);
    expect(pinMatchesQuery(pins[2], "boot")).toBe(true);
    expect(pinMatchesQuery(pins[3], "reserved")).toBe(true);
    expect(pinMatchesQuery(pins[1], "SDA1")).toBe(true);
    expect(pinMatchesQuery(pins[0], "not-present")).toBe(false);
  });

  it("classifies analog, boot/strap, and reserved pins explicitly", () => {
    expect(pinMatchesCategory(pins[4].pin, "analog")).toBe(true);
    expect(pinMatchesCategory(pins[2].pin, "boot")).toBe(true);
    expect(pinMatchesCategory(pins[3].pin, "reserved")).toBe(true);
    expect(pinMatchesCategory(pins[1].pin, "analog")).toBe(false);
  });

  it("filters rows by a query and treats selected categories as an OR set", () => {
    expect(
      filterPinAnchors(pins, {
        query: "J8",
        categories: ["power", "ground"],
        connector: "J8 40-pin GPIO header",
      }).map((item) => item.pin.label),
    ).toEqual(["3V3"]);
    expect(
      filterPinAnchors(pins, { categories: ["analog", "boot"] }).map(
        (item) => item.pin.label,
      ),
    ).toEqual(["GPIO0", "ADC1"]);
  });
});

describe("searching a board's headers by name", () => {
  const searchBoard = (id: string, query: string) => {
    const board = boards.find((item) => item.id === id)!;
    const { anchors } = buildBoardGeometry(board)!;
    const connector = board.pinout!.connector;
    return {
      total: anchors.length,
      found: filterPinAnchors(anchors, { query, connector, functionData: board.pinFunctions }),
      unrecorded: searchHeader(anchors, query, connector)?.unrecorded ?? false,
    };
  };

  it.each([
    ["esp32-devkitc", "J2", 19],
    ["esp32-devkitc", " j3 ", 19],
    ["beaglebone-black", "P8", 45],
    ["beaglebone-black", "P9", 39],
    // Two headers share one list here, and either name finds it.
    ["stm32-nucleo-f401re", "CN9", 18],
    // Not J10's pins as well, nor GP16's.
    ["nxp-frdm-kl25z", "J1", 16],
    ["waveshare-rp2350-one", "P1", 23],
  ])("%s: %s finds only that header's pins", (id, query, count) => {
    // Regression: the connector's text names every header, and it was searched
    // as if it belonged to each pin, so any header name matched the whole board.
    const { found, total, unrecorded } = searchBoard(id, query);
    expect(found).toHaveLength(count);
    expect(found.length).toBeLessThan(total);
    expect(unrecorded).toBe(false);
  });

  it.each([
    ["esp32-s3-devkitc-1", "J1"],
    ["stm32-nucleo-l432kc", "CN4"],
    // WKUP1 is not on P1 because its name ends that way.
    ["weact-stm32h523-core", "P1"],
    // Named only inside "J1-J4".
    ["ti-lp-mspm0g3507", "J2"],
  ])("%s: %s keeps every pin and says the header is not recorded", (id, query) => {
    const { found, total, unrecorded } = searchBoard(id, query);
    expect(found).toHaveLength(total);
    expect(unrecorded).toBe(true);
  });

  it("finds port P1 by name, and still says the P1 header is not recorded", () => {
    const { found, unrecorded } = searchBoard("nordic-nrf5340-dk", "P1");
    expect(found.length).toBeGreaterThan(0);
    expect(found.every(({ pin }) => [pin.label, ...(pin.aliases ?? [])].some((name) => /\bP1\./.test(name)))).toBe(true);
    expect(unrecorded).toBe(true);
  });

  it("finds every pin of a board's only header, with nothing to disclose", () => {
    const { found, total, unrecorded } = searchBoard("raspberry-pi-5", "J8");
    expect(found).toHaveLength(total);
    expect(unrecorded).toBe(false);
  });

  it("does not match power and ground because the connector is a GPIO header", () => {
    const { found } = searchBoard("raspberry-pi-5", "gpio");
    expect(found.length).toBeGreaterThan(0);
    expect(found.some(({ pin }) => pin.role === "power" || pin.role === "ground")).toBe(false);
  });

  it("still finds a board's pins by words only the connector has", () => {
    const { found, total } = searchBoard("raspberry-pi-pico", "castellated");
    expect(found).toHaveLength(total);
    expect(searchBoard("raspberry-pi-5", "J99").found).toEqual([]);
  });

  it("narrows or discloses every header name in the catalog", () => {
    const unclear = boards.flatMap((board) => {
      const anchors = buildBoardGeometry(board)?.anchors ?? [];
      const connector = board.pinout?.connector ?? "";
      const names = new Set(connector.match(/\b(?:J|P|CN|JP|CON|H)\d+\b/g));
      if (names.size < 2) return [];
      return [...names].flatMap((query) => {
        const whole = filterPinAnchors(anchors, { query, connector }).length === anchors.length;
        return whole && !searchHeader(anchors, query, connector)?.unrecorded ? [`${board.id} ${query}`] : [];
      });
    });
    expect(unclear).toEqual([]);
  });
});
