import { describe, expect, it } from "vitest";
import { boards, type Board, type Pin } from "@/lib/boards";
import { busSignalsForPin } from "@/lib/board-link";
import { getBoardDiscoveryProfile } from "@/lib/board-discovery";
import { boardPortrait } from "@/lib/board-portraits";
import { boardVisuals } from "@/lib/board-visuals";
import { validateBoardVisuals } from "@/lib/board-visual-validation";
import { classifySource } from "@/lib/source-trust";

// Row-for-row checks for the December 2026 vendor pass. Each expectation is
// written in the order the vendor's table gives it, so a later edit to
// boards.ts cannot quietly move a pin. Sources and commits:
// docs/board-additions-vendors-2026-12-24.md.

const nucleoIds = [
  "stm32-nucleo-c562re", "stm32-nucleo-c542rc", "stm32-nucleo-c092rc",
  "stm32-nucleo-u385rg-q", "stm32-nucleo-wba65ri",
];
const newIds = [
  ...nucleoIds, "nxp-frdm-mcxa346",
  "seeed-xiao-stm32c5", "seeed-xiao-nrf52840-plus", "seeed-xiao-esp32s3-plus",
  "weact-rp2350b-core", "weact-mspm0g3507-core", "weact-stm32h523-core",
  "weact-stm32c552-core", "weact-esp32-c5-a", "waveshare-esp32-c5-wifi6-kit",
  "heltec-wifi-lora-32-v4", "arduino-nano-xl-link",
];

function board(id: string): Board {
  const found = boards.find((candidate) => candidate.id === id);
  expect(found, `board ${id} is missing`).toBeDefined();
  return found!;
}

/** Pins in reading order: down the left row then the right, or group by group. */
function pinsOf(id: string): Pin[] {
  const pinout = board(id).pinout!;
  return pinout.pins
    ? [...pinout.pins.left, ...pinout.pins.right]
    : pinout.groups!.flatMap((group) => group.pins);
}
const groupPins = (id: string, label: string) =>
  board(id).pinout!.groups!.find((group) => group.label.startsWith(label))!.pins;

/** The chip pin behind each pad: a GPIO or port name, else the label. */
function chipPin(pin: Pin): string {
  return [pin.label, ...(pin.aliases ?? [])].find((name) => /^(GPIO\d+|P[A-E]\d+|P\d[._]\d+)$/.test(name)) ?? pin.label;
}
const chipPins = (pins: Pin[]) => pins.map(chipPin).join(" ");
const labels = (pins: Pin[]) => pins.map((pin) => pin.label).join(" ");
const warns = (id: string) => board(id).warnings.join("\n");

const unoPower = "NC IOREF NRST 3V3 5V GND GND VIN";

describe("December 2026 vendor boards", () => {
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

  // D0-D13, D14, D15, then A0-A5, in the order ST's connector tables list them.
  it.each([
    ["stm32-nucleo-c562re", "PB15 PB14 PA10 PB3 PC1 PB4 PB10 PA8 PA9 PC6 PC9 PA7 PA6 PA5", "PB7 PB6", "PA0 PA1 PA4 PB0 PC5 PC0"],
    ["stm32-nucleo-c542rc", "PB15 PB14 PA10 PB3 PC1 PB4 PB10 PA8 PA9 PC6 PC9 PA7 PA6 PA5", "PB7 PB6", "PA0 PA1 PA4 PB0 PC5 PC0"],
    ["stm32-nucleo-c092rc", "PB7 PB6 PA10 PC7 PB5 PB4 PC8 PA8 PA9 PB3 PA15 PA7 PA6 PA5", "PB9 PB8", "PA0 PA1 PA4 PB0 PC4 PC5"],
    ["stm32-nucleo-u385rg-q", "PA3 PA2 PC8 PB3 PB5 PB4 PB10 PA8 PC7 PC6 PC9 PA7 PA6 PA5", "PB14 PB13", "PA0 PA1 PA4 PB0 PC1 PC0"],
    ["stm32-nucleo-wba65ri", "PA11 PA12 PE0 PB13 PA3 PB14 PB0 PD14 PA10 PB11 PB9 PC3 PA9 PB10", "PB1 PB2", "PA4 PA6 PA2 PA1 PA5 PA0"],
  ])("maps %s to ST's connector tables", (id, digital, i2c, analog) => {
    const pins = pinsOf(id);
    expect(chipPins(pins)).toBe(`${digital} GND AREF ${i2c} ${unoPower.replace("NRST", "RESET")} ${analog}`);
    expect(pins.map((pin) => pin.label.split(" ")[0])).toEqual([
      ...Array.from({ length: 14 }, (_, i) => `D${i}`), "GND", "AREF", "D14", "D15",
      "NC", "IOREF", "RESET", "3V3", "5V", "GND", "GND", "VIN",
      "A0", "A1", "A2", "A3", "A4", "A5",
    ]);
  });

  it.each([
    ["seeed-xiao-stm32c5", "PA0 PA1 PA2 PA3 PB7 PB6 PA9", "PA10 PE2 PB0 PB15 3V3 GND VBUS", "PB8 PB9 PB5 PB13 PB14 CAN_H CAN_L BAT+ BAT- PA13 PA14 RST PH2 PA12 PA11 3V3 GND"],
    ["seeed-xiao-nrf52840-plus", "P0.02 P0.03 P0.28 P0.29 P0.04 P0.05 P1.11", "P1.12 P1.13 P1.14 P1.15 3V3 GND VBUS", "P0.15 P0.19 P1.01 P0.09 P0.10 P0.31 P1.03 P1.05 P1.07 BAT+ BAT- SWDIO SWCLK P0.18 GND"],
    ["seeed-xiao-esp32s3-plus", "GPIO1 GPIO2 GPIO3 GPIO4 GPIO5 GPIO6 GPIO43", "GPIO44 GPIO7 GPIO8 GPIO9 3V3 GND VBUS", "GPIO38 GPIO39 GPIO40 GPIO41 GPIO42 GPIO10 GPIO13 GPIO12 GPIO11 BAT+ BAT- EN GPIO20 GPIO19 GND"],
  ])("maps %s to Seeed's pin table, pads 1-7, 8-14, then the back", (id, left, right, back) => {
    const pins = pinsOf(id).sort((a, b) => Number(a.position) - Number(b.position));
    const name = (list: Pin[]) => chipPins(list).replace("BOOT", "PH2");
    expect(name(pins.slice(0, 7))).toBe(left);
    expect(name(pins.slice(7, 14))).toBe(right);
    expect(name(pins.slice(14))).toBe(back);
    expect(pins.map((pin) => pin.position)).toEqual(pins.map((_, i) => i + 1));
  });

  // Socket pin 1, 2, 3...: motor-control row on odd pins, Arduino row on even.
  it.each([
    ["J1", "P1_1 P2_3 P4_7 P2_2 P3_17 P3_31 P3_16 P3_14 P3_15 P4_7 P3_14 P3_1 P3_13 P3_17 P3_12 P3_22"],
    ["J2", "P2_7 P4_3 P1_10 P3_13 P3_30 P3_11 P1_4 P3_8 P2_4 P3_9 P1_6 P3_10 P1_14 GND P2_5 VDD_MCU_ANA P1_3 P1_8 P1_5 P1_9"],
    ["J3", "P3_31 P1_11 P1_13 VDD_BOARD P3_11 P1_29 P3_10 3V3 P3_9 5V P3_8 GND P3_1 GND P3_0 VIN"],
    ["J4", "P1_0 P1_14 P3_7 P2_5 P4_6 P2_7 RSHUNT_CURB_N P3_30 RSHUNT_CURC_P P1_0 RSHUNT_CURC_N P1_1"],
  ])("maps FRDM-MCXA346 %s to UM12348 Figure 13", (label, expected) => {
    const pins = groupPins("nxp-frdm-mcxa346", label);
    expect(chipPins(pins)).toBe(expected);
    expect(pins.map((pin) => pin.position)).toEqual(pins.map((_, i) => i + 1));
  });

  it("maps every RP2350B GPIO to the WeAct headers once", () => {
    const id = "weact-rp2350b-core";
    const h1 = Array.from({ length: 25 }, (_, n) => `GPIO${n}`).join(" ");
    expect(chipPins(groupPins(id, "H1"))).toBe(`VBUS 5V GND GND VREF ${h1}`);
    expect(chipPins(groupPins(id, "H2"))).toBe(
      "GND GND 3V3_EN GND 3V3 3V3 GPIO47 RUN GPIO45 GPIO46 GPIO43 GPIO44 GPIO41 GPIO42 GPIO39 GPIO40 GPIO37 GPIO38 GPIO35 GPIO36 GPIO33 GPIO34 GPIO31 GPIO32 GPIO29 GPIO30 GPIO27 GPIO28 GPIO25 GPIO26",
    );
    expect(labels(groupPins(id, "H4"))).toBe("3V3 SWDIO SWCLK GND");
    const gpios = pinsOf(id).map(chipPin).filter((name) => name.startsWith("GPIO"));
    expect(new Set(gpios).size).toBe(48);
    const analog = pinsOf(id).filter((pin) => pin.role === "adc").map(chipPin).sort();
    expect(analog).toEqual(["GPIO40", "GPIO41", "GPIO42", "GPIO43", "GPIO44", "GPIO45", "GPIO46", "GPIO47"]);
  });

  it.each([
    ["weact-mspm0g3507-core",
      "GND GND 5V 5V PA13 PA14 PA15 PA16 PA17 PA18 PA21 PA22 PA23 PA24 PA25 PA26 PA27 GND",
      "GND GND 3V3 3V3 PA12 PA11 PA10 PA9 PA8 PA7 PA6 PA5 PA4 PA3 NRST PA1 PA0 GND"],
    ["weact-stm32h523-core",
      "PB12 PB13 PB14 PB15 PA8 PA9 PA10 PA11 PA12 PA15 PB3 PB4 PB5 PB6 PB7 PB8 GND 5V GND 3V3",
      "5V GND 3V3 PB10 PB2 PB1 PB0 PA7 PA6 PA5 PA4 PA3 PA2 PA1 PA0 NRST PC15 PC14 PC13 VB"],
    ["weact-stm32c552-core",
      "PB12 PB13 PB14 PB15 PA8 PA9 PA10 PA11 PA12 PA15 PB3 PB4 PB5 PB6 PB7 PB8 PB9 5V GND 3V3",
      "5V GND 3V3 PB10 PB2 PB1 PB0 PA7 PA6 PA5 PA4 PA3 PA2 PA1 PA0 NRST PC15 PC14 PC13 PE2"],
    ["weact-esp32-c5-a",
      "3V3 RST GPIO2 GPIO3 GPIO0 GPIO1 GPIO6 GPIO7 GPIO8 GPIO9 GPIO10 GPIO26 GPIO25 5V GND NC",
      "GND GPIO11 GPIO12 GPIO24 GPIO23 NC / GPIO15 GPIO27 GPIO4 GPIO5 NC GPIO28 GND GPIO14 GPIO13 GND NC"],
    ["waveshare-esp32-c5-wifi6-kit",
      "3V3 RST GPIO2 GPIO3 GPIO0 GPIO1 GPIO6 GPIO7 GPIO8 GPIO9 GPIO10 GPIO26 GPIO25 5V GND VBAT",
      "GND GPIO11 GPIO12 GPIO24 GPIO23 NC / GPIO15 GPIO27 GPIO4 GPIO5 NC GPIO28 GND GPIO14 GPIO13 GND VBAT"],
    ["heltec-wifi-lora-32-v4",
      "GPIO7 GPIO6 GPIO5 GPIO4 GPIO3 GPIO2 GPIO1 GPIO38 GPIO39 GPIO40 GPIO41 GPIO42 GPIO45 GPIO46 GPIO37 3V3 3V3 GND",
      "GPIO19 GPIO20 GPIO21 GPIO26 GPIO48 GPIO47 GPIO33 GPIO34 GPIO35 GPIO36 GPIO0 RST GPIO43 GPIO44 Ve Ve 5V GND"],
  ])("maps %s to its silkscreen and schematic, left row then right, top to bottom", (id, left, right) => {
    const { pins } = board(id).pinout!;
    expect(chipPins(pins!.left)).toBe(left);
    expect(chipPins(pins!.right)).toBe(right);
  });

  it("maps the Nano XL Link to Arduino's pinout sheet, pin 1 upwards", () => {
    const id = "arduino-nano-xl-link";
    expect(chipPins(groupPins(id, "J3"))).toBe(
      "PA25 USB_FS_D+ 3V3 USB_FS_D- PB1 PC21 PB12 PC23 PA5 PC22 PA6 PC14 PA7 PB21 PA12 PB22 PA11 PD14 PA9 PD13 PA10 PD16 5V PD17 PA2 PA3 GND PD8 VIN PD9",
    );
    expect(chipPins(groupPins(id, "J4"))).toBe(
      "USB_HS_D+ PA24 USB_HS_D- PA27 GND PA26 ETH_TX+ PB24 ETH_TX- PA23 GND PD11 ETH_RX+ PB11 ETH_RX- PA20 GND PA21 LED_ACT PC20 NC PC19 CAN_H GND CAN_L RESET RS485 A PA1 RS485 B PA0",
    );
    expect(chipPins(groupPins(id, "Qwiic"))).toBe("GND 3V3 PB4 PB5");
  });

  it("records every place where two sources disagree", () => {
    // Arduino's sheet and schematic against its own Zephyr core.
    expect(warns("arduino-nano-xl-link")).toMatch(/A4 on PA12 and A5 on PA11\. The Arduino Zephyr core has them the other way round/);
    // ST's manual against Zephyr, and MB1841D against E and F.
    expect(warns("stm32-nucleo-u385rg-q")).toMatch(/MB1841D uses PB7 and PB6; MB1841E and F use PB14 and PB13/);
    expect(warns("stm32-nucleo-u385rg-q")).toMatch(/Zephyr's default map swaps the two/);
    expect(warns("nxp-frdm-mcxa346")).toMatch(/P2_7 .* Table 15 of the same manual says P2_8/);
    expect(warns("heltec-wifi-lora-32-v4")).toMatch(/GPIO46 on V4\.2, GPIO5 on V4\.3/);
    expect(warns("seeed-xiao-stm32c5")).toMatch(/D18.*D15.*PB14/);
    // No independent file exists for this one, and the record says so.
    expect(warns("weact-stm32c552-core")).toMatch(/Both sources for this map are WeAct's own/);
  });

  it("keeps the warnings that prevent damage", () => {
    expect(warns("stm32-nucleo-wba65ri")).toMatch(/Do not feed 3\.3 V or 5 V into the board from a shield/);
    expect(warns("stm32-nucleo-u385rg-q")).toMatch(/1\.8 V setting, 3\.3 V parts and shields are not compatible/);
    expect(warns("seeed-xiao-nrf52840-plus")).toMatch(/Keep P0\.14 low while a battery is connected/);
    expect(warns("heltec-wifi-lora-32-v4")).toMatch(/Fit the LoRa antenna before transmitting/);
    expect(warns("heltec-wifi-lora-32-v4")).toMatch(/Connect USB or the 5 V pin, never both/);
    expect(warns("waveshare-esp32-c5-wifi6-kit")).toMatch(/last pin of each row is VBAT/);
    expect(warns("nxp-frdm-mcxa346")).toMatch(/VIN takes 5-9 V/);
  });

  it("reads no board as 5 V tolerant, and only the JP5 board as switchable logic", () => {
    for (const id of newIds) {
      const profile = getBoardDiscoveryProfile(board(id));
      expect(profile.logicProfile, id).toBe(id === "stm32-nucleo-u385rg-q" ? "Mixed" : "3.3 V");
      expect(["No", "Unknown"], id).toContain(profile.fiveVoltTolerance);
    }
  });

  it("does not offer CAN, RS-485, or Ethernet bus lines as UART or I2C pins", () => {
    for (const id of ["seeed-xiao-stm32c5", "arduino-nano-xl-link"]) {
      const lines = pinsOf(id).filter((pin) => /CAN|RS485|ETH_/.test([pin.label, ...(pin.aliases ?? [])].join(" ")));
      expect(lines.length, id).toBeGreaterThan(5);
      expect(lines.flatMap(busSignalsForPin), id).toEqual([]);
    }
  });
});
