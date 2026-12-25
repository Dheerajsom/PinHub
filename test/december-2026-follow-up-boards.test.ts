import { describe, expect, it } from "vitest";
import { boards, type Board, type Pin } from "@/lib/boards";
import { busSignalsForPin } from "@/lib/board-link";
import { getBoardDiscoveryProfile } from "@/lib/board-discovery";
import { boardPortrait } from "@/lib/board-portraits";
import { fiveVoltCaution } from "@/lib/board-utilities";
import { boardVisuals } from "@/lib/board-visuals";
import { validateBoardVisuals } from "@/lib/board-visual-validation";
import { classifySource } from "@/lib/source-trust";

// Row-for-row checks for the boards the December 2026 vendor pass left out
// and this pass admitted. Each expectation follows the order of the vendor's
// table, drawing, or schematic, so a later edit to boards.ts cannot quietly
// move a pin. Sources and commits: docs/board-additions-vendors-2026-12-24.md.

const newIds = [
  "waveshare-rp2350-one", "waveshare-rp2350-tiny", "waveshare-rp2350b-plus-w",
  "waveshare-esp32-h2-zero", "waveshare-esp32-c5-zero", "waveshare-esp32-p4-eth", "waveshare-esp32-p4-wifi6",
  "nxp-frdm-mcxa266", "nxp-frdm-mcxa366", "arduino-ventuno-q", "heltec-wifi-lora-32-v4-r8",
  "m5stack-stamp-s3bat", "m5stack-stamp-s3a", "renesas-ek-ra4l1",
];

function board(id: string): Board {
  const found = boards.find((candidate) => candidate.id === id);
  expect(found, `board ${id} is missing`).toBeDefined();
  return found!;
}

function pinsOf(id: string): Pin[] {
  const pinout = board(id).pinout!;
  return pinout.pins
    ? [...pinout.pins.left, ...pinout.pins.right]
    : pinout.groups!.flatMap((group) => group.pins);
}
const groupPins = (id: string, label: string) => {
  const group = board(id).pinout!.groups!.find((candidate) => candidate.label.startsWith(label));
  expect(group, `${id} group ${label}`).toBeDefined();
  return group!.pins;
};

/** The chip pin behind each pad: a GPIO or port name (RP2, ESP32, STM32, NXP, Renesas), else the label. */
function chipPin(pin: Pin): string {
  return [pin.label, ...(pin.aliases ?? [])].find((name) => /^(GPIO\d+|P[A-K]\d+|P\d_\d+|P\d{3})$/.test(name)) ?? pin.label;
}
const chipPins = (pins: Pin[]) => pins.map(chipPin).join(" ");
const labels = (pins: Pin[]) => pins.map((pin) => pin.label).join(" ");
const positions = (pins: Pin[]) => pins.map((pin) => pin.position);
const gpios = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `GPIO${from + i}`).join(" ");
const warns = (id: string) => board(id).warnings.join("\n");

describe("December 2026 follow-up boards", () => {
  it("are all in the catalog with a validated diagram, a portrait, and an official source", () => {
    for (const id of newIds) {
      const found = board(id);
      expect(boardVisuals[id], `${id} visual`).toBeDefined();
      expect(boardPortrait(id), `${id} portrait`).toBeDefined();
      expect(
        found.sourceLinks.some((source) => classifySource(found.vendor, source.url) === "official"),
        `${id} official source`,
      ).toBe(true);
      expect(found.sourceLinks.every((source) => source.url.startsWith("https://")), `${id} HTTPS sources`).toBe(true);
    }
    const { errors, warnings } = validateBoardVisuals();
    expect(errors).toEqual([]);
    expect(warnings.filter((warning) => newIds.some((id) => warning.includes(`"${id}"`)))).toEqual([]);
  });

  it("gives every board unique pin positions within each connector", () => {
    for (const id of newIds) {
      const pinout = board(id).pinout!;
      const rows = pinout.pins ? [[...pinout.pins.left, ...pinout.pins.right]] : pinout.groups!.map((group) => group.pins);
      for (const row of rows) expect(new Set(positions(row)).size, id).toBe(row.length);
    }
  });

  // Waveshare RP2350 boards: schematic connector numbers, which the pinout drawings match.
  it("maps the RP2350-One to its schematic P1, P2, P3, and J2", () => {
    const id = "waveshare-rp2350-one";
    expect(chipPins(groupPins(id, "P1"))).toBe(`${gpios(0, 15)} ${gpios(26, 29)} 3V3 GND 5V`);
    expect(chipPins(groupPins(id, "P2"))).toBe(gpios(17, 21));
    expect(chipPins(groupPins(id, "P3"))).toBe(`${gpios(22, 25)} GND`);
    expect(labels(groupPins(id, "J2"))).toBe("SWCLK GND SWDIO");
    const reached = pinsOf(id).map(chipPin).filter((name) => name.startsWith("GPIO"));
    expect(new Set(reached).size).toBe(reached.length);
    expect(reached.sort()).toEqual(gpios(0, 29).split(" ").filter((name) => name !== "GPIO16").sort());
  });

  it("maps the RP2350-Tiny to its schematic P3, P1, P2, and J2", () => {
    const id = "waveshare-rp2350-tiny";
    expect(chipPins(groupPins(id, "P3"))).toBe(`${gpios(0, 15)} ${gpios(26, 29)} 3V3 GND 5V`);
    expect(chipPins(groupPins(id, "P1"))).toBe("3V3 GPIO23 GPIO22 GPIO21 GPIO20");
    expect(chipPins(groupPins(id, "P2"))).toBe("GND GPIO16 GPIO17 GPIO18 GPIO19");
    expect(groupPins(id, "P2")[1].note).toMatch(/RGB LED/);
    expect(labels(groupPins(id, "J2"))).toBe("SWCLK GND SWDIO");
  });

  it("maps the RP2350B-Plus-W to the Pico numbering, with GPIO40-42 in the GP26-28 places", () => {
    const id = "waveshare-rp2350b-plus-w";
    const left = groupPins(id, "Left");
    const right = groupPins(id, "Right");
    expect(positions(left)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(positions(right)).toEqual(Array.from({ length: 20 }, (_, i) => 40 - i));
    expect(chipPins(left)).toBe(
      "GPIO0 GPIO1 GND GPIO2 GPIO3 GPIO4 GPIO5 GND GPIO6 GPIO7 GPIO8 GPIO9 GND GPIO10 GPIO11 GPIO12 GPIO13 GND GPIO14 GPIO15",
    );
    expect(chipPins(right)).toBe(
      "VBUS VSYS GND 3V3_EN 3V3 ADC_VREF GPIO42 AGND GPIO41 GPIO40 RUN GPIO22 GND GPIO21 GPIO20 GPIO19 GPIO18 GND GPIO17 GPIO16",
    );
    expect(chipPins(groupPins(id, "Back"))).toBe(
      "GPIO24 GPIO32 GPIO25 GPIO33 GPIO26 GPIO34 GPIO27 GPIO35 GPIO28 GPIO43 GPIO29 GPIO44 GPIO30 GPIO45 GPIO31",
    );
    const analog = pinsOf(id).filter((pin) => pin.role === "adc").map(chipPin).sort();
    expect(analog).toEqual(["GPIO40", "GPIO41", "GPIO42", "GPIO43", "GPIO44", "GPIO45"]);
  });

  // Waveshare ESP32 boards.
  it.each([
    ["waveshare-esp32-h2-zero", "P8", "5V GND 3V3 GPIO0 GPIO1 GPIO2 GPIO3 GPIO4 GPIO5 GPIO10 GPIO11 GPIO12 GPIO13 GPIO14 GPIO22 GPIO25 GPIO23 GPIO24", "GPIO27 GPIO26 GPIO9 GPIO8"],
    ["waveshare-esp32-c5-zero", "H1", "5V GND 3V3 GPIO0 GPIO1 GPIO2 GPIO3 GPIO4 GPIO5 GPIO6 GPIO7 GPIO8 GPIO9 GPIO10 GPIO14 GPIO13 GPIO12 GPIO11", "GPIO23 GPIO24 GPIO25 GPIO28"],
  ])("maps %s to its schematic %s, pin 1 down the left edge, then the back test points", (id, connector, edge, back) => {
    const pads = groupPins(id, connector);
    expect(chipPins(pads)).toBe(edge);
    expect(positions(pads)).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    expect(chipPins(groupPins(id, "Back"))).toBe(back);
  });

  it.each([
    ["waveshare-esp32-p4-eth", "GPIO54 GPIO19 GND GPIO18 GPIO17 GPIO16 GPIO15 GND GPIO14 GPIO6 GPIO5 GPIO4 GND GPIO3 GPIO2 GPIO8 GPIO7 GND GPIO24 GPIO25"],
    ["waveshare-esp32-p4-wifi6", "GPIO52 GPIO51 GND GPIO31 GPIO30 GPIO29 GPIO28 GND GPIO50 GPIO49 GPIO5 GPIO4 GND GPIO3 GPIO2 GPIO8 GPIO7 GND GPIO24 GPIO25"],
  ])("maps %s to the Pico-numbered header in Waveshare's drawing and schematic", (id, left) => {
    expect(chipPins(groupPins(id, "Left"))).toBe(left);
    expect(positions(groupPins(id, "Left"))).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(chipPins(groupPins(id, "Right"))).toBe(
      "VBUS VSYS GND EN 3V3 GPIO20 GPIO21 GND GPIO22 GPIO23 RUN GPIO26 GND GPIO27 GPIO32 GPIO33 GPIO46 GND GPIO47 GPIO48",
    );
    expect(positions(groupPins(id, "Right"))).toEqual(Array.from({ length: 20 }, (_, i) => 40 - i));
    expect(labels(groupPins(id, "Left").slice(15, 17))).toBe("SCL SDA");
  });

  it("maps the P4 boards' small headers", () => {
    expect(labels(groupPins("waveshare-esp32-p4-eth", "J3"))).toBe("5V D- D+ GND");
    expect(labels(groupPins("waveshare-esp32-p4-eth", "H7"))).toBe("RJ78 RJ45 RJ36 RJ12 VCC GND");
    expect(labels(groupPins("waveshare-esp32-p4-wifi6", "P1"))).toBe("5V D- D+ GND");
    expect(labels(groupPins("waveshare-esp32-p4-wifi6", "H4"))).toBe("C6 IO9 GND C6 RXD C6 TXD");
  });

  // NXP's quick-start guides: socket pin 1, 2, 3..., FRDM row on odd pins, Arduino on even.
  const frdmShared = {
    J1: "P1_1 P2_3 P4_7 P2_2 P3_17 P3_31 P3_16 P3_14 P3_15 P4_7 P3_14 P3_1 P3_13 P3_17 P3_12 P3_22",
    J2: "P2_7 P4_3 P1_10 P3_13 P3_30 P3_11 P1_4 P3_8 P2_4 P3_9 P1_6 P3_10 P1_14 GND P2_5 VDDA P1_3 P1_8 P1_5 P1_9",
    J3: "P3_31 P1_11 P1_13 IOREF P3_11 P1_29 P3_10 3V3 P3_9 5V P3_8 GND P3_1 GND P3_0 VIN",
  };
  it.each([
    ["nxp-frdm-mcxa266", "P1_0 P1_14 P3_7 P2_5 P4_6 P2_7 P2_17 P3_30 P2_0 P1_0 P2_1 P1_1"],
    ["nxp-frdm-mcxa366", "P1_0 P1_14 P3_7 P2_5 P4_6 P2_7 P2_1 P3_30 P2_20 P1_0 P2_21 P1_1"],
  ])("maps %s J1-J4 to NXP's quick-start guide", (id, j4) => {
    for (const [label, expected] of Object.entries({ ...frdmShared, J4: j4 })) {
      const pins = groupPins(id, label);
      expect(chipPins(pins), `${id} ${label}`).toBe(expected);
      expect(positions(pins)).toEqual(pins.map((_, i) => i + 1));
    }
  });

  it("matches Zephyr's MCXAxx6 Arduino map on all 22 signal pins", () => {
    const zephyr: Record<string, string> = {
      D0: "P2_3", D1: "P2_2", D2: "P3_31", D3: "P3_14", D4: "P4_7", D5: "P3_1", D6: "P3_17", D7: "P3_22",
      D8: "P4_3", D9: "P3_13", D10: "P3_11", D11: "P3_8", D12: "P3_9", D13: "P3_10", D18: "P1_8", D19: "P1_9",
      A0: "P1_14", A1: "P2_5", A2: "P2_7", A3: "P3_30", A4: "P1_0", A5: "P1_1",
    };
    for (const id of ["nxp-frdm-mcxa266", "nxp-frdm-mcxa366"]) {
      const arduino = pinsOf(id).filter((pin) => /^[AD]\d+/.test(pin.label));
      expect(Object.fromEntries(arduino.map((pin) => [pin.label.split(" ")[0], chipPin(pin)])), id).toEqual(zephyr);
    }
  });

  it("maps the VENTUNO Q's UNO headers and JSPI to Arduino's pinout and schematic", () => {
    const id = "arduino-ventuno-q";
    expect(chipPins(groupPins(id, "JDIGITAL"))).toBe(
      "PB11 PB10 PB0 PB1 PB6 PB5 PB2 PB3 PB4 PB7 PB12 PB15 PB14 PB13 GND AREF PH12 PH11",
    );
    expect(chipPins(groupPins(id, "JANALOG"))).toBe("BOOT IOREF RESET 3V3 5V GND GND VIN PA4 PA5 PE12 PE13 PE14 PE15");
    expect(chipPins(groupPins(id, "JSPI"))).toBe("PF14 5V PC10 PC12 RESET GND");
    expect(positions(groupPins(id, "JDIGITAL"))).toEqual(Array.from({ length: 18 }, (_, i) => i + 1));
    // Short enough for the 80 px Signal column on a 360 px phone.
    expect(groupPins(id, "JDIGITAL").every((pin) => pin.label.length <= 10)).toBe(true);
  });

  it("maps the Heltec V4 R8 to its datasheet tables, with the same header layout as the V4", () => {
    const r8 = board("heltec-wifi-lora-32-v4-r8").pinout!.pins!;
    const v4 = board("heltec-wifi-lora-32-v4").pinout!.pins!;
    expect(chipPins(r8.left)).toBe(
      "GPIO7 GPIO6 GPIO5 GPIO4 GPIO3 GPIO2 GPIO1 GPIO38 GPIO39 GPIO40 GPIO41 GPIO42 GPIO45 GPIO46 GPIO37 3V3 3V3 GND",
    );
    expect(chipPins(r8.right)).toBe(
      "GPIO19 GPIO20 GPIO21 GPIO26 GPIO48 GPIO47 GPIO33 GPIO34 GPIO35 GPIO36 GPIO0 RST GPIO43 GPIO44 Ve Ve 5V GND",
    );
    expect(chipPins(r8.left)).toBe(chipPins(v4.left));
    expect(chipPins(r8.right)).toBe(chipPins(v4.right));
    const psram = [...r8.left, ...r8.right].filter((pin) => pin.role === "reserved").map(chipPin).sort();
    expect(psram).toEqual(["GPIO26", "GPIO33", "GPIO34", "GPIO35", "GPIO36", "GPIO37"]);
  });

  it("maps the Stamp-S3Bat to its schematic J3, J5, and H1", () => {
    const id = "m5stack-stamp-s3bat";
    expect(chipPins(groupPins(id, "J3"))).toBe("GPIO1 GPIO2 GPIO3 GPIO4 GPIO5 GND 5VOUT GPIO6 GPIO7");
    expect(chipPins(groupPins(id, "J5"))).toBe("5VIN 3V3 BAT GPIO8 GPIO9 GPIO10 GPIO11 WAKE GND");
    expect(chipPins(groupPins(id, "H1"))).toBe(
      "GPIO40 GPIO46 GPIO38 GPIO45 GPIO12 GPIO41 GPIO13 GPIO43 GPIO14 GPIO42 GPIO15 GPIO39 GPIO16 GND GPIO18 GPIO17 GPIO21 GPIO44 3V3 GPIO47 SYS_VBUS GND SYS_VBUS GPIO48",
    );
    expect(positions(groupPins(id, "H1"))).toEqual(Array.from({ length: 24 }, (_, i) => i + 1));
  });

  it("maps the Stamp-S3A to its schematic pads 1-28", () => {
    const id = "m5stack-stamp-s3a";
    expect(chipPins(groupPins(id, "Left"))).toBe(`${gpios(1, 10)} GND GPIO11 5V ${gpios(12, 15)}`);
    expect(chipPins(groupPins(id, "Right"))).toBe("3V3 GPIO46 GPIO43 GPIO42 GPIO44 GPIO41 EN GPIO40 GPIO0 GPIO39 GND");
    expect(positions(pinsOf(id)).sort((a, b) => a - b)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
  });

  it("maps the EK-RA4L1 Arduino headers to Table 21 of Renesas's manual", () => {
    const id = "renesas-ek-ra4l1";
    expect(labels(groupPins(id, "J18"))).toBe("NC IOREF RESET 3V3 5V GND GND VIN");
    expect(chipPins(groupPins(id, "J19"))).toBe("P510 P511 P512 P513 P003 P004");
    expect(chipPins(groupPins(id, "J23"))).toBe("P608 P115 P415 P414 P404 P405 P406 P107");
    expect(chipPins(groupPins(id, "J24"))).toBe("P602 P600 P204 P211 P210 P209 GND AREF P401 P400");
  });

  it("records every place where two sources disagree", () => {
    expect(warns("waveshare-esp32-c5-zero")).toMatch(/RGB LED on GP29.*GPIO27/);
    expect(warns("arduino-ventuno-q")).toMatch(/Zephyr core numbers them the other way round/);
    expect(warns("heltec-wifi-lora-32-v4-r8")).toMatch(/drive GPIO40 high .* active low/);
    expect(warns("heltec-wifi-lora-32-v4-r8")).toMatch(/drive GPIO37 high before reading the battery/);
    expect(warns("waveshare-rp2350b-plus-w")).toMatch(/Zephyr's board notes call GPIO0 the PSRAM chip select/);
    expect(warns("waveshare-rp2350-one")).toMatch(/Pico SDK's board file names GPIO23/);
    expect(warns("waveshare-rp2350-tiny")).toMatch(/Pico SDK's board file names GPIO23/);
  });

  it("keeps the warnings that prevent damage", () => {
    expect(warns("heltec-wifi-lora-32-v4-r8")).toMatch(/Fit the LoRa antenna before transmitting/);
    expect(warns("heltec-wifi-lora-32-v4-r8")).toMatch(/Connect USB or the 5 V pin, never both/);
    expect(warns("heltec-wifi-lora-32-v4-r8")).toMatch(/octal PSRAM\. Do not use them/);
    expect(warns("nxp-frdm-mcxa266")).toMatch(/VIN takes 5-9 V/);
    expect(warns("nxp-frdm-mcxa366")).toMatch(/VIN takes 5-9 V/);
    expect(warns("arduino-ventuno-q")).toMatch(/A0 and A1 are not 5 V tolerant/);
    expect(warns("waveshare-esp32-p4-eth")).toMatch(/Connect only a PoE module/);
    expect(warns("waveshare-rp2350b-plus-w")).toMatch(/GPIO40-GPIO42/);
  });

  it("reads no board as 5 V tolerant, and only the VENTUNO Q as mixed logic", () => {
    for (const id of newIds) {
      const profile = getBoardDiscoveryProfile(board(id));
      expect(profile.logicProfile, id).toBe(id === "arduino-ventuno-q" ? "Mixed" : "3.3 V");
      expect(["No", "Unknown"], id).toContain(profile.fiveVoltTolerance);
    }
  });

  it("does not offer CAN lines, PoE pairs, the ESP32-C6's pads, or USB lines as UART or I2C pins", () => {
    const lines = [
      ...groupPins("arduino-ventuno-q", "JDIGITAL").slice(4, 6),
      ...groupPins("waveshare-esp32-p4-eth", "H7"),
      ...groupPins("waveshare-esp32-p4-wifi6", "H4"),
      ...groupPins("waveshare-esp32-p4-eth", "J3"),
    ];
    expect(lines.flatMap(busSignalsForPin)).toEqual([]);
  });

  // Espressif's ESP32-H2 datasheet table 3-1 and ESP32-S3-PICO-1 datasheet
  // table 2-2 list these as strapping pins for the JTAG source.
  it("marks the JTAG-select strapping pins on the pin and in the warnings", () => {
    const h2 = groupPins("waveshare-esp32-h2-zero", "P8").find((pin) => pin.label === "GPIO25");
    expect(h2?.note).toMatch(/Strapping pin/);
    expect(warns("waveshare-esp32-h2-zero")).toMatch(/GPIO25 is also a strapping pin/);
    const s3 = groupPins("m5stack-stamp-s3bat", "J3").find((pin) => pin.label === "G3");
    expect(s3?.note).toMatch(/Strapping pin/);
    expect(warns("m5stack-stamp-s3bat")).toMatch(/G3 is also a strapping pin/);
  });

  // Raspberry Pi's datasheet calls RP2350 GPIOs 5 V tolerant while powered, and
  // Waveshare states no limit, so "not 5 V tolerant" had no source.
  it("does not claim a 5 V limit no source states for the Waveshare RP2350 boards", () => {
    for (const id of ["waveshare-rp2350-one", "waveshare-rp2350-tiny", "waveshare-rp2350b-plus-w"]) {
      expect(board(id).logicLevel, id).toBe("3.3 V GPIO");
      expect(fiveVoltCaution(board(id)), id).toBe("Treat as not 5 V tolerant");
    }
  });

  it("warns about the RP2350 A2 input erratum on every December RP2350 board", () => {
    for (const id of [
      "adafruit-metro-rp2350", "adafruit-fruit-jam", "sparkfun-thing-plus-rp2350", "sparkfun-pro-micro-rp2350",
      "sparkfun-iot-redboard-rp2350", "weact-rp2350b-core", "waveshare-rp2350-one", "waveshare-rp2350-tiny",
      "waveshare-rp2350b-plus-w",
    ]) expect(warns(id), id).toMatch(/A2 stepping .* erratum \(E9\)/);
  });
});
