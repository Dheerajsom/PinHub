import { describe, expect, it } from "vitest";
import { boards, type Board, type Pin } from "@/lib/boards";
import { busSignalsForPin } from "@/lib/board-link";
import { getBoardDiscoveryProfile } from "@/lib/board-discovery";
import { boardPortrait } from "@/lib/board-portraits";
import { boardVisuals } from "@/lib/board-visuals";
import { validateBoardVisuals } from "@/lib/board-visual-validation";
import { classifySource } from "@/lib/source-trust";

// Row-for-row checks for the December 2026 boards. Each expectation is written
// in the order the sources give it, so a later edit to boards.ts cannot
// quietly move a pin. Sources and commits: docs/board-additions-2026-12-24.md.

const sbcIds = [
  "orange-pi-zero-3w", "orange-pi-zero-4", "orange-pi-4-pro", "orange-pi-5-pro",
  "orange-pi-5-ultra", "orange-pi-rv2", "radxa-cubie-a5e", "radxa-cubie-a7a",
  "radxa-cubie-a7z", "radxa-rock-4d", "radxa-rock-5t", "radxa-dragon-q6a", "banana-pi-bpi-f3",
];
const mcuIds = [
  "adafruit-feather-esp32-c6", "adafruit-itsybitsy-esp32", "adafruit-qt-py-ch32v203",
  "adafruit-metro-rp2350", "adafruit-metro-esp32-p4", "adafruit-fruit-jam",
  "sparkfun-thing-plus-esp32-c5", "sparkfun-thing-plus-esp32-c6", "sparkfun-thing-plus-rp2350",
  "sparkfun-pro-micro-rp2350", "sparkfun-iot-redboard-rp2350", "sparkfun-iot-redboard-esp32-p4",
  "esp32-s31-function-coreboard-1",
];
const newIds = [...sbcIds, ...mcuIds];

function board(id: string): Board {
  const found = boards.find((candidate) => candidate.id === id);
  expect(found, `board ${id} is missing`).toBeDefined();
  return found!;
}

function pinsOf(id: string): Pin[] {
  const pinout = board(id).pinout!;
  const pins = pinout.pins
    ? [...pinout.pins.left, ...pinout.pins.right]
    : pinout.groups!.flatMap((group) => group.pins);
  return [...pins].sort((a, b) => Number(a.position) - Number(b.position));
}

function pinAt(id: string, position: number): Pin {
  return pinsOf(id).find((pin) => pin.position === position)!;
}

/** The chip pin behind each pad: a GPIO or port name, else the label. */
function gpio(pin: Pin): string {
  return [pin.label, ...(pin.aliases ?? [])].find((name) => /^(GPIO\d+|P[A-D]\d+)$/.test(name)) ?? pin.label;
}
const gpios = (id: string) => pinsOf(id).map(gpio).join(" ");
const warns = (id: string) => board(id).warnings.join("\n");

describe("December 2026 boards", () => {
  it("are all in the catalog with a validated diagram, a portrait, and an official source", () => {
    for (const id of newIds) {
      const found = board(id);
      expect(boardVisuals[id], `${id} visual`).toBeDefined();
      expect(boardPortrait(id), `${id} portrait`).toBeDefined();
      expect(
        found.sourceLinks.some((source) => classifySource(found.vendor, source.url) === "official"),
        `${id} official source`,
      ).toBe(true);
    }
    const { errors, warnings } = validateBoardVisuals();
    expect(errors).toEqual([]);
    expect(warnings.filter((warning) => newIds.some((id) => warning.includes(`"${id}"`)))).toEqual([]);
  });

  it.each(sbcIds)("keeps %s's supply pins where the header standard puts them", (id) => {
    const pins = pinsOf(id);
    expect([26, 40]).toContain(pins.length);
    const at = (role: string) => pins.filter((pin) => pin.role === role).map((pin) => pin.position);
    const upTo = (list: number[]) => list.filter((position) => position <= pins.length);
    expect(at("ground")).toEqual(upTo([6, 9, 14, 20, 25, 30, 34, 39]));
    expect(at("power")).toEqual(upTo([1, 2, 4, 17]));
    expect([1, 2, 4, 17].map((position) => pinAt(id, position).label)).toEqual(["3V3", "5V", "5V", "3V3"]);
  });

  // Signal pins only, in pin order: 3, 5, 7, 8, 10, 11, 12, 13, 15, 16, 18, ...
  it.each([
    ["orange-pi-zero-3w", "PB3 PB2 PB4 PB9 PB10 PB0 PB5 PB1 PE11 PL2 PL3 PE2 PE3 PD0 PE1 PE0 PE4 PL5 PL4 PE12 PE13 PD1 PD3 PB6 PD2 PD4 PB8 PB7"],
    ["orange-pi-zero-4", "PB3 PB2 PD0 PB9 PB10 PB0 PD1 PB1 PE11 PL2 PL3 PE2 PE3 PD2 PE1 PE0 PE4"],
    ["orange-pi-4-pro", "PB3 PB2 PL4 PL6 PL7 PL9 PL8 PL12 PK24 PL5 PK25 PE2 PE3 PD23 PE1 PE12 PE4 PB5 PB4 PD0 PD1 PD5 PD2 PD3 PD6 PD4 PD7 PL13"],
    ["orange-pi-5-pro", "GPIO1_D3 GPIO1_D2 GPIO1_B7 GPIO0_B5 GPIO0_B6 GPIO4_B2 GPIO1_A7 GPIO4_B3 GPIO1_B6 GPIO1_A1 GPIO1_A0 GPIO1_B2 GPIO1_B1 GPIO1_B0 GPIO1_B3 GPIO1_B4 GPIO1_B5 GPIO1_A2 GPIO1_A3 GPIO1_A4 GPIO1_A6 GPIO1_D6 GPIO1_D7 GPIO4_A7 GPIO4_A3 GPIO4_A6 GPIO4_A4 GPIO4_A5"],
    ["orange-pi-5-ultra", "GPIO0_C0 GPIO0_B7 GPIO1_A7 GPIO0_B5 GPIO0_B6 GPIO1_A0 GPIO4_A6 GPIO1_A1 GPIO1_A2 GPIO1_A3 GPIO1_A4 GPIO1_B2 GPIO1_B1 GPIO1_B0 GPIO1_B3 GPIO1_B4 GPIO1_B5 GPIO4_C1 GPIO4_C0 GPIO3_C1 GPIO3_B5 GPIO4_B3 GPIO3_B6 GPIO3_C2 GPIO4_B7 GPIO4_A7 GPIO3_C0 GPIO3_B7"],
    ["orange-pi-rv2", "GPIO52 GPIO51 GPIO74 GPIO47 GPIO48 GPIO71 GPIO70 GPIO72 GPIO73 GPIO91 GPIO92 GPIO77 GPIO78 GPIO49 GPIO75 GPIO76 GPIO50"],
    ["radxa-cubie-a5e", "PB5 PB4 PI7 PB9 PB10 PI9 PI2 PI10 PL12 PI11 PI14 PB13 PB14 PL13 PB12 PB11 PI0 PI16 PI15 PI8 PI12 PI1 PI6 PI13 PI3 GPADC2 PI5 PI4"],
    ["radxa-cubie-a7a", "PJ23 PJ22 PB0 PB9 PB10 PB1 PK0 PL6 PL7 PJ24 PJ25 PD12 PD13 PL10 PD11 PD10 PD14 PD17 PD16 PK5 PK6 PD20 PK7 PK2 PK1 PK8 PK3 PK4"],
    ["radxa-cubie-a7z", "PJ23 PJ22 PB0 PB9 PB10 PB1 PB5 PL6 PL7 PJ24 PJ25 PD12 PD13 PL5 PD11 PD10 PD14 PD17 PD16 PB2 PB3 PM5 PM3 PB6 PB4 PM4 PB8 PB7"],
    ["radxa-rock-4d", "GPIO1_C7 GPIO1_C6 GPIO1_C3 GPIO0_D4 GPIO0_D5 GPIO1_C4 GPIO1_D1 GPIO2_C0 GPIO1_C5 GPIO2_B6 GPIO2_B7 GPIO1_B5 GPIO1_B6 GPIO2_D7 GPIO1_B4 GPIO1_B7 GPIO1_C0 GPIO4_C7 GPIO4_C6 GPIO3_A2 GPIO1_C1 GPIO1_D5 GPIO1_C2 GPIO1_D2 GPIO1_D4 GPIO3_A3 GPIO1_D3 GPIO1_D0"],
    ["radxa-rock-5t", "GPIO4_B3 GPIO4_B2 GPIO3_C3 GPIO0_B5 GPIO0_B6 GPIO3_C1 GPIO3_B5 GPIO3_B7 GPIO3_C0 GPIO3_A4 GPIO4_C4 GPIO1_B2 GPIO1_B1 SARADC_IN4 GPIO1_B3 GPIO1_B4 GPIO1_B5 GPIO4_C6 GPIO4_C5 GPIO1_A3 GPIO1_A2 GPIO3_C2 GPIO3_A7 GPIO3_B6 GPIO3_B1 GPIO1_A7 GPIO3_B2 GPIO3_B3"],
    ["radxa-dragon-q6a", "GPIO_24 GPIO_25 GPIO_96 GPIO_22 GPIO_23 GPIO_29 GPIO_97 GPIO_0 GPIO_1 GPIO_26 GPIO_27 GPIO_49 GPIO_48 GPIO_57 GPIO_50 GPIO_51 GPIO_55 GPIO_8 GPIO_9 GPIO_31 GPIO_28 GPIO_30 GPIO_56 GPIO_100 GPIO_59 GPIO_58 GPIO_98 GPIO_99"],
    ["banana-pi-bpi-f3", "GPIO52 GPIO51 GPIO70 GPIO47 GPIO48 GPIO71 GPIO74 GPIO72 GPIO73 GPIO91 GPIO92 GPIO77 GPIO78 GPIO49 GPIO75 GPIO76 GPIO50"],
  ])("maps %s to the port names its sources give", (id, expected) => {
    expect(
      pinsOf(id).filter((pin) => pin.role !== "power" && pin.role !== "ground").map((pin) => pin.label).join(" "),
    ).toBe(expected);
  });

  // Every pad, in position order.
  it.each([
    ["adafruit-feather-esp32-c6", "RST 3V3 3V3 GND GPIO1 GPIO4 GPIO6 GPIO5 GPIO3 GPIO2 GPIO21 GPIO22 GPIO23 GPIO17 GPIO16 GPIO9 BAT EN USB GPIO15 GPIO14 GPIO0 GPIO8 GPIO7 GPIO6 GPIO5 GPIO18 GPIO19"],
    ["adafruit-itsybitsy-esp32", "RST 3V EN VHI GPIO25 GPIO26 GPIO4 GPIO38 GPIO37 GPIO36 GPIO19 GPIO21 GPIO22 GND BAT GND USB GPIO13 GPIO12 GPIO14 GPIO33 GPIO32 GPIO7 GPIO5 GPIO27 GPIO15 GPIO20 GPIO8"],
    ["adafruit-qt-py-ch32v203", "PB1 PB0 PA1 PA0 PB7 PB6 PA2 5V GND 3V PA7 PA6 PA5 PA3"],
    ["adafruit-metro-rp2350", "GPIO21 GPIO20 3V3 GND GPIO23 GPIO22 GPIO11 GPIO10 GPIO9 GPIO8 GPIO7 GPIO6 GPIO5 GPIO4 GPIO3 GPIO2 GPIO1 GPIO0 NC IOREF RST 3V3 5V GND GND VIN GPIO41 GPIO42 GPIO43 GPIO44 GPIO45 GPIO46 GPIO28 5V GPIO30 GPIO31 RST GND"],
    ["adafruit-metro-esp32-p4", "GPIO32 GPIO33 3V3 GND GPIO13 GPIO12 GPIO11 GPIO10 GPIO9 GPIO8 GPIO7 GPIO6 GPIO5 GPIO4 GPIO3 GPIO2 GPIO1 GPIO0 NC IOREF RST 3V3 VCC GND GND VIN GPIO49 GPIO50 GPIO51 GPIO52 GPIO53 GPIO54 GPIO17 VCC GPIO15 GPIO16 RST GND"],
    ["adafruit-fruit-jam", "5V 5V 3V 3V GND GND GPIO10 GPIO21 GPIO9 GPIO20 GPIO8 GPIO0 GPIO7 D- GPIO6 D+ GPIO45 GPIO31 GPIO44 GPIO28 GPIO43 GPIO30 GPIO42 GPIO22 GPIO41 RST GND GND 3V 3V 5V 5V"],
    ["sparkfun-thing-plus-esp32-c5", "RST 3.3V NC GND GPIO1 GPIO2 GPIO3 GPIO4 GPIO5 GPIO6 GPIO10 GPIO8 GPIO9 GPIO12 GPIO11 NC VBATT EN VUSB GPIO0 GPIO7 GPIO25 GPIO26 GPIO27 GPIO28 NC GPIO24 GPIO23"],
    ["sparkfun-thing-plus-esp32-c6", "RST 3.3V NC GND GPIO0 GPIO1 GPIO2 GPIO3 GPIO4 GPIO5 GPIO19 GPIO20 GPIO21 GPIO17 GPIO16 GPIO9 V_BATT EN V_USB GPIO18 GPIO22 GPIO11 GPIO10 GPIO8 GPIO23 GPIO15 GPIO7 GPIO6"],
    ["sparkfun-thing-plus-rp2350", "RST 3.3V VDDA GND GPIO26 GPIO27 GPIO28 GPIO5 GPIO11 GPIO12 GPIO2 GPIO3 GPIO4 GPIO1 GPIO0 LED_OUT V_BATT EN V_USB GPIO16 GPIO17 GPIO18 GPIO19 GPIO20 GPIO21 GPIO22 GPIO7 GPIO6"],
    ["sparkfun-pro-micro-rp2350", "GPIO0 GPIO1 GND GND GPIO2 GPIO3 GPIO4 GPIO5 GPIO6 GPIO7 GPIO8 GPIO9 RAW GND RST 3.3V GPIO29 GPIO28 GPIO27 GPIO26 GPIO22 GPIO20 GPIO23 GPIO21"],
    ["sparkfun-iot-redboard-rp2350", "GPIO5 GPIO4 AREF GND GPIO22 GPIO20 GPIO23 GPIO21 GPIO35 GPIO34 GPIO33 GPIO32 GPIO31 GPIO30 GPIO29 GPIO28 GPIO0 GPIO1 LEDO IOREF RST 3V3 5V GND GND VIN GPIO45 GPIO44 GPIO43 GPIO42 GPIO41 GPIO40"],
    ["sparkfun-iot-redboard-esp32-p4", "GPIO27 GPIO26 AREF GND GPIO9 GPIO10 GPIO8 GPIO7 GPIO6 GPIO5 GPIO4 GPIO3 GPIO2 GPIO1 GPIO0 GPIO11 GPIO37 GPIO38 LEDO IOREF RST 3V3 5V GND GND VIN GPIO49 GPIO50 GPIO51 GPIO52 GPIO53 GPIO54 C5 RST C5 TX C5 RX 3V3 C5 BOOT GND"],
    ["esp32-s31-function-coreboard-1", "GND GND GPIO58 GPIO59 GPIO61 GPIO60 GPIO2 GND GPIO0 GPIO3 GPIO49 GPIO1 GPIO47 GPIO48 GPIO45 GPIO46 GPIO43 GPIO44 GPIO40 GPIO42 GPIO39 GPIO38 GPIO37 GPIO36 GPIO35 GPIO20 GPIO21 GPIO22 GPIO23 GPIO24 GPIO25 GPIO4 GND GND 3V3 3V3 GND GND 5V 5V"],
  ])("maps %s to the pads in its PCB file or schematic", (id, expected) => {
    expect(gpios(id)).toBe(expected);
  });

  it("keeps the two Cubie A7 headers apart", () => {
    const differ = pinsOf("radxa-cubie-a7a")
      .filter((pin) => pin.label !== pinAt("radxa-cubie-a7z", Number(pin.position)).label)
      .map((pin) => pin.position);
    expect(differ).toEqual([12, 22, 29, 31, 32, 33, 35, 36, 37, 38, 40]);
    expect(warns("radxa-cubie-a7a")).toContain("11 header pins");
    expect(warns("radxa-cubie-a7z")).toContain("11 header pins");
  });

  it("marks the ROCK 5T analog pin as 1.8 V, not 3.3 V logic", () => {
    const pin = pinAt("radxa-rock-5t", 22);
    expect(pin.role).toBe("adc");
    expect(pin.note).toMatch(/1\.8 V range, 1\.98 V maximum/);
    expect(warns("radxa-rock-5t")).toMatch(/Never connect 3\.3 V or 5 V logic/);
  });

  it("warns that both IoT RedBoards reverse the Uno analog row", () => {
    for (const id of ["sparkfun-iot-redboard-rp2350", "sparkfun-iot-redboard-esp32-p4"]) {
      const analog = board(id).pinout!.groups!.find((group) => group.label.startsWith("Analog"))!;
      expect(analog.pins.map((pin) => pin.label), id).toEqual(["A5", "A4", "A3", "A2", "A1", "A0"]);
      expect(board(id).warnings[0], id).toMatch(/reverse of an Arduino Uno/);
      // So the shield filter must not list them as Uno-compatible.
      expect(getBoardDiscoveryProfile(board(id)).connectorEcosystems, id).not.toContain("Arduino shield");
    }
    for (const id of ["adafruit-metro-rp2350", "adafruit-metro-esp32-p4"]) {
      const analog = board(id).pinout!.groups!.find((group) => group.label.startsWith("Analog"))!;
      expect(analog.pins.map((pin) => pin.label), id).toEqual(["A0", "A1", "A2", "A3", "A4", "A5"]);
    }
  });

  it("keeps the warnings that prevent damage", () => {
    expect(warns("sparkfun-thing-plus-rp2350")).toMatch(/v10 \(DD-27675\) has a reversed LiPo connector/);
    expect(warns("adafruit-itsybitsy-esp32")).toMatch(/D5 is output only/);
    expect(warns("adafruit-metro-esp32-p4")).toMatch(/3\.7-4\.2 V when the board runs from a battery/);
    expect(warns("adafruit-metro-rp2350")).toMatch(/slide switch swaps/);
    expect(warns("sparkfun-pro-micro-rp2350")).toMatch(/RAW at 5\.3 V or below/);
    expect(warns("esp32-s31-function-coreboard-1")).toMatch(/GPIO36 selects the flash supply voltage/);
    expect(warns("banana-pi-bpi-f3")).toMatch(/12 V/);
    expect(warns("radxa-dragon-q6a")).toMatch(/never feed 12 V/);
  });

  it("reads every board as 3.3 V logic and never as 5 V tolerant", () => {
    for (const id of newIds) {
      const profile = getBoardDiscoveryProfile(board(id));
      expect(profile.logicProfile, id).toBe(id === "radxa-rock-5t" ? "Mixed" : "3.3 V");
      expect(["No", "Unknown"], id).toContain(profile.fiveVoltTolerance);
    }
  });

  it("does not offer the RedBoard's radio serial pins as the ESP32-P4's UART", () => {
    const radio = board("sparkfun-iot-redboard-esp32-p4").pinout!.groups!.find((group) => group.label.startsWith("ESP32-C5"))!;
    expect(radio.pins.flatMap(busSignalsForPin)).toEqual([]);
  });

  it("never reads a secure or low-power bus as the main bus of the same number", () => {
    for (const id of sbcIds) {
      for (const pin of pinsOf(id)) {
        const low = (pin.aliases ?? []).filter((alias) => /^S_(TWI|UART)/.test(alias));
        const only = { ...pin, label: "X", aliases: low };
        expect(busSignalsForPin(only), `${id} pin ${pin.position}`).toEqual([]);
      }
    }
  });
});
