// A product portrait is an identification aid. Coordinates are percentages of
// the case or PCB in this view. Header strips are landmarks; selectable pins
// always come from the independently sourced pinout, never from these shapes.
export type PartKind =
  | "chip"
  | "bga"
  | "memory"
  | "dip"
  | "hole"
  | "ethernet"
  | "lcd"
  | "touch-slider"
  | "dpad"
  | "joystick"
  | "shield"
  /** A second circuit board plugged onto the first, in the same scale. */
  | "daughterboard"
  | "posts-2x"
  | "keys"
  | "spreader"
  | "usb-a2"
  | "usb-a3"
  | "usb-b"
  | "micro-usb"
  | "mini-hdmi"
  | "micro-hdmi"
  | "displayport"
  | "hdmi-dp"
  | "usb"
  | "usb-c"
  | "hdmi"
  | "microsd"
  | "ribbon"
  | "mezzanine"
  | "jack"
  | "socket"
  | "header"
  | "header-2x"
  | "pads"
  | "test-pads"
  | "button"
  /** A tactile switch with a blue cap, as on ST's USER buttons. */
  | "button-blue"
  | "crystal"
  | "capacitor"
  | "battery-holder"
  | "led"
  | "screen"
  | "antenna"
  | "rf-socket"
  | "ceramic-antenna"
  | "sink"
  | "fan"
  | "camera"
  | "matrix"
  | "switches"
  | "digits"
  | "proto"
  | "jst"
  | "jst-sh"
  | "contacts";
export type Part = readonly [
  kind: PartKind,
  x: number,
  y: number,
  width: number,
  height: number,
  countOrMark?: number | string,
];
type Outline = "round" | "shield" | "case" | "beagle";
export type BoardPortrait = {
  aspect: number;
  color: string;
  outline: Outline;
  parts: Part[];
  /** Component-side top header, pin 1 on the inner row at the left.
   * Dimensions locate the centre of pin 2 in millimetres from the top left. */
  topHeader?: { boardWidth: number; firstX: number; outerY: number; columns: number };
  /** Breakable debugger section: the perforation's distance from the top, as a percentage. */
  snapOff?: number;
};

const black = "#323a40",
  blue = "#246086",
  teal = "#147b82",
  red = "#b53544";
const green = "#397953",
  white = "#e2e6df",
  purple = "#704588";
const usb: Part = ["micro-usb", -1, 31, 15, 38];
const processor: Part = ["chip", 44, 34, 19, 32];
const radio: Part = ["shield", 60, 20, 32, 60];
// The LiPo socket sits beside USB, in the pitches the short header leaves free.
const battery: Part = ["jst", 12, 1, 15, 22];
const usbC: Part = ["usb-c", -1, 31, 15, 38];
function board(aspect: number, color: string, parts: Part[], outline: Outline = "round"): BoardPortrait {
  return { aspect, color, parts, outline };
}

// Long modules are viewed with USB to the left. Row lengths vary by footprint.
function moduleBoard(
  aspect: number,
  color: string,
  parts: Part[],
  rows: number | Part[],
): BoardPortrait {
  const pads: Part[] = typeof rows === "number" ? [
    ["pads", 4, 3, 92, 10, rows],
    ["pads", 4, 87, 92, 10, rows],
  ] : rows;
  return board(aspect, color, [...pads, ...parts]);
}
// 16-pin and 12-pin rows; the short row ends level with the long one.
function feather(color: string, port: Part, ...parts: Part[]) {
  return moduleBoard(
    2.23,
    color,
    [port, battery, ...parts],
    [
      ["pads", 5, 88, 90, 8, 16],
      ["pads", 28, 4, 67, 8, 12],
    ],
  );
}
// ESP32 Feathers carry a module whose PCB antenna overhangs the far end.
const featherModule: Part[] = [["shield", 58, 22, 26, 56], ["antenna", 85, 22, 12, 56]];
function nano(...parts: Part[]) {
  return moduleBoard(2.5, teal, [usb, ...parts], 15);
}
const xiaoUsb: Part = ["usb-c", -3, 25, 42, 50];
const xiaoEndButtons: Part[] = [["button", 86, 18, 11, 16], ["button", 86, 66, 11, 16]];
const xiaoUsbButtons: Part[] = [["button", 18, 14, 10, 10], ["button", 18, 76, 10, 10]];
function xiao(...parts: Part[]) {
  return moduleBoard(1.18, black, [
    xiaoUsb, ["shield", 40, 16, 44, 68], ...parts,
  ], 7);
}
function qtPy(color: string, reset: Part, boot: Part, pixel: Part) {
  return moduleBoard(1.15, color, [
    ["usb-c", -3, 24, 40, 51], ["jst-sh", 77, 40, 24, 40],
    ["chip", 45, 40, 12, 13], reset, boot, pixel,
  ], 7);
}
function devkit(aspect: number, pins: number, ports: 1 | 2, mini = false, port: "micro-usb" | "usb-c" = "micro-usb") {
  const jacks: Part[] =
    ports === 2
      ? [
          [port, -1, 17, 12, 25],
          [port, -1, 58, 12, 25],
        ]
      : [usb];
  return moduleBoard(aspect, black, [
    ...jacks,
    ["button", 18, 18, 7, 13],
    ["button", 18, 69, 7, 13],
    ["chip", 29, 37, 12, 24],
    ["led", 28, 19, 4, 6],
    ["shield", mini ? 61 : 54, 20, mini ? 25 : 33, 60],
    ["antenna", 88, 22, 11, 55],
  ], pins);
}
function shieldBoard(aspect: number, color: string, ports: Part[], components: Part[], mega = false) {
  // Edge ports are given in UNO proportions; a Mega-size board (101.6 mm
  // against 68.6 mm) draws the same jack shorter along its length.
  const edgePorts = mega
    ? ports.map(([kind, x, y, w, h, detail]): Part => x <= 0 ? [kind, x, y, (w * 68.6) / 101.6, h, detail] : [kind, x, y, w, h, detail])
    : ports;
  // The two left-hand mounting holes, 15.2 mm and 14.0 mm in from the
  // USB edge, clear of the USB-B and barrel jack.
  const holes: Part[] = mega
    ? [["hole", 13, 4, 4, 5], ["hole", 11.8, 88, 4, 5]]
    : [["hole", 20.3, 4, 4, 5], ["hole", 18.4, 88, 4, 5]];
  const headers: Part[] = [
    ["header", 25, 4, 33, 7, 10],
    ["header", 62, 4, 29, 7, 8],
    ["header", 44, 89, 23, 7, 8],
    ["header", 71, 89, 20, 7, mega ? 8 : 6],
  ];
  if (mega) headers.push(["header-2x", 92, 10, 7, 78, 18]);
  return board(
    aspect,
    color,
    [...headers, ...holes, ...edgePorts, ...components],
    "shield",
  );
}
const barrel: Part = ["jack", -1, 73, 18, 19];
const usbB: Part = ["usb-b", -2, 12, 23, 22];
const smallUsb: Part = ["micro-usb", -1, 17, 13, 13];
const smallUsbC: Part = ["usb-c", -1, 17, 13, 13];
// STM32 Nucleo boards, ST-LINK end at the top. Every Nucleo-64 carries its
// headers at the same places so that shields fit, so they are shared. The
// percentages are measured from the MB1136 top-layout figure in UM1724
// (70 x 82.5 mm): ST morpho CN7/CN10 (2 x 19) on the edges, Arduino CN6 (8)
// and CN8 (6) inside on the left, CN5 (10) and CN9 (8) inside on the right.
const nucleo64Frame: Part[] = [
  ["header-2x", 2.9, 37, 7.4, 58.5, 19],
  ["header-2x", 89.7, 37, 7.4, 58.5, 19],
  ["header", 13.7, 49.2, 3.6, 24.6, 8],
  ["header", 13.7, 75.8, 3.6, 18.5, 6],
  ["header", 82.3, 37.6, 3.6, 30.8, 10],
  ["header", 82.3, 70.4, 3.6, 24.6, 8],
  ["hole", 13.1, 31.8, 4.6, 3.9],
  ["hole", 81.1, 33.1, 4.6, 3.9],
  ["hole", 60, 93.8, 4.6, 3.9],
];
// The blue USER (B1) and black RESET (B2) switches sit side by side just
// below the ST-LINK section on every Nucleo-64 in the catalog.
const nucleo64Buttons: Part[] = [
  ["button-blue", 33.7, 31.2, 9.2, 7.8],
  ["button", 57, 31.2, 9.3, 7.8],
];
type Nucleo64 = "mb1136" | "mb1367" | "mb1717" | "mb1814" | "mb2213" | "mb2046" | "mb1841";
function nucleo64(layout: Nucleo64): BoardPortrait {
  const parts: Record<Nucleo64, Part[]> = {
    // UM1724 Figure: mini-B ST-LINK USB right of centre, SWD header CN4 at the
    // left, CN2 jumpers beside crystal X1, and a perforated ST-LINK section.
    mb1136: [
      ["usb", 61, -1, 12, 10],
      ["chip", 44, 13, 10, 9],
      ["crystal", 33, 15, 4.5, 12],
      ["header", 10, 9.5, 3, 19, 6],
      ["header-2x", 29.5, 4, 4.5, 9.5, 2],
      ["header", 45, 2, 6, 3, 2],
      ["led", 84, 5, 3, 4.5],
      ["header", 60, 40.4, 9.7, 3.4, 3],
      ["header", 44.6, 47.7, 8, 3.4, 2],
      ["led", 61.5, 51, 3, 2],
      ["chip", 36, 61.8, 20.5, 17.4],
      ["crystal", 36.6, 86, 13.7, 5.3],
    ],
    // STLINK-V3E boards (MB1367): one piece, no perforation. Positions are
    // read from ST's product photos, so only the arrangement is claimed.
    mb1367: [
      ["usb", 44, -1, 11, 7],
      ["bga", 27, 8, 13, 11],
      ["header", 10, 9.5, 3, 15, 5],
      ["header-2x", 66, 8, 7, 13, 4],
      ["led", 84, 5, 3, 4.5],
      ["header", 44.6, 47.7, 8, 3.4, 2],
      ["chip", 38, 61.8, 18, 15.3],
    ],
    // MB1717 (NUCLEO-C031C6) product photo: micro-B ST-LINK USB right of
    // centre, five-pin SWD CN3, CN2 jumpers, a perforated ST-LINK section,
    // JP5 power selector and JP6 IDD, and an LQFP48 target.
    mb1717: [
      ["usb", 61.5, -1, 9, 7],
      ["chip", 44.3, 13.6, 10.3, 8.8],
      ["header", 13, 10.5, 3, 16, 5],
      ["header-2x", 30.5, 3, 4.5, 10.5, 2],
      ["header", 45, 2.5, 6, 3, 2],
      ["led", 76.5, 6, 3, 3],
      ["header-2x", 58, 40, 13.8, 6.5, 4],
      ["header", 46.5, 47, 6, 3, 2],
      ["chip", 44.3, 61.3, 10.3, 8.8],
    ],
    // MB1814 (NUCLEO-H503RB) product photo: USB-C for the ST-LINK at the top
    // and for the user at the bottom, a DEBUG connector, JP5 power selector,
    // and no perforation.
    mb1814: [
      ["usb-c", 62, -1, 12, 11],
      ["usb-c", 26, 87, 12, 14],
      ["header-2x", 9.5, 16, 8, 14, 5],
      ["header", 17, 2, 11, 3, 4],
      ["header", 34, 2, 7, 3, 2],
      ["bga", 36, 11, 13.5, 11],
      ["header-2x", 80, 15, 7, 14, 5],
      ["led", 81, 3, 3, 3],
      ["header", 44.5, 50, 6, 3, 2],
      ["chip", 42, 61.5, 17, 14.5],
    ],
    // MB2213 (NUCLEO-C562RE, C542RC), UM3615 Figure 5: STLINK-V3EC, a small
    // BOOT switch beside USER, and the user USB-C and CAN FD terminal below.
    mb2213: [
      ["usb-c", 54, -1, 13, 10],
      ["bga", 25, 11, 14, 13],
      ["header-2x", 3.5, 16, 7, 10, 5],
      ["header-2x", 89, 11.5, 6.5, 14, 4],
      ["led", 74, 3, 3, 3],
      ["led", 81.5, 3, 3, 3],
      ["button", 21, 34, 6, 4.5],
      ["header", 70, 32.5, 6.5, 3, 2],
      ["chip", 42, 54, 16.5, 14.5],
      ["usb-c", 21, 91, 12.5, 12],
      ["jst", 38.6, 89, 13.6, 11],
      ["header", 55, 89, 3, 4.5, 2],
    ],
    // MB2046 (NUCLEO-C092RC), UM3353 Figure 4. The CAN FD connector is an
    // unpopulated footprint, so it is not drawn.
    mb2046: [
      ["usb-c", 55, -1, 13, 10],
      ["chip", 40.5, 12.5, 11, 10],
      ["header-2x", 2.5, 15.5, 9, 11, 5],
      ["header-2x", 19.5, 9, 7.5, 20, 7],
      ["header-2x", 91, 12, 6, 13, 4],
      ["led", 84, 4, 3, 3],
      ["button", 21.5, 35, 6, 4],
      ["chip", 45, 30, 9.5, 7.5],
      ["header", 71.5, 33, 7, 3, 2],
      ["chip", 45, 55, 14, 12.5],
      ["usb-c", 21, 91, 13, 12],
    ],
    // MB1841 (NUCLEO-U385RG-Q), UM3062 Figure 5: supply jumpers JP4 and JP5
    // sit between the switches and the MCU.
    mb1841: [
      ["usb-c", 62, -1, 13, 13],
      ["bga", 35, 12.5, 14.5, 12.5],
      ["header-2x", 4.5, 17, 9, 11, 5],
      ["header-2x", 80, 16, 7, 16, 5],
      ["led", 80, 4, 4, 4],
      ["led", 87, 4, 4, 4],
      ["chip", 28.5, 45, 5.5, 8],
      ["header", 43.5, 51, 7.5, 3, 2],
      ["header", 52.5, 51, 11.5, 3, 4],
      ["chip", 41, 65, 18, 15],
      ["usb-c", 25.5, 91, 13, 12],
    ],
  };
  return {
    ...board(70 / 82.5, white, [...nucleo64Frame, ...nucleo64Buttons, ...parts[layout]]),
    ...(layout === "mb1136" || layout === "mb1717" ? { snapOff: layout === "mb1136" ? 29.8 : 27.8 } : {}),
  };
}

// NUCLEO-H753ZI (MB1364), measured from the UM2407 mechanical drawing
// (Figure 6, 70 x 133.34 mm). The STLINK-V3E section is not breakable. The
// Zio sockets are two-row: CN7 starts higher than CN8 on the opposite edge,
// and CN9 and CN10 end level. B1 USER (blue), the user USB, the RJ45 jack
// and B2 RESET (black) run along the bottom edge in that order.
const nucleo144: BoardPortrait = board(70 / 133.34, white, [
  ["usb", 64, -1, 12, 5],
  ["header", 23, 0.9, 14.5, 2.1, 4],
  ["header", 41, 0.9, 7.3, 2.1, 2],
  ["led", 80.5, 2, 3, 2.5],
  ["header-2x", 4.5, 6.1, 9.5, 9.3, 5],
  ["bga", 34.2, 6.1, 14.6, 7.5],
  ["header-2x", 79.1, 7.6, 7.1, 7.5, 4],
  ["hole", 13.3, 19.8, 4.7, 2.5],
  ["hole", 82.2, 20.7, 4.7, 2.5],
  ["header", 14.3, 22.9, 3.6, 3.8, 2],
  // ST morpho CN11 and CN12 (2 x 35) with the CN16 and CN15 ground pairs.
  ["header-2x", 3.3, 22.9, 7.3, 66.9, 35],
  ["header", 3.3, 89.9, 7.3, 1.9, 2],
  ["header-2x", 89.4, 22.9, 7.3, 66.9, 35],
  ["header", 89.4, 89.9, 7.3, 1.9, 2],
  // Zio CN8 (2 x 8) and CN9 (2 x 15) on the left, CN7 (2 x 10) and CN10 (2 x 17) on the right.
  ["header-2x", 13.8, 30.6, 7.3, 15.2, 8],
  ["header-2x", 13.8, 47.7, 7.3, 28.6, 15],
  ["header-2x", 79, 23.7, 7.3, 19.1, 10],
  ["header-2x", 79, 43.9, 7.3, 32.4, 17],
  ["chip", 35.3, 38.9, 29.3, 15.4],
  ["hole", 60.4, 58.8, 4.7, 2.5],
  ["chip", 49, 66.2, 8, 4.3],
  ["hole", 15.2, 77, 4.7, 2.5],
  ["hole", 79.9, 77, 4.7, 2.5],
  ["chip", 50, 79, 15.5, 5.5],
  ["button-blue", 6.7, 92.9, 9, 4.6],
  ["usb", 23.5, 95.3, 12, 5],
  ["ethernet", 51.5, 91.4, 23.7, 10.5],
  ["button", 85, 92.9, 9, 4.6],
]);

// Nucleo-32 (MB1180/MB1430), USB end to the left: the ST-LINK chip behind
// the USB, the target LQFP32 past the middle, and the RESET switch on the far
// end, per ST's NUCLEO-F303K8 pinout photo.
const nucleo32: BoardPortrait = moduleBoard(50.6 / 18.6, white, [
  ["usb", -1, 29, 11, 40],
  ["chip", 30, 37, 9, 26],
  ["chip", 52, 26, 15, 48],
  ["button", 92, 34, 8, 32],
], [
  ["pads", 16, 2, 72, 10, 15],
  ["pads", 16, 88, 72, 10, 15],
]);
function sbc(aspect: number, color: string, parts: Part[]) {
  return board(aspect, color, [
    ["header-2x", 6, 3, 62, 9, 20],
    ["hole", 2, 2, 3, 4],
    ["hole", 2, 90, 3, 4],
    ...parts,
  ]);
}
const ethernet: Part = ["ethernet", 77, 65, 24, 28];
const twinUsb: Part[] = [
  ["socket", 82, 8, 19, 21],
  ["socket", 82, 37, 19, 21],
];
const hdmi: Part = ["hdmi", 39, 87, 17, 14];
const memory: Part = ["memory", 51, 32, 13, 25];
const soc: Part = ["bga", 29, 38, 20, 26];
function fpga(aspect: number, color: string, extras: Part[]) {
  return board(aspect, color, [["chip", 42, 35, 21, 28], ...extras]);
}
const pmods: Part[] = [
  ["header-2x", 8, 1, 17, 9, 6],
  ["header-2x", 29, 1, 17, 9, 6],
  ["header-2x", 52, 1, 17, 9, 6],
  ["header-2x", 75, 1, 17, 9, 6],
];
function lattice(color: string) {
  return fpga(1, color, [
    ["usb", -1, 41, 12, 14],
    ["proto", 13, 8, 73, 15],
    ["proto", 14, 75, 72, 15],
    ["proto", 83, 27, 9, 45],
    ["chip", 17, 41, 13, 16],
  ]);
}
function nordic(aspect: number, modem = false) {
  return board(aspect, blue, [
    usb,
    ["chip", 18, 39, 14, 22],
    [modem ? "shield" : "chip", 64, 37, 15, 24],
    ["header", 37, 10, 46, 6],
    ["header", 46, 78, 36, 6],
    ["header", 46, 90, 48, 5],
    ["button", 39, 55, 6, 10],
    ["button", 48, 55, 6, 10],
    ["antenna", 85, 23, 11, 23],
  ]);
}
const portraitModels: Record<string, BoardPortrait> = {};
function models(ids: string[], portrait: BoardPortrait) {
  for (const id of ids) portraitModels[id] = portrait;
}

// Component side, GPIO along the north edge. See docs/board-portraits-2026-12-16.md
// for the photographed revisions. A stacked Type A housing has two openings.
const piGreen = "#138258";
const piHoles: Part[] = [
  ["hole", 1, 2, 6, 9], ["hole", 69.5, 2, 6, 9],
  ["hole", 1, 89, 6, 9], ["hole", 69.5, 89, 6, 9],
];
const piFrame: Part[] = [...piHoles, ["posts-2x", 8, 1.5, 60, 9.5, 20]];
const piPower: Part = ["usb-c", 7.5, 87, 11, 16];
const piDisplay: Part = ["ribbon", 1, 33, 5, 38];
const piUsb3: Part = ["usb-a3", 83, 35, 19, 25, 2];
const piUsb2: Part = ["usb-a2", 83, 3, 19, 25, 2];
const piLan: Part = ["ethernet", 77, 68, 25, 29];
const piRadio: Part = ["shield", 9, 14, 12, 22];

function classicPi(compact: boolean, chip?: string, wirelessPlus = false) {
  // A+ uses the same connector centres on a 65 mm rather than 85 mm PCB.
  const scale = compact ? 85 / 65 : 1;
  const parts: Part[] = [
    ...piFrame, piDisplay,
    ["micro-usb", 8, 90, 9.5, 13], ["hdmi", 29, 82, 18, 21],
    ["ribbon", 51, 59, 5, 39], ["jack", 59, 76, 8, 27],
    [wirelessPlus ? "spreader" : "bga", 23, 30, 18, 27, chip],
  ];
  if (wirelessPlus) {
    parts.push(piRadio);
    if (!compact) parts.push(["posts-2x", 66, 14, 6, 9, 2]);
  }
  if (compact) {
    parts.push(["usb-a2", 59, 30, 19, 26, 1]);
  } else {
    parts.push(piUsb2, ["usb-a2", 83, 35, 19, 25, 2], piLan, ["chip", 61, 36, 11, 17]);
  }
  return board((compact ? 65 : 85) / 56, piGreen, parts.map(
    ([kind, x, y, w, h, detail]) => [kind, x * scale, y, w * scale, h, detail],
  ));
}
models(["raspberry-pi-1-model-a-plus"], classicPi(true, "BCM2835"));
models(["raspberry-pi-1-model-b-plus"], classicPi(false, "BCM2835"));
// Multiple CPU revisions share these outlines. Don't print one universal mark.
models(["raspberry-pi-2-model-b", "raspberry-pi-3-model-b"], classicPi(false));
models(["raspberry-pi-3-model-a-plus"], classicPi(true, "BCM2837B0", true));
models(["raspberry-pi-3-model-b-plus"], classicPi(false, "BCM2837B0", true));
models(["raspberry-pi-4-model-b"], board(85 / 56, piGreen, [
  ...piFrame, piRadio, piPower, piDisplay, ["posts-2x", 66, 14, 6, 9, 2],
  ["spreader", 25, 29, 18, 27, "BCM2711"], ["memory", 46, 24, 13, 26],
  ["ethernet", 77, 2, 25, 29], piUsb3, ["usb-a2", 83, 68, 19, 25, 2],
  ["micro-hdmi", 29, 88, 9, 15], ["micro-hdmi", 45, 88, 9, 15],
  ["ribbon", 54.5, 59, 5, 39], ["jack", 63, 76, 6, 27],
]));
models(["raspberry-pi-5"], board(85 / 56, piGreen, [
  ...piFrame, piRadio, piPower, piUsb2, piUsb3, piLan,
  ["posts-2x", 68, 78, 6, 9, 2], ["jst-sh", 77, 1, 4, 9],
  ["spreader", 30, 44, 20, 31, "BCM2712"], ["memory", 31, 21, 18, 18],
  ["bga", 62, 27, 14, 21, "RP1"], ["ribbon", 1, 37, 4, 20],
  ["micro-hdmi", 26, 88, 8, 15], ["micro-hdmi", 42, 88, 8, 15],
  ["ribbon", 56, 71, 4, 28], ["ribbon", 63, 71, 4, 28], ["button", -1, 73, 4, 6],
]));
function piZero(wireless: boolean, second = false) {
  const parts: Part[] = [
    ["hole", 2, 4, 7, 15], ["hole", 91, 4, 7, 15],
    ["hole", 2, 81, 7, 15], ["hole", 91, 81, 7, 15],
    ["pads", 11, 3, 78, 8, 20], ["pads", 11, 12, 78, 8, 20],
    ["microsd", -1, 28, 19, 41], ["mini-hdmi", 10, 71, 18, 32],
    ["micro-usb", 58, 82, 12, 21], ["micro-usb", 78, 82, 12, 21],
    ["ribbon", 94, 23, 6, 52], ["bga", 31, 29, 21, 44, second ? "RP3A0" : "BCM2835"],
  ];
  if (wireless) parts.push(second ? ["shield", 55, 29, 20, 40] : ["chip", 57, 34, 9, 19]);
  return board(65 / 30, piGreen, parts);
}
models(["raspberry-pi-zero"], piZero(false)); // v1.3 with CSI
models(["raspberry-pi-zero-w"], piZero(true));
models(["raspberry-pi-zero-2-w"], piZero(true, true));

function pico(chip: string, wireless: boolean) {
  const parts: Part[] = [
    ["micro-usb", -2, 31, 12, 38], ["button", 18, 59, 8, 15],
    ["led", 7, 72, 2, 5], ["chip", 18, 30, 5, 15],
    ["chip", wireless ? 39 : 45, 33, 14, 34, chip],
    ["hole", 2, 16, 5, 12], ["hole", 2, 72, 5, 12],
    ["hole", 93, 16, 5, 12], ["hole", 93, 72, 5, 12],
  ];
  if (wireless) parts.push(["shield", 65, 23, 20, 54], ["test-pads", 59, 17, 5, 36, 3]);
  else parts.push(["test-pads", 95, 32, 5, 36, 3], ["crystal", 65, 54, 4, 15]);
  return moduleBoard(51 / 21, piGreen, parts, [["pads", 0, 1, 100, 12, 20], ["pads", 0, 87, 100, 12, 20]]);
}
models(["raspberry-pi-pico"], pico("RP2040", false));
models(["raspberry-pi-pico-w"], pico("RP2040", true));
models(["raspberry-pi-pico-2"], pico("RP2350", false));
models(["raspberry-pi-pico-2-w"], pico("RP2350", true));

// Top of the closed keyboard computer. Rear I/O and internal parts aren't visible.
models(["raspberry-pi-400"], board(286 / 122, "#f5f4f3", [["keys", 2, 8, 96, 88, 78]], "case"));
models(["raspberry-pi-500"], board(286 / 122, "#f5f4f3", [["keys", 2, 8, 96, 88, 78]], "case"));
models(["raspberry-pi-500-plus"], board(312 / 123.06, "#f5f4f3", [["keys", 1, 4, 98, 93, 84]], "case"));

// See the catalog's model-specific product pages and pinout drawings. Layouts
// shared below retain only features common to the named physical variants.
models(
  ["arduino-uno-rev3"],
  shieldBoard(
    1.29,
    teal,
    [usbB, barrel],
    [
      ["dip", 41, 61, 51, 17, "ATmega328P"],
      ["chip", 25, 30, 8, 11, "ATmega16U2"],
      ["button", 3, 3, 7, 9], ["crystal", 21, 46, 16, 9],
      ["hole", 93, 30, 5, 6], ["hole", 93, 83, 5, 6],
      ["led", 38, 19, 3, 2], ["led", 38, 30, 3, 2], ["led", 38, 35, 3, 2],
      ["led", 79, 40, 3, 2],
      ["capacitor", 23, 77, 8, 10], ["capacitor", 33, 77, 8, 10],
      ["posts-2x", 22, 12, 10, 9, 3], ["posts-2x", 91, 41, 7, 14, 3],
    ],
  ),
);
models(["arduino-uno-r4-minima"], shieldBoard(1.29, teal, [smallUsbC, barrel], [processor]));
models(
  ["arduino-uno-r4-wifi"],
  shieldBoard(
    1.29,
    teal,
    [smallUsbC, barrel],
    [
      ["shield", 19, 50, 18, 24],
      ["matrix", 49, 49, 35, 31, 12],
      ["chip", 64, 24, 16, 20],
    ],
  ),
);
models(
  ["arduino-uno-q"],
  shieldBoard(
    1.29,
    blue,
    [smallUsbC],
    [
      ["shield", 18, 59, 18, 24],
      ["chip", 41, 19, 21, 27],
      ["matrix", 45, 58, 43, 22],
    ],
  ),
);
models(["arduino-leonardo"], shieldBoard(1.29, teal, [smallUsb, barrel], [processor]));
models(["arduino-zero"], shieldBoard(1.29, teal, [smallUsb, ["micro-usb", -1, 40, 13, 13], barrel], [processor]));
models(["arduino-mega-2560-rev3"], shieldBoard(1.9, teal, [usbB, barrel], [
  ["chip", 45, 36, 15, 27, "ATmega2560"], ["chip", 18, 26, 6, 11],
  ["button", 2, 1, 6, 10], ["crystal", 17, 43, 9, 6],
  ["capacitor", 16, 78, 5, 9], ["capacitor", 23, 78, 5, 9],
  ["header-2x", 18, 11, 7, 9, 3], ["header-2x", 64, 43, 8, 9, 3],
], true));
models(
  ["arduino-giga-r1-wifi"],
  shieldBoard(
    1.9,
    blue,
    [smallUsbC, ["socket", -1, 46, 16, 18], barrel],
    [processor, ["shield", 17, 66, 15, 15]],
    true,
  ),
);
models(
  ["arduino-due"],
  shieldBoard(1.9, teal, [smallUsb, ["micro-usb", -1, 41, 12, 13], barrel], [processor], true),
);
models(["arduino-nano"], moduleBoard(2.5, teal, [["usb", -1, 30, 17, 40], processor, ["button", 29, 37, 9, 24], ["header-2x", 82, 27, 13, 46, 3]], 15));
models(
  ["arduino-nano-every"],
  moduleBoard(2.5, teal, [
    usb, ["button", 21, 40, 9, 21], ["chip", 39, 26, 8, 18],
    ["chip", 64, 33, 16, 36, "ATmega4809"], ["led", 33, 61, 4, 7], ["led", 39, 61, 4, 7],
  ], 15),
);
models(
  ["arduino-nano-r4"],
  moduleBoard(2.5, blue, [usbC, ["chip", 34, 22, 26, 55], ["button", 68, 36, 8, 20], ["jst", 84, 26, 15, 48]], 15),
);
models(["arduino-nano-33-iot", "arduino-nano-rp2040-connect"], nano(["chip", 29, 34, 16, 32], radio));
models(
  ["arduino-nano-33-ble", "arduino-nano-33-ble-sense", "arduino-nano-33-ble-sense-rev2"],
  nano(["button", 24, 40, 9, 20], radio),
);
models(
  ["arduino-nano-esp32"],
  moduleBoard(2.5, teal, [
    usbC,
    ["button", 26, 35, 9, 21],
    ["shield", 43, 24, 32, 51],
    ["antenna", 78, 25, 16, 48],
  ], 15),
);
models(["arduino-nano-matter"], moduleBoard(2.5, blue, [usbC, ["chip", 38, 32, 16, 35], ["shield", 68, 28, 22, 43]], 15));
models(["arduino-micro"], moduleBoard(2.66, teal, [usb, processor, ["button", 79, 31, 12, 34]], 17));
models(["arduino-pro-mini"], moduleBoard(1.83, blue, [processor, ["button", 76, 37, 13, 26]], 12));
models(["arduino-mkr-zero"], moduleBoard(2.46, teal, [
  usb, ["jst", 14, 17, 14, 22], ["button", 30, 44, 8, 18],
  ["chip", 54, 36, 13, 31, "SAMD21"], ["microsd", 78, 22, 22, 55],
], 14));
models(
  ["arduino-mkr-wifi-1010", "arduino-mkr-1000-wifi"],
  moduleBoard(2.46, teal, [usb, ["chip", 34, 32, 16, 35], radio], 14),
);
models(
  ["arduino-mkr-wan-1310"],
  moduleBoard(2.72, teal, [
    usb,
    ["chip", 33, 36, 13, 28],
    ["shield", 59, 26, 24, 52],
    ["button", 84, 48, 7, 14],
  ], 14),
);
models(["arduino-portenta-h7"], moduleBoard(2.45, black, [usbC, processor, ["chip", 72, 31, 17, 37]], 14));
models(
  ["arduino-nicla-sense-me"],
  moduleBoard(1, black, [
    ["micro-usb", -2, 40, 25, 28],
    ["shield", 60, 16, 25, 28],
    ["chip", 44, 54, 22, 22],
  ], 8),
);

models(["adafruit-feather-rp2040"], feather(black, usbC, ["chip", 40, 33, 18, 38, "RP2040"], ["chip", 68, 37, 10, 24], ["button", 22, 61, 7, 13], ["jst-sh", 86, 30, 12, 40]));
models(["adafruit-feather-rp2350"], feather(black, usbC, ["chip", 42, 32, 17, 38, "RP2350"], ["chip", 67, 37, 10, 24], ["button", 22, 61, 7, 13], ["jst-sh", 86, 30, 12, 40]));
models(["adafruit-feather-m0-express", "adafruit-feather-m4-express"], feather(black, usb, ["chip", 39, 34, 16, 35], ["chip", 57, 31, 7, 23], ["proto", 68, 27, 24, 49], ["button", 23, 61, 7, 13]));
models(
  ["adafruit-feather-esp32-v2", "adafruit-feather-esp32-s2", "adafruit-esp32-s3-feather"],
  feather(black, usbC, ["jst-sh", 31, 30, 9, 26], ...featherModule),
);
models(["adafruit-feather-nrf52840-express"], feather(blue, usb, radio));
models(["adafruit-kb2040"], moduleBoard(1.85, purple, [usbC, processor, ["jst-sh", 82, 33, 17, 34]], 13));
models(
  ["adafruit-itsybitsy-m4", "adafruit-itsybitsy-rp2040"],
  moduleBoard(1.96, black, [usb, processor, ["chip", 70, 32, 12, 21]], 14),
);
models(
  ["adafruit-qt-py-esp32-s2", "adafruit-qt-py-esp32-c3", "adafruit-qt-py-esp32-s3"],
  qtPy(purple, ["button", 44, 61, 15, 17], ["button", 61, 61, 15, 17], ["led", 62, 28, 9, 9]),
);
models(["adafruit-qt-py-rp2040"], qtPy(black, ["button", 79, 20, 16, 17], ["button", 46, 64, 20, 19], ["led", 64, 23, 9, 9]));
models(["adafruit-metro-m4-express"], shieldBoard(1.29, purple, [smallUsb, barrel], [processor]));
models(
  ["adafruit-metro-esp32-s3"],
  shieldBoard(1.29, black, [smallUsbC, barrel], [["shield", 18, 46, 21, 29], ["microsd", 73, 55, 19, 21]]),
);
models(["adafruit-grand-central-m4-express"], shieldBoard(1.9, black, [smallUsb, barrel], [processor], true));
// Component-side layouts from the front pinout sheets linked by Seeed.
// https://wiki.seeedstudio.com/SeeedStudio_XIAO_Series_Introduction/
models(["seeed-xiao-samd21"], moduleBoard(1.18, black, [
  xiaoUsb, ["shield", 41, 16, 55, 68], ["test-pads", 17, 17, 12, 5, 2],
  ["led", 10, 77, 5, 5], ["led", 20, 77, 5, 5], ["led", 30, 77, 5, 5],
], 7));
models(["seeed-xiao-rp2040", "seeed-xiao-rp2350", "seeed-xiao-ra4m1"], xiao(
  ...xiaoEndButtons, ["led", 87, 44, 11, 12], ["led", 29, 17, 5, 5],
));
models(["seeed-xiao-esp32c3", "seeed-xiao-esp32c5"], xiao(
  ...xiaoEndButtons, ["rf-socket", 87, 43, 11, 14], ["led", 29, 17, 5, 5],
));
models(["seeed-xiao-esp32c6"], xiao(
  ...xiaoUsbButtons, ["rf-socket", 87, 65, 11, 14], ["ceramic-antenna", 89, 17, 9, 33],
));
models(["seeed-xiao-esp32s3"], xiao(
  ...xiaoUsbButtons, ["rf-socket", 86, 66, 12, 14], ["mezzanine", 90, 16, 7, 40],
));
models(["seeed-xiao-nrf52840", "seeed-xiao-nrf52840-sense"], xiao(
  ["button", 12, 76, 11, 11], ["led", 13, 16, 5, 5], ["ceramic-antenna", 89, 51, 8, 24],
));
models(["seeed-xiao-mg24"], xiao(
  ["button", 16, 75, 11, 11], ["led", 21, 17, 5, 5],
  ["ceramic-antenna", 89, 16, 9, 35], ["rf-socket", 86, 65, 12, 15],
));
models(["seeed-xiao-nrf54l15", "seeed-xiao-nrf54lm20a"], moduleBoard(1.18, black, [
  xiaoUsb, ["shield", 39.5, 16, 33.5, 68], ["button", 75, 19, 10, 15], ["button", 75, 64, 10, 15],
  ["rf-socket", 87, 65, 11, 14], ["led", 18, 16, 5, 5],
], 7));
models(["seeed-xiao-esp32s3-sense"], moduleBoard(1.18, black, [
  xiaoUsb, ["camera", 22, 24, 43, 52], ["ribbon", 88, 10, 11, 80], ["ribbon", 65, 28, 9, 44],
], 7));
// 30-pin carrier as pictured in the LAFVIN ESP32 kit guide, p. 8.
// The USB bridge varies between carriers, so leave the package unmarked.
models(["esp32-devkit-v1"], moduleBoard(1.94, black, [
  ["button", 3, 16, 8, 15], ["button", 3, 69, 8, 15], ["chip", 20, 39, 12, 22],
  ["micro-usb", -1, 36, 12, 28], ["shield", 52, 20, 35, 60, "ESP32-WROOM-32"], ["antenna", 88, 20, 11, 60],
], [["pads", 5, 3, 90, 10, 15], ["pads", 5, 87, 90, 10, 15]]));
models(["esp32-devkitc"], devkit(1.94, 19, 1));
models(["nodemcu-devkit-v1"], devkit(1.94, 15, 1));
models(["esp32-s3-devkitc-1"], devkit(2.45, 22, 2));
models(["esp32-c6-devkitc-1", "esp32-c61-devkitc-1", "esp32-c5-devkitc-1"], devkit(2.45, 16, 2, false, "usb-c"));
models(["esp32-s3-devkitm-1"], devkit(2.2, 22, 2, true));
models(["esp32-c6-devkitm-1", "esp32-h2-devkitm-1"], devkit(2.2, 15, 2, true, "usb-c"));
models(["esp32-c3-devkitm-1", "esp8684-devkitm-1"], devkit(1.93, 15, 1, true));
models(["esp32-s2-devkitm-1"], devkit(1.93, 21, 1, true));
models(["esp32-c3-devkitc-02"], devkit(2.02, 15, 1));
models(["esp32-s2-saola-1"], devkit(2.02, 21, 1));
models(
  ["esp32-p4-function-ev-board"],
  board(1.37, black, [
    ["usb-c", 28, 90, 9, 11], ["usb-c", 42, 90, 9, 11], ["usb-c", 55, 90, 9, 11],
    ["ethernet", 78, 72, 21, 29], ["usb-a2", 5, 75, 15, 26, 1],
    processor,
    ["header-2x", 8, 3, 67, 10, 20],
  ]),
);

// G071RB and G0B1RE share the MB1136 arrangement in ST's product photos.
models(
  [
    "stm32-nucleo-f401re",
    "stm32-nucleo-f103rb",
    "stm32-nucleo-f446re",
    "stm32-nucleo-l476rg",
    "stm32-nucleo-g071rb",
    "stm32-nucleo-g0b1re",
    "stm32-nucleo-f411re",
    "stm32-nucleo-f072rb",
    "stm32-nucleo-f091rc",
    "stm32-nucleo-f303re",
    "stm32-nucleo-f334r8",
    "stm32-nucleo-l053r8",
    "stm32-nucleo-l073rz",
    "stm32-nucleo-l152re",
  ],
  nucleo64("mb1136"),
);
models(["stm32-nucleo-g431rb", "stm32-nucleo-g474re"], nucleo64("mb1367"));
models(["stm32-nucleo-c031c6"], nucleo64("mb1717"));
models(["stm32-nucleo-h503rb"], nucleo64("mb1814"));
models(["stm32-nucleo-h753zi"], nucleo144);
models(["stm32-nucleo-l432kc", "stm32-nucleo-g431kb", "stm32-nucleo-f303k8"], nucleo32);
// STM32F4DISCOVERY (MB997), from ST's top-view photo (66 x 97 mm): ST-LINK
// mini-B and SWD header at the top, P1/P2 (2 x 25) on the long edges, USER
// (blue) and RESET (black) below the LQFP100, then the audio jack and the
// micro-AB OTG connector on the bottom edge.
models(
  ["stm32f4-discovery"],
  board(66 / 97, green, [
    ["usb", 43.5, -1, 13, 6],
    ["header", 4.3, 10, 4.3, 12.7, 6],
    ["led", 23, 7, 3, 2],
    ["crystal", 28.5, 13.6, 10, 3.7],
    ["chip", 40, 12.7, 14, 9.1],
    ["header-2x", 73, 15.5, 5.6, 8.1, 2],
    ["header-2x", 7, 31.8, 7.7, 65.5, 25],
    ["header-2x", 85.3, 31.8, 7.7, 65.5, 25],
    ["crystal", 40, 32.7, 11, 2.8],
    ["chip", 34.5, 41, 25, 16.3, "STM32F4"],
    ["button-blue", 27, 62.7, 6.5, 4.6],
    ["button", 65, 62.7, 6.5, 4.6],
    ["chip", 45.5, 72, 7, 4.5],
    ["jack", 21, 83, 11, 18],
    ["usb", 48.5, 94, 13, 7],
  ]),
);
models(
  ["stm32f103-blue-pill"],
  moduleBoard(2.31, blue, [usb, ["chip", 44, 34, 19, 32, "STM32F103"], ["header-2x", 72, 22, 14, 22, 3], ["button", 69, 61, 10, 16], ["crystal", 27, 35, 9, 28], ["header", 95, 30, 4, 40, 4]], 20),
);
models(
  ["weact-black-pill-stm32f411"],
  moduleBoard(2.55, black, [usbC, ["chip", 44, 34, 19, 32, "STM32F411"], ["button", 23, 21, 7, 15], ["button", 23, 63, 7, 15], ["crystal", 33, 40, 6, 17], ["header", 95, 30, 4, 40, 4]], 20),
);
models(["nordic-nrf52840-dk", "nordic-nrf52-dk", "nordic-nrf5340-dk"], nordic(1.87));
models(["nordic-nrf9160-dk"], nordic(2.36, true));

models(["teensy-40"], moduleBoard(2, green, [usb, processor, ["button", 78, 35, 11, 25]], 14));
models(["teensy-32"], moduleBoard(2, green, [usb, ["chip", 45, 21, 29, 56], ["button", 83, 34, 11, 28]], 14));
models(["teensy-lc"], moduleBoard(2, green, [usb, ["chip", 56, 30, 21, 42], ["button", 84, 37, 9, 24]], 14));
models(
  ["teensy-41"],
  moduleBoard(3.38, green, [
    ["micro-usb", -1, 30, 10, 40],
    ["bga", 38, 17, 20, 66, "i.MX RT1062"],
    ["button", 67, 38, 8, 24], ["microsd", 81, 17, 20, 66],
    ["test-pads", 13, 68, 20, 13, 5], ["test-pads", 22, 15, 8, 12, 2],
    ["test-pads", 22, 28, 8, 12, 2], ["test-pads", 22, 41, 8, 12, 2],
  ], 24),
);
models(
  ["sparkfun-redboard-qwiic"],
  shieldBoard(1.29, red, [smallUsb, barrel], [processor, ["jst", 67, 59, 12, 14]]),
);
models(
  ["sparkfun-redboard-turbo"],
  shieldBoard(1.29, red, [smallUsb, barrel], [processor, ["chip", 64, 50, 9, 10]]),
);
models(
  ["sparkfun-redboard-artemis-atp"],
  shieldBoard(
    1.96,
    red,
    [smallUsbC, barrel],
    [
      ["shield", 24, 32, 21, 28],
      ["chip", 65, 50, 11, 16],
      ["jst", 79, 33, 12, 11],
    ],
    true,
  ),
);
// Both boards use the Pro Micro footprint, with different component layouts.
// https://learn.sparkfun.com/tutorials/pro-micro-rp2040-hookup-guide/hardware-overview
models(["sparkfun-pro-micro"], moduleBoard(1.85, red, [
  usb, ["chip", 23, 35, 9, 22], ["chip", 47, 34, 19, 34, "ATmega32U4"],
  ["crystal", 81, 37, 12, 25], ["led", 15, 21, 5, 7], ["led", 20, 71, 5, 7],
], 12));
models(["sparkfun-pro-micro-rp2040"], moduleBoard(1.85, red, [
  ["usb-c", -2, 27, 22, 47], ["memory", 27, 33, 15, 32], ["bga", 49, 34, 20, 34, "RP2040"],
  ["crystal", 70, 54, 7, 12], ["jst-sh", 81, 32, 19, 37],
  ["button", 86, 15, 9, 13], ["button", 86, 73, 9, 13], ["led", 54, 18, 6, 10],
], 12));
models(
  ["sparkfun-esp32-thing"],
  // Vendor guide and catalog disagree on row length. Leave both strips uncounted.
  moduleBoard(2.3, red, [usb, ["jst", 14.5, 16, 15, 22], processor, ["antenna", 83, 20, 13, 57]], [
    ["pads", 4, 3, 92, 10], ["pads", 4, 87, 92, 10],
  ]),
);
models(["sparkfun-thing-plus-rp2040"], feather(red, usbC, processor, ["microsd", 74, 26, 20, 46]));
models(["sparkfun-thing-plus-esp32-wroom-usbc"], feather(red, usbC, ["shield", 56, 22, 28, 56], ["antenna", 85, 22, 12, 56]));
models(["particle-argon", "particle-boron"], feather("#365966", usb, radio, ["button", 33, 51, 8, 14]));
models(
  ["particle-photon-2"],
  feather(black, usb,
    ["button", 26, 30, 7, 15],
    ["shield", 47, 25, 25, 50],
    ["rf-socket", 78, 44, 6, 13],
  ),
);
// LOLIN D1 mini V4.0, USB end at left in portrait coordinates.
// https://www.wemos.cc/en/latest/d1/d1_mini.html
models(["lolin-d1-mini"], moduleBoard(34.2 / 25.6, blue, [
  ["usb-c", -1, 30, 22, 40], ["jst-sh", 0, 72, 10, 16], ["button", 1, 12, 10, 8],
  ["chip", 50, 48, 16, 23, "ESP8266EX"], ["chip", 50, 19, 15, 20],
  ["chip", 25, 46, 16, 34, "CH340"], ["crystal", 52, 76, 10, 9],
  ["antenna", 82, 17, 17, 62], ["hole", 90, 2, 9, 12], ["hole", 90, 86, 9, 12],
], 8));
models(["lolin-s2-mini"], moduleBoard(1.34, purple, [usbC, processor, ["antenna", 76, 25, 18, 52]], 8));
models(
  ["lilygo-t-display-s3"],
  board(2.64, black, [usbC, ["screen", 14.5, 6, 80.5, 83], ["button", 5, 78, 5, 12]]),
);
models(
  ["waveshare-rp2040-zero", "waveshare-rp2350-zero"],
  moduleBoard(1.31, blue, [
    ["usb-c", -2, 24, 38, 51],
    ["chip", 48, 35, 23, 30],
    ["button", 77, 20, 13, 17],
    ["button", 77, 64, 13, 17],
  ], 9),
);
models(
  ["waveshare-rp2350-plus"],
  moduleBoard(2.43, blue, [usbC, processor, ["button", 21, 23, 8, 15], ["button", 21, 62, 8, 15]], 20),
);
models(["milkv-duo"], moduleBoard(2.43, green, [usbC, processor, ["ribbon", 69, 22, 8, 55]], 20));
models(
  ["milkv-duo-s-v12"],
  board(1.19, green, [
    ["header-2x", 9, 3, 82, 12, 13],
    ["header-2x", 9, 85, 82, 12, 13],
    ["ethernet", 72, 20, 29, 34],
    ["usb-c", -1, 40, 14, 20],
    ["chip", 44, 34, 22, 25],

  ]),
);
models(
  ["silabs-xg24-explorer-kit"],
  board(1.9, black, [
    usbC,
    processor,
    ["header", 53, 21, 36, 8],
    ["header", 53, 72, 36, 8],
    ["antenna", 82, 39, 13, 20],
  ]),
);
models(
  ["ti-msp-exp430g2et-launchpad"],
  board(1.22, red, [
    ["usb", 14, -1, 16, 16],
    ["chip", 42, 12, 15, 19],
    ["header", 12, 40, 6, 49, 10],
    ["header", 82, 40, 6, 49, 10],
    ["dip", 34, 47, 22, 38],
    ["button", 3, 90, 9, 9],
  ]),
);
models(
  ["ti-lp-mspm0g3507"],
  board(1.93, red, [
    usb,
    ["chip", 23, 38, 15, 28],
    ["chip", 67, 35, 15, 28],
    ["header", 48, 8, 43, 8],
    ["header", 48, 83, 43, 8],
    ["button", 79, 59, 6, 10],
  ]),
);
models(
  ["ti-ek-tm4c123gxl-launchpad"],
  board(0.83, red, [
    ["usb", 15, -1, 18, 10],
    ["chip", 39, 12, 20, 15],
    ["chip", 38, 55, 23, 19],
    ["header-2x", 4, 37, 11, 50, 10],
    ["header-2x", 85, 37, 11, 50, 10],
    ["button", 13, 89, 9, 7],
    ["button", 77, 89, 9, 7],
  ]),
);
models(
  ["nxp-frdm-kl25z"],
  board(1.50, black, [
    ["usb", -1, 17, 13, 16],
    ["usb", -1, 65, 13, 16],
    processor,
    ["header", 20, 5, 32, 7, 10], ["header", 55, 5, 24, 7, 8],
    ["header", 28, 89, 24, 7, 8], ["header", 55, 89, 24, 7, 8],
    ["touch-slider", 81, 17, 16, 68],
  ]),
);

models(["banana-pi-bpi-m5"], sbc(1.52, blue, [
  soc, memory, ["usb-a3", 82, 8, 19, 21, 2], ["usb-a3", 82, 37, 19, 21, 2],
  ethernet, ["usb-c", 8, 88, 11, 14], ["hdmi", 27, 85, 18, 17], ["jack", 57, 81, 8, 21],
]));
models(["banana-pi-bpi-m2-zero"], board(65 / 30, blue, [
  ["header-2x", 11, 3, 78, 16, 20], ["microsd", -1, 25, 19, 41],
  ["shield", 22, 27, 18, 39], ["bga", 47, 25, 21, 45], ["memory", 72, 25, 14, 45],
  ["mini-hdmi", 11, 75, 16, 27], ["micro-usb", 58, 81, 11, 21],
  ["micro-usb", 77, 81, 11, 21], ["ribbon", 92, 25, 6, 47],
]));
// Orange Pi Zero 2W user manual §§1.4–1.5, rotated with GPIO at the top.
models(["orange-pi-zero-2w"], {
  ...board(65 / 30, blue, [
    ["hole", 2.5, 5, 6, 13], ["hole", 91.5, 5, 6, 13],
    ["hole", 2.5, 82, 6, 13], ["hole", 91.5, 82, 6, 13],
    ["microsd", -1, 25, 15, 38], ["memory", 18, 27, 17, 43],
    ["bga", 37, 25, 21, 45, "H618"], ["chip", 59, 48, 7, 15],
    ["shield", 72, 27, 18, 39], ["ribbon", 94, 25, 6, 45],
    ["mini-hdmi", 10, 75, 18, 27], ["usb-c", 58, 75, 14, 27], ["usb-c", 77.5, 75, 14, 27],
  ]),
  topHeader: { boardWidth: 65, firstX: 8.4, outerY: 2.2, columns: 20 },
});
function radxaZero(ethernet: boolean) {
  return board(65 / 30, green, [
    ["header-2x", 11, 3, 78, 16, 20],
    ["bga", 37, 28, 19, 39], ["memory", 58, 29, 11, 36],
    ["micro-hdmi", 18, 81, 12, 20], ["usb-c", 53, 83, 14, 18], ["usb-c", 77, 83, 14, 18],
    ethernet ? ["ethernet", -1, 22, 18, 55] : ["shield", 10, 30, 16, 33],
  ]);
}
models(["radxa-zero-3w"], radxaZero(false));
models(["radxa-zero-3e"], radxaZero(true));
models(["radxa-rock-3a"], sbc(1.54, green, [
  ["bga", 45, 22, 21, 31, "RK3568"], ["memory", 18, 21, 15, 26],
  ...twinUsb, ethernet, ["usb-c", 7, 85, 12, 16], ["hdmi", 27, 85, 19, 17],
  ["jack", 55, 80, 7, 22], ["ribbon", 0, 30, 5, 38],
]));
models(["radxa-rock-5b"], board(1.39, green, [
  ["header-2x", 5, 2, 51, 7, 20], ["spreader", 24, 28, 21, 29, "RK3588"],
  ["memory", 8, 31, 13, 22], ["usb-c", 8, 90, 9, 12], ["jack", 20, 83, 6, 19],
  ["hdmi", 28, 84, 15, 18], ["ethernet", 46, 80, 16, 22],
  ["usb-a3", 66, 82, 13, 20, 2], ["usb-a2", 82, 82, 13, 20, 2],
]));
// Orange Pi 3B user manual, component side and 40-pin interface diagram.
models(["orange-pi-3b"], {
  ...board(85 / 56, blue, [
    ["hole", 1, 2, 6, 9], ["hole", 70, 2, 6, 9],
    ["hole", 1, 89, 6, 9], ["hole", 70, 89, 6, 9],
    ["bga", 40, 28, 22, 33, "RK3566"], ["memory", 64, 22, 12, 27],
    ["shield", 9, 19, 16, 25], ["ribbon", 0, 30, 6, 41],
    ["socket", 84, 8, 19, 24], ["socket", 84, 39, 19, 24], ethernet,
    ["usb-c", 7, 88, 11, 15], ["hdmi", 30, 85, 19, 19],
    ["jack", 63, 81, 7, 22], ["ribbon", 48, 77, 15, 6], ["jst", 21, 83, 7, 11],
  ]),
  topHeader: { boardWidth: 85, firstX: 7.9, outerY: 2.2, columns: 20 },
});
// Orange Pi 5 V1.3.2, component side. The 5 Plus has a different PCB.
// Manufacturer's top view and pin definition:
// https://www.orangepi.org/html/hardWare/computerAndMicrocontrollers/details/Orange-Pi-5.html
models(["orange-pi-5"], {
  ...board(100 / 62, "#236796", [
    ["hole", 0.6, 0.5, 5, 8], ["hole", 94.4, 0.5, 5, 8],
    ["hole", 0.6, 91.5, 5, 8], ["hole", 94.4, 91.5, 5, 8],
    ["hole", 25, 12.5, 6, 9.5], ["hole", 68, 19, 5, 8],
    ["hole", 67.5, 77.5, 6, 9.5], ["hole", 68, 0.5, 5, 8],
    ["header", 48.5, 0.9, 7.5, 4.5, 3],
    ["led", 59.4, 5.7, 1.7, 2.2], ["led", 62.2, 5.7, 1.7, 2.2],
    ["microsd", 0, 12, 14.6, 24],
    ["bga", 37.2, 37.5, 17.3, 28.2, "RK3588S"],
    ["memory", 39, 18, 15.3, 16.5, "LPDDR4X"],
    ["memory", 25.1, 37.5, 10.4, 24.6, "LPDDR4X"],
    ["chip", 6.8, 47.3, 7.6, 11.6, "RK806"],
    ["chip", 64.2, 44, 5.1, 9.8], ["chip", 72, 45.3, 5.7, 8.5],
    ["button", 19.2, 29, 3, 8], ["button", 14.1, 75.2, 3, 8],
    ["button", -0.7, 72, 4.4, 7.4],
    ["socket", 85.2, 12, 20.2, 21.8],
    ["ethernet", 81, 42, 24, 26.7], ["socket", 88, 77.4, 16.2, 10.4],
    ["usb-c", 7, 90.4, 9, 12], ["jack", 18.9, 80.2, 6.6, 23.8],
    ["hdmi", 30.2, 85, 15, 20.5], ["usb-c", 50.2, 88.3, 9.4, 14],
    ["ribbon", 61.5, 91.5, 20, 8.5], ["ribbon", 84.2, 92.8, 8.6, 5],
    ["ribbon", 66.7, 63.5, 9, 4.8], ["jst", 81.7, 71, 4.3, 12.3],
  ]),
  topHeader: { boardWidth: 100, firstX: 11.2, outerY: 1.5, columns: 13 },
});
// Orange Pi 5 Plus user manual §§1.5, 3.16. With the 40-pin header at
// the top, the HDMI connectors and twin Ethernet jacks face left.
models(["orange-pi-5-plus"], {
  ...board(75 / 100, "#315c97", [
    ["hole", 89, 8, 6, 4.5], ["hole", 89, 92, 6, 4.5],
    ["hole", 27, 12, 6, 4.5], ["hole", 84, 53, 6, 4.5],
    ["bga", 40, 28, 28, 21, "RK3588"], ["memory", 49, 13.5, 21, 10],
    ["memory", 72, 29, 14, 16], ["chip", 49, 62, 12, 9],
    ["socket", -2, 2, 23, 14], ["hdmi", -1, 20, 18, 13],
    ["hdmi", -1, 35, 18, 13], ["hdmi", -1, 50, 18, 13],
    ["ethernet", -2, 69, 24, 14], ["ethernet", -2, 84, 24, 14],
    ["usb-c", 0, 98.5, 11, 4], ["socket", 81, 69, 21, 15],
    ["jack", 89, 16, 12, 7], ["jst", 60, 8, 9, 5], ["ribbon", 28, 88, 40, 5],
  ]),
  topHeader: { boardWidth: 75, firstX: 22.5, outerY: 2.1, columns: 20 },
});
function libre(usb: "usb-a2" | "usb-a3", ...chips: Part[]) {
  return sbc(1.52, white, [
    ...chips, [usb, 82, 8, 19, 21, 2], [usb, 82, 37, 19, 21, 2], ethernet, hdmi,
    [usb === "usb-a3" ? "usb-c" : "micro-usb", 9, 87, 12, 14],
  ]);
}
models(["libre-computer-le-potato", "libre-computer-tritium-h5"], libre("usb-a2", soc, memory));
models(["libre-computer-alta"], libre("usb-a3", soc, memory));
models(["libre-computer-solitude"], libre("usb-a3", ["sink", 23, 29, 32, 39]));
// Hardkernel board-detail photos. Show the fitted cooler on C4. M1 and N2+
// are turned 180° to face the I/O toward the viewer, processors underneath.
models(["odroid-c4"], board(85 / 56, red, [
  ...piFrame, ["sink", 18, 23, 45, 52], ["chip", 66, 25, 11, 16],
  ["usb-a3", 82, 3, 21, 27, 2], ["usb-a3", 82, 36, 21, 27, 2], ethernet,
  ["jack", 7, 81, 10, 21], ["micro-usb", 23, 92, 9, 10], ["hdmi", 45, 82, 18, 20],
  ["jst", 0, 58, 6, 22],
]));
models(["odroid-m1"], board(90 / 122, green, [
  ["posts-2x", 93, 7, 6, 43, 20], ["battery-holder", 12, 10, 26, 20],
  ["ribbon", 65, 39, 24, 4], ["ribbon", 72, 20, 13, 4], ["mezzanine", 4, 53, 8, 18],
  ["jack", 1, 90, 9, 12], ["usb-a3", 18, 85, 17, 19, 2], ["usb-a2", 39, 85, 17, 19, 2],
  ["hdmi", 61, 89, 17, 13], ["ethernet", 82, 83, 18, 20],
  ["jack", 83, -2, 7, 9], ["jst", 0, 7, 6, 10], ["jst", 0, 19, 6, 9],
  ["hole", 1, 1, 5, 4], ["hole", 93, 1, 5, 4], ["hole", 1, 74, 5, 4], ["hole", 93, 74, 5, 4],
]));
models(["odroid-n2-plus"], board(1, blue, [
  ["posts-2x", 93, 8, 6, 56, 20], ["battery-holder", 61, 41, 24, 23],
  ["memory", 20, 20, 17, 10], ["memory", 20, 40, 17, 10], ["chip", 48, 62, 11, 11],
  ["jack", 2, 89, 9, 13], ["usb-a3", 19, 82, 16, 20, 2], ["usb-a3", 39, 82, 16, 20, 2],
  ["hdmi", 61, 88, 17, 14], ["ethernet", 81, 77, 19, 25],
  ["jack", 82, -2, 8, 14], ["micro-usb", 66, -1, 9, 6], ["microsd", 8, 7, 13, 8],
  ["jst", 0, 9, 5, 13], ["hole", 1, 1, 5, 5], ["hole", 94, 1, 5, 5],
]));
models(["pine64-rockpro64"], board(1.68, "#223f49", [
  ["header-2x", 32, 2, 43, 7, 20], ["spreader", 39, 27, 19, 32, "RK3399"],
  ["hdmi", -1, 16, 13, 17], ["ethernet", -1, 39, 17, 23], ["jack", -1, 74, 12, 14],
  ["socket", 89, 13, 12, 16], ["usb-a2", 89, 34, 12, 19, 2], ["jack", 90, 76, 11, 11],
  ["ribbon", 12, 7, 15, 5], ["ribbon", 12, 16, 15, 5], ["socket", 36, 90, 30, 9],
]));
models(["pine64-quartz64-model-b"], sbc(1.52, black, [
  soc, memory, ...twinUsb, ethernet, hdmi, ["usb-c", 9, 87, 11, 15],
]));
models(["khadas-vim4"], board(1.44, black, [
  ["header-2x", 35, 88, 60, 9, 20], ["bga", 48, 35, 20, 27, "A311D2"],
  ["shield", 4, 37, 17, 25], ["usb-a3", 1, -1, 17, 22, 1], ["ethernet", 23, -1, 18, 24],
  ["hdmi", 45, -1, 17, 17], ["usb-c", 67, -1, 10, 14], ["usb-a2", 82, -1, 16, 22, 1],
  ["micro-hdmi", 13, 90, 9, 12],
]));
models(["starfive-visionfive-2"], board(1.41, black, [
  ["header-2x", 7, 2, 52, 8, 20], ["spreader", 34, 36, 19, 26, "JH7110"],
  ["memory", 35, 13, 19, 16], ["ribbon", 1, 13, 5, 21], ["ribbon", 1, 40, 5, 21],
  ["ribbon", 94, 16, 5, 24], ["usb-c", 83, -1, 10, 12],
  ["socket", 12, 76, 15, 26], ["socket", 31, 76, 15, 26], ["hdmi", 50, 74, 9, 28],
  ["ethernet", 62, 74, 17, 28], ["ethernet", 82, 74, 17, 28],
]));
models(["beagley-ai"], sbc(1.52, black, [
  ["shield", 9, 22, 17, 24], ["memory", 29, 22, 12, 24], ["spreader", 49, 21, 19, 28, "AM67A"],
  ["usb-a3", 82, 4, 19, 25, 2], ["usb-a3", 82, 36, 19, 25, 2], ethernet,
  ["usb-c", 9, 87, 11, 15], ["micro-hdmi", 30, 87, 9, 15],
  ["ribbon", 48, 73, 5, 26], ["ribbon", 59, 73, 5, 26],
]));
models(
  ["beaglebone-black"],
  board(
    1.58,
    black,
    [
      ["header-2x", 14, 3, 72, 12, 23],
      ["header-2x", 14, 85, 72, 12, 23],
      soc,
      memory,
      ["ethernet", -1, 22, 22, 34],
      ["jack", -1, 59, 13, 21],
      ["socket", 87, 39, 14, 22],
    ],
    "beagle",
  ),
);
models(
  ["seeed-beaglebone-green"],
  board(
    1.58,
    green,
    [
      ["header-2x", 14, 3, 72, 12, 23],
      ["header-2x", 14, 85, 72, 12, 23],
      soc,
      memory,
      ["ethernet", -1, 27, 23, 33],
      ["usb-a2", -1, 67, 17, 17, 1],
      ["jst", 88, 34, 11, 18],
      ["jst", 88, 58, 11, 18],
    ],
    "beagle",
  ),
);
// Connector face of the carrier. The processor is on the other side.
models(["beaglebone-ai-64"], board(1.21, white, [
  ["header-2x", 31, 2, 57, 10, 23], ["header-2x", 25, 55, 57, 10, 23],
  ["usb-c", 10, 89, 10, 13], ["jack", 24, 82, 10, 20], ["socket", 38, 86, 13, 16],
  ["usb-a3", 57, 80, 15, 22, 2], ["ethernet", 76, 78, 18, 24],
], "beagle"));
models(
  ["google-coral-dev-board"],
  sbc(1.51, green, [["fan", 19, 21, 45, 61], ["socket", 81, 15, 20, 25], ethernet, hdmi]),
);
// NVIDIA SP-11324-001 fig. 1-4 and DA_09402_004 B01. The older carriers
// stack HDMI and DisplayPort. Orin Nano exposes DisplayPort alone.
function jetson(cooling: "fan" | "sink", orin = false) {
  return board(1.27, cooling === "sink" ? green : black, [
    ["posts-2x", 93, 9, 5, 64, 20], [cooling, 17, 6, 63, 65],
    ["ribbon", 1, 14, 5, 22], ["ribbon", 1, 45, 5, 22],
    ["jack", 1, 84, 10, 17], [orin ? "displayport" : "hdmi-dp", 14, 81, 17, 20],
    ["usb-a3", 35, 77, 15, 24, 2], ["usb-a3", 52, 77, 15, 24, 2],
    ["ethernet", 69, 74, 17, 27], [orin ? "usb-c" : "micro-usb", 88, 87, 10, 14],
  ]);
}
models(["nvidia-jetson-nano-dev-kit"], jetson("sink"));
models(["nvidia-jetson-xavier-nx-dev-kit"], jetson("fan"));
models(["jetson-orin-nano-dev-kit"], jetson("fan", true));
models(
  ["nvidia-jetson-agx-orin-devkit"],
  board(
    1.1,
    "#777e80",
    [
      ["sink", 5, 4, 90, 88],
      ["fan", 22, 18, 56, 62],
    ],
    "case",
  ),
);
models(
  ["seeed-wio-terminal"],
  board(
    1.26,
    "#e7eae4",
    [
      ["screen", 4, 5, 92, 77],
      ["joystick", 82, 83, 10, 12],
    ],
    "case",
  ),
);
models(
  ["seeed-reterminal"],
  board(
    1.47,
    "#dcded8",
    [
      ["screen", 3, 3, 94, 81],
      ["button", 48, 89, 8, 5],
      ["button", 58, 89, 8, 5],
      ["button", 68, 89, 8, 5],
      ["button", 78, 89, 8, 5],
    ],
    "case",
  ),
);
models(
  ["flipper-zero"],
  board(
    2.5,
    "#eee9d9",
    [
      ["lcd", 16, 21, 45, 51],
      ["dpad", 67, 18, 21, 52],
      ["button", 89, 72, 6, 14],
    ],
    "case",
  ),
);
models(
  ["bbc-microbit-v2"],
  board(1.27, black, [
    ["matrix", 34, 13, 32, 44, 5],
    ["button", 9, 33, 13, 16],
    ["button", 77, 33, 13, 16],
    ["contacts", 1, 77, 98, 23],
  ]),
);
models(["lattice-machxo2-breakout"], lattice(green));
models(["lattice-machxo3d-breakout"], lattice(black));
models(["lattice-machxo3l-starter"], lattice(black));
models(
  ["lattice-crosslink-nx-eval"],
  fpga(1.48, black, [
    smallUsb,
    ["header", 84, 23, 9, 56],
    ["header", 24, 81, 50, 10],
    ["header", 12, 5, 54, 6],
    ["chip", 19, 36, 12, 17],
  ]),
);
models(
  ["lattice-icestick"],
  board(3.25, green, [
    ["usb", -4, 25, 23, 50],
    processor,
    ["header", 36, 6, 43, 8],
    ["header", 36, 85, 43, 8],
    ["header", 87, 22, 12, 56, 6],
  ]),
);
models(["digilent-cmod-a7-35t"], moduleBoard(3.93, blue, [usb, processor, ["header-2x", 89, 19, 10, 62, 6]], 24));
const navigationButtons: Part[] = [
  ["button", 71, 55, 4, 6],
  ["button", 71, 63, 4, 6],
  ["button", 71, 71, 4, 6],
  ["button", 65, 63, 4, 6],
  ["button", 77, 63, 4, 6],
];
const sidePmods: Part[] = [
  ["header-2x", -1, 22, 9, 20, 6],
  ["header-2x", -1, 53, 9, 20, 6],
  ["header-2x", 92, 22, 9, 20, 6],
  ["header-2x", 92, 53, 9, 20, 6],
];
models(
  ["digilent-nexys-a7-100t"],
  fpga(1.42, blue, [
    ...sidePmods,
    ...navigationButtons,
    ["digits", 13, 60, 39, 13, 8],
    ["switches", 8, 84, 83, 10, 16],
    ["socket", 44, -2, 22, 16],
    ["ethernet", 71, -1, 15, 20],
    ["usb", -1, 4, 13, 13],
  ]),
);
models(
  ["digilent-basys-3"],
  fpga(1.47, blue, [
    ...sidePmods,
    ...navigationButtons,
    ["digits", 14, 59, 26, 14, 4],
    ["switches", 7, 83, 86, 13, 16],
    ["socket", 38, -3, 24, 21],
    ["usb", 68, 0, 12, 19],
    ["usb", 20, -1, 8, 7],
  ]),
);
function arty(hasEthernet: boolean) {
  const ports: Part[] = [smallUsb, barrel];
  if (hasEthernet) ports.push(["ethernet", -1, 39, 16, 22]);
  return fpga(1.28, white, [
    ...pmods,
    ...ports,
    ["header", 52, 22, 42, 6],
    ["header", 60, 77, 34, 6],
    ["switches", 33, 88, 31, 10, 4],
    ["button", 66, 88, 5, 7],
    ["button", 74, 88, 5, 7],
    ["button", 82, 88, 5, 7],
    ["button", 90, 88, 5, 7],
  ]);
}
models(["digilent-arty-a7"], arty(true));
models(["digilent-arty-s7-50"], arty(false));
models(
  ["digilent-zybo-z7-20"],
  board(1.45, green, [
    ["sink", 41, 36, 17, 24],
    ["ethernet", 18, -1, 15, 25],
    ["usb", 35, -1, 13, 13],
    ["usb", 77, -1, 13, 13],
    ["socket", -1, 69, 14, 15],
    ["switches", 18, 68, 21, 13, 4],
    ["header-2x", -1, 44, 9, 18, 6],
    ["header-2x", 92, 65, 9, 20, 6],
    ["header-2x", 15, 86, 13, 15, 6],
    ["header-2x", 33, 86, 13, 15, 6],
    ["header-2x", 53, 86, 13, 15, 6],
    ["header-2x", 71, 86, 13, 15, 6],
  ]),
);
models(
  ["terasic-de10-lite"],
  fpga(1.58, blue, [
    ["header", 30, 4, 62, 8],
    ["digits", 10, 75, 41, 17, 6],
    ["switches", 57, 81, 37, 11, 10],
    smallUsb,
    ["socket", 83, 37, 17, 24],
  ]),
);

// December 2026 boards. Every position below is read from the vendor's
// component-side photo, or from its PCB file for the Adafruit and SparkFun
// boards, turned so the header (or USB, on modules) faces the usual way.
// Ports that overhang past the drawing's margin are cut short to stay in frame.
function cornerHoles(xs: [number, number], ys: [number, number], w: number, h: number): Part[] {
  return xs.flatMap((x) => ys.map((y): Part => ["hole", x - w / 2, y - h / 2, w, h]));
}
models(["orange-pi-zero-3w"], {
  ...board(65 / 32, blue, [
    ...cornerHoles([5, 95], [13, 86], 6, 12),
    ["chip", 5, 38, 13, 26], ["bga", 29.5, 37, 24, 48, "A733"], ["memory", 60, 27, 15, 47],
    ["shield", 80, 39, 17, 35], ["mini-hdmi", 10.5, 79, 16, 25],
    ["usb-c", 57, 78, 14, 26], ["usb-c", 76.5, 81, 13, 23],
  ]),
  topHeader: { boardWidth: 65, firstX: 8.4, outerY: 2.3, columns: 20 },
});
models(["radxa-cubie-a7z"], {
  ...board(65 / 30, green, [
    ...cornerHoles([5, 95], [12, 88], 6, 13),
    ["shield", 10, 26, 17, 41], ["bga", 32, 35, 24, 50, "A733"], ["memory", 58, 23, 16, 51],
    ["chip", 80, 35, 13, 27], ["micro-hdmi", 14, 82, 10, 23],
    ["usb-c", 57.5, 82, 13, 23], ["usb-c", 77, 82, 13, 23],
  ]),
  topHeader: { boardWidth: 65, firstX: 8.4, outerY: 2.2, columns: 20 },
});
models(["orange-pi-zero-4"], {
  ...board(50 / 55, blue, [
    ...cornerHoles([5, 95], [4, 96], 8, 7),
    ["hole", 20, 17, 7, 6], ["hole", 90, 17, 7, 6], ["hole", 63.5, 52, 7, 6], ["hole", 53.5, 86, 7, 6],
    ["bga", 25.5, 27, 30.5, 27.5, "A733"], ["memory", 60, 21, 25, 28],
    ["usb-c", -1.5, 10, 15, 16], ["mini-hdmi", -2, 33, 16, 21], ["ethernet", -2, 57, 33, 33],
    ["usb-c", 86, 44, 18, 16], ["shield", 68, 67, 22, 21], ["chip", 35, 69, 10, 10],
    ["header", 18, 95.5, 65, 4, 13],
  ]),
  topHeader: { boardWidth: 50, firstX: 10, outerY: 2.5, columns: 13 },
});
models(["orange-pi-4-pro"], {
  ...board(89 / 56, blue, [
    ...cornerHoles([8.5, 75], [6, 94], 5, 8),
    ["shield", 7, 14, 13, 20], ["ribbon", 2, 32, 5, 38], ["chip", 15, 55, 7, 14],
    ["memory", 33, 28, 14, 27], ["bga", 56, 27, 18, 28, "A733"], ["chip", 38, 67, 8, 9],
    ["usb-a2", 85, 2, 21, 25, 2], ["usb-a3", 85, 35, 21, 25, 2], ["ethernet", 82, 68, 24, 30],
    ["usb-c", 13, 90, 10, 15], ["hdmi", 30, 84, 19, 21], ["ribbon", 52, 60, 5, 41], ["jack", 61.5, 80, 8, 25],
  ]),
  topHeader: { boardWidth: 89, firstX: 12.5, outerY: 2.2, columns: 20 },
});
models(["orange-pi-5-pro"], {
  ...board(89 / 56, blue, [
    ...cornerHoles([8.5, 74], [6, 94], 5, 8), ["hole", 22.5, 19, 5, 8], ["hole", 60.5, 70, 5, 8],
    ["shield", 6.5, 13, 13, 22], ["ribbon", 2, 34, 4, 34], ["memory", 11.5, 41, 16, 24],
    ["bga", 35, 37, 20, 32, "RK3588S"], ["chip", 71, 36, 8, 14], ["chip", 71, 67, 5, 8],
    ["usb-a2", 85, 1, 21, 26, 2], ["usb-a3", 85, 34, 20, 27, 2], ["ethernet", 81, 68, 25, 30],
    ["hdmi", 12, 85, 18, 20], ["jack", 33.5, 80, 7, 25], ["hdmi", 44, 85, 18, 20], ["usb-c", 65, 80, 6, 25],
  ]),
  topHeader: { boardWidth: 89, firstX: 12.5, outerY: 2.2, columns: 20 },
});
models(["orange-pi-5-ultra"], {
  ...board(89 / 57, blue, [
    ...cornerHoles([8, 73.5], [7.5, 94], 5, 8),
    ["memory", 12, 25, 16, 23], ["spreader", 33.5, 26, 26, 41, "RK3588"], ["shield", 70, 15, 13, 21],
    ["ribbon", 2, 35, 4.5, 33], ["jst", 0, 12, 5, 15], ["mezzanine", 63, 27, 4, 15], ["mezzanine", 77.5, 50, 4, 15],
    ["chip", 71, 75, 7, 11], ["usb-a2", 85, 4, 20, 25, 2], ["usb-a3", 83, 37, 21, 25, 2], ["ethernet", 80, 69, 24, 29],
    ["hdmi", 11.5, 85, 17, 20], ["jack", 33, 80, 7, 25], ["hdmi", 43.5, 85, 17, 20], ["usb-c", 65, 81, 6, 24],
  ]),
  topHeader: { boardWidth: 89, firstX: 12.4, outerY: 2.3, columns: 20 },
});
models(["orange-pi-rv2"], {
  ...board(56 / 89, blue, [
    ["hole", 1, 17.5, 8, 5], ["hole", 91.5, 1.5, 8, 5], ["hole", 1, 87.5, 8, 5], ["hole", 91.5, 94.5, 8, 5],
    ["memory", 56, 71.5, 27, 13], ["bga", 52, 47, 31, 20, "X1"], ["shield", 65, 16, 21, 13],
    ["chip", 47, 23.5, 13, 8.5], ["chip", 33, 41, 10, 6], ["chip", 33, 56, 10, 6],
    ["mezzanine", 32, 75, 16, 24], ["mezzanine", 92, 51, 5, 10], ["mezzanine", 92, 64.5, 5, 10],
    ["usb-a3", -6, 0.5, 30, 16, 2], ["hdmi", -6, 24, 40, 8], ["ethernet", -6, 34, 36, 17.5], ["ethernet", -6, 52, 36, 17.5],
    ["usb-a3", -6, 72, 29, 15, 2], ["usb-c", -6, 94, 24, 5], ["jack", 80, 33, 25, 7],
  ]),
  topHeader: { boardWidth: 56, firstX: 18.5, outerY: 4.2, columns: 13 },
});
models(["radxa-cubie-a5e"], {
  ...board(65 / 55, green, [
    ...cornerHoles([5, 95], [5, 94], 6, 7),
    ["mezzanine", 12, 16, 14, 39], ["shield", 3, 58, 17, 21], ["chip", 53, 31, 7, 9], ["chip", 61, 46, 10, 12],
    ["usb-c", 88, 14.5, 18, 7], ["ethernet", 77, 25, 29, 30], ["ethernet", 77, 58, 29, 30],
    ["usb-a3", 10, 80, 20, 25, 1], ["hdmi", 41, 84, 22, 21],
  ]),
  topHeader: { boardWidth: 65, firstX: 8.4, outerY: 2, columns: 20 },
});
models(["radxa-cubie-a7a"], {
  ...board(85 / 56, green, [
    ...cornerHoles([4.3, 72], [6, 94], 5, 8),
    ["shield", 12, 17, 15, 21], ["ribbon", 1, 12, 5, 26], ["ribbon", 2, 43, 4, 23], ["chip", 13, 54, 10, 15],
    ["bga", 35, 47, 18, 27, "A733"], ["memory", 62, 47, 15, 27], ["chip", 67, 23, 6, 10],
    ["ethernet", 81, 2, 25, 29], ["usb-a3", 86, 39, 20, 25, 2], ["usb-a2", 86, 73, 20, 25, 2],
    ["usb-c", 8, 88, 10, 14], ["hdmi", 29, 84, 17, 21], ["jst", 48.5, 91, 10, 8], ["jack", 59.5, 79, 8, 26],
  ]),
  topHeader: { boardWidth: 85, firstX: 8.4, outerY: 2.2, columns: 20 },
});
models(["radxa-rock-4d"], {
  ...board(85 / 56, green, [
    ...cornerHoles([4, 72], [6, 94], 5, 8),
    ["shield", 8.5, 14, 14, 22], ["memory", 25, 22, 15, 28], ["bga", 48, 20, 19, 31, "RK3576"],
    ["ribbon", 1, 36, 5, 24], ["chip", 18, 62, 8, 15], ["chip", 61, 60, 6, 11],
    ["usb-a2", 84, 2, 21, 25, 2], ["usb-a3", 84, 35, 21, 25, 2], ["ethernet", 78, 67, 27, 30],
    ["usb-c", 8, 88, 11, 15], ["hdmi", 28, 85, 18, 20], ["ribbon", 50, 61, 6, 41], ["jack", 60, 77, 7, 28],
    ["jst", 71, 74, 5, 14],
  ]),
  topHeader: { boardWidth: 85, firstX: 8.4, outerY: 2.3, columns: 20 },
});
models(["radxa-rock-5t"], {
  ...board(110 / 82, green, [
    ["hole", 1.5, 1, 4, 5.5], ["hole", 54, 1, 4, 5.5], ["hole", 94.5, 1, 4, 5.5], ["hole", 1.5, 61, 4, 5.5], ["hole", 94.5, 70.5, 4, 5.5],
    ["mezzanine", 3, 10, 21, 11], ["memory", 45, 10, 15, 17], ["memory", 29, 34, 13, 21],
    ["spreader", 46.5, 33, 22, 30, "RK3588"], ["memory", 66.5, 16, 10.5, 16], ["shield", 82, 21, 11, 20],
    ["chip", 15, 68, 10, 12], ["chip", 19, 30, 7, 9], ["usb-c", 66.5, -3, 8, 11], ["jack", 80, -2, 6, 18],
    ["ribbon", 96, 9, 3, 11], ["ribbon", 96, 22, 3, 16], ["ribbon", 96, 40, 3, 12], ["ribbon", 96, 55, 3, 12],
    ["hdmi", -2, 40, 9, 19], ["jack", 0, 87, 9.5, 18], ["usb-a3", 10.5, 85, 14, 20, 2], ["usb-a2", 28, 85, 13.5, 20, 2],
    ["hdmi", 46, 77, 6, 28], ["hdmi", 59, 77, 6, 28], ["ethernet", 68, 79, 15.5, 26], ["ethernet", 85.5, 79, 15.5, 26],
  ]),
  topHeader: { boardWidth: 110, firstX: 8.4, outerY: 2.4, columns: 20 },
});
models(["radxa-dragon-q6a"], {
  ...board(85 / 56, green, [
    ...cornerHoles([4.5, 73], [6, 94], 5, 8),
    ["mezzanine", 2, 16, 26, 16], ["shield", 11, 41, 14, 20], ["bga", 46, 25, 16, 26, "QCS6490"], ["memory", 45, 51, 19, 24],
    ["chip", 34.5, 20, 5, 11], ["chip", 70, 42, 8, 11],
    ["ethernet", 82, 2, 24, 29], ["usb-a3", 87, 38, 19, 25, 2], ["usb-a2", 87, 73, 19, 25, 2],
    ["usb-c", 8, 88, 10, 15], ["jst", 21, 90, 8, 9], ["hdmi", 30, 85, 17, 20], ["jack", 61, 79, 7, 26],
  ]),
  topHeader: { boardWidth: 85, firstX: 8.4, outerY: 2.3, columns: 20 },
});
models(["banana-pi-bpi-f3"], {
  ...board(100 / 148, black, [
    ...cornerHoles([4.5, 77.5], [2, 97.5], 5, 3.4),
    ["jack", -1, 4, 15, 6.5], ["microsd", 0, 12.5, 15, 9.5], ["mezzanine", 13, 24, 10, 21], ["shield", 27, 10.5, 12, 9.5],
    ["memory", 27.5, 38, 10.5, 9], ["memory", 15, 59, 10, 10], ["bga", 34, 57, 18, 13, "K1"],
    ["chip", 73, 62, 9, 7], ["chip", 18, 82, 8, 6], ["usb-c", -1, 88.5, 9, 6], ["jack", 88, 2.5, 15, 7],
    ["ethernet", 84, 18.5, 22, 11.5], ["ethernet", 84, 36.5, 22, 11.5],
    ["usb-a3", 88, 53, 18, 9.5, 2], ["usb-a3", 88, 71, 18, 9.5, 2], ["hdmi", 93, 82, 12, 11],
    ["jst", 80, 94, 9, 5.5], ["jst", 91, 94, 9, 5.5], ["ribbon", 32, 96, 10, 3], ["ribbon", 44, 96, 10, 3], ["ribbon", 59, 94.5, 10, 3],
  ]),
  topHeader: { boardWidth: 100, firstX: 37.3, outerY: 2.3, columns: 13 },
});
models(["esp32-s31-function-coreboard-1"], {
  ...board(65 / 55, black, [
    ...cornerHoles([5, 95], [6, 94], 7, 8),
    ["antenna", -6, 43, 6, 40], ["shield", 0, 43, 36.5, 40, "ESP32-S31"],
    ["button", 30, 14, 5, 6], ["button", 30, 23.5, 5, 6], ["jst", 0, 15, 6, 15], ["led", 1, 35, 6, 6], ["chip", 13, 32, 6, 7],
    ["chip", 60, 46, 12, 18], ["ethernet", 83, 30, 22, 35], ["usb-a2", 78, 70, 28, 12, 1],
    ["usb-c", 42, 85.5, 14, 16], ["usb-c", 61.5, 85.5, 14, 16],
  ]),
  topHeader: { boardWidth: 65, firstX: 8.4, outerY: 1.7, columns: 20 },
});
// Shown with the 2x16 socket at the top, so USB-C and video face down.
models(["adafruit-fruit-jam"], {
  ...board(85.725 / 53.98, black, [
    ["usb-a2", 24, -4, 17, 16, 1], ["usb-a2", 59, -4, 17, 16, 1],
    ["bga", 44, 47, 12, 19, "RP2350B"], ["shield", 75, 67, 18, 25], ["chip", 15, 49, 6, 9], ["chip", 20, 21, 5, 7],
    ["memory", 46, 26, 8, 8], ["memory", 57, 27, 8, 8], ["microsd", 58, 70, 15, 28],
    ["button", 1.5, 16, 9, 9], ["button", 1.5, 32, 9, 9], ["button", 1.5, 47, 9, 9], ["button", 89, 16, 9, 9],
    ["led", 93, 28, 4, 7], ["led", 93, 39, 4, 7], ["led", 93, 51, 4, 7], ["led", 93, 63, 4, 7], ["led", 93, 74, 4, 7],
    ["jack", -2, 68, 16, 15], ["hdmi", 16, 83, 19, 19], ["usb-c", 43.5, 87, 13, 15],
  ]),
  topHeader: { boardWidth: 85.725, firstX: 23.8, outerY: 8.255, columns: 16 },
});

models(["adafruit-feather-esp32-c6"], feather(
  black, usbC, ["button", 16, 68, 10, 15], ["button", 27, 68, 10, 15], ["jst-sh", 41, 36, 8, 28],
  ["shield", 66, 21, 23, 58], ["antenna", 90, 21, 9, 58],
));
models(["adafruit-itsybitsy-esp32"], moduleBoard(2, black, [
  usb, ["button", 18, 22, 12, 14], ["button", 18, 64, 12, 14], ["jst-sh", 40, 32, 9, 36],
  ["shield", 53, 16, 32, 68], ["antenna", 86, 16, 13, 68],
], 14));
models(["adafruit-qt-py-ch32v203"], moduleBoard(1.16, black, [
  ["usb-c", -3, 24, 40, 51], ["jst-sh", 76, 16, 25, 38], ["chip", 41, 56, 18, 22],
  ["button", 64, 56, 12, 25], ["button", 84, 56, 12, 25], ["led", 63, 40, 6, 8],
], 7));
models(["adafruit-metro-rp2350"], shieldBoard(1.29, black, [smallUsbC, barrel], [
  ["bga", 32, 36, 17, 21, "RP2350"], ["chip", 64, 36, 9, 14], ["microsd", 81, 56, 20, 26],
  ["ribbon", 3, 45, 8, 27], ["header-2x", 90, 41, 7, 14, 3], ["jst-sh", 8, -1, 9, 11],
]));
models(["adafruit-metro-esp32-p4"], shieldBoard(1.29, black, [smallUsbC, barrel], [
  ["bga", 48, 46, 17, 22, "ESP32-P4"], ["shield", 6, 43, 19, 27], ["microsd", 28, 46, 13, 22], ["chip", 68, 36, 10, 10],
  ["ribbon", 44, 13, 5, 28], ["ribbon", 55, 13, 5, 28], ["jst", 86, 12, 13, 16],
  ["header-2x", 90, 40, 7, 14, 3], ["usb-a2", 83, 57, 21, 24, 1], ["jst-sh", 8, -1, 9, 11],
]));

// Thing Plus boards put Qwiic, then the LiPo socket, ahead of the 12-pin row.
function thingPlus(...parts: Part[]) {
  return moduleBoard(58.42 / 22.86, red, [
    ["usb-c", -1, 31, 13, 38], ["jst-sh", 8, 1, 9, 22], ["jst", 18, 1, 9.5, 26], ...parts,
  ], [["pads", 22, 88, 69, 8, 16], ["pads", 39.5, 4, 51.5, 8, 12]]);
}
models(["sparkfun-thing-plus-esp32-c5"], thingPlus(
  ["button", 13.5, 61, 4.5, 17], ["button", 19.5, 61, 4.5, 17], ["led", 46.5, 66, 4, 8],
  ["shield", 57, 17, 25, 66], ["antenna", 83, 17, 16, 66],
));
models(["sparkfun-thing-plus-esp32-c6"], thingPlus(
  ["button", 13.5, 61, 4.5, 17], ["button", 19.5, 61, 4.5, 17], ["led", 50, 62, 4, 8],
  ["shield", 57, 17, 25, 66], ["antenna", 83, 17, 16, 66],
));
models(["sparkfun-thing-plus-rp2350"], thingPlus(
  ["button", 14, 53, 8, 11], ["button", 14, 67, 8, 11], ["bga", 47, 34, 13, 32, "RP2350"],
  ["header", 65, 37, 3.5, 27, 3], ["shield", 72, 19, 18, 62], ["antenna", 91, 19, 8, 62],
));
models(["sparkfun-pro-micro-rp2350"], moduleBoard(33.02 / 17.78, red, [
  ["usb-c", -2, 26, 22, 48], ["memory", 32, 48, 13, 32], ["bga", 51, 31, 20, 38, "RP2350"],
  ["jst-sh", 84, 33, 17, 34], ["button", 85, 15, 12, 14], ["button", 85, 71, 12, 14],
], 12));
models(["sparkfun-iot-redboard-rp2350"], shieldBoard(68.58 / 58.42, red, [["usb-c", -2, 20, 12, 15], barrel], [
  ["microsd", 0, 39, 21, 27], ["chip", 34, 34, 7, 11], ["bga", 47, 25, 16, 19, "RP2350"], ["ribbon", 83, 20, 6, 25],
  ["shield", 74, 52, 18, 25], ["antenna", 92, 52, 8, 25],
  ["button", 8, 2, 9, 10], ["button", 17, 17, 9, 10], ["button", 31, 17, 9, 10],
  ["jst", 25, 86, 13, 15], ["jst-sh", -1, 2, 8, 11],
]));
models(["sparkfun-iot-redboard-esp32-p4"], shieldBoard(68.58 / 58.42, red, [["usb-c", -2, 2, 12, 15], ["usb-c", -2, 25, 12, 15], barrel], [
  ["microsd", 2, 42, 20, 27], ["ribbon", 30, 16, 5, 24], ["ribbon", 41, 16, 5, 24], ["bga", 31, 52, 15, 17, "ESP32-P4"],
  ["chip", 50, 47, 7, 11], ["shield", 62, 43, 25, 30], ["antenna", 88, 43, 10, 30],
  ["button", 18, 13, 7, 5], ["button", 18, 20, 7, 5], ["button", 64, 16, 7, 5], ["button", 64, 22, 7, 5],
  ["jst", 25, 86, 13, 15], ["jst-sh", 11.5, 1, 5, 12],
]));

models(["stm32-nucleo-c562re", "stm32-nucleo-c542rc"], nucleo64("mb2213"));
models(["stm32-nucleo-c092rc"], nucleo64("mb2046"));
models(["stm32-nucleo-u385rg-q"], nucleo64("mb1841"));
// NUCLEO-WBA65RI, UM3448 Figure 3: an MB2130 radio board with a PCB antenna
// over an MB1801 base. USER switches B1-B3 and RESET line the bottom edge.
models(["stm32-nucleo-wba65ri"], board(1.05, white, [
  ["header-2x", 2.5, 23, 7, 70, 19],
  ["header-2x", 90.5, 23, 7, 70, 19],
  ["header", 11.5, 38, 3.5, 32, 8],
  ["header", 11.5, 71.5, 3.5, 23, 6],
  ["header", 83, 23, 3.5, 40, 10],
  ["header", 83, 64.5, 3.5, 30, 8],
  ["daughterboard", 18, 8, 62, 66],
  ["antenna", 35, 0, 23, 9],
  ["bga", 45, 26, 12, 13, "STM32WBA"],
  ["header-2x", 40, 63, 20, 9, 10],
  ["header-2x", 27, 79, 14, 8, 5],
  ["led", 69, 81, 3, 3],
  ["led", 74, 81, 3, 3],
  ["button-blue", 19, 93, 5, 5],
  ["button-blue", 28, 93, 5, 5],
  ["button-blue", 37, 93, 5, 5],
  ["button", 49, 93, 5, 5],
]));
// FRDM-MCXA346, UM12348 Figure 2. Unpopulated footprints are left out.
models(["nxp-frdm-mcxa346"], board(2.14, black, [
  ["usb-c", -3, 16, 10, 17],
  ["header-2x", 10.5, 1, 22.5, 10, 10],
  ["header-2x", 34, 1, 18, 10, 8],
  ["header-2x", 64.5, 1, 23, 10, 10],
  ["header-2x", 6.5, 87, 5, 10, 2],
  ["header-2x", 17, 87, 19.5, 10, 8],
  ["header-2x", 38, 87, 14, 10, 6],
  ["header", 71.5, 19, 19, 6, 8],
  ["header", 71.5, 64, 19, 6, 8],
  ["header-2x", 4.5, 42, 3.5, 12, 5],
  ["chip", 19.8, 38, 4.5, 9],
  ["chip", 30.5, 35, 17, 37, "MCX A346"],
  ["crystal", 38.5, 18, 4.5, 7],
  ["button", 5.5, 2, 3.5, 7],
  ["button", 91, 2, 3.5, 7],
  ["button", 92, 89, 3.5, 7],
]));
// The Plus boards swap the far-end antenna parts; pads D11-D19 sit between
// the main seven and are too small to draw as a row.
models(["seeed-xiao-nrf52840-plus"], moduleBoard(1.18, black, [
  ["usb-c", -3, 25, 33, 50], ["shield", 33, 15, 50, 70], ["button", 3, 76, 11, 9],
  ["led", 13, 15, 5, 5], ["ceramic-antenna", 89, 49, 8, 22],
], 7));
models(["seeed-xiao-esp32s3-plus"], moduleBoard(1.18, black, [
  ["usb-c", -3, 25, 32, 50], ["shield", 32, 15, 50, 70], ["button", 3, 76, 11, 9], ["button", 3, 15, 11, 9],
  ["rf-socket", 86, 68, 12, 15], ["mezzanine", 88, 17, 9, 42],
], 7));
models(["seeed-xiao-stm32c5"], moduleBoard(1.18, black, [
  ["usb-c", -3, 25, 31, 50], ["shield", 29, 15, 68, 70], ["button", 4, 76, 9, 9], ["button", 4, 15, 9, 9],
], 7));
models(["weact-rp2350b-core"], board(1, black, [
  ["header-2x", 3, 1.5, 94, 11, 15], ["header-2x", 3, 87, 94, 11, 15],
  ["usb-c", -1, 40, 20, 21], ["memory", 18, 63, 17, 17], ["bga", 38, 32, 30, 30, "RP2350B"],
  ["crystal", 65, 19, 9, 9], ["button", 87, 20, 10, 7], ["button", 87, 30, 10, 7], ["button", 87, 41, 10, 7],
  ["header", 74, 60, 4, 21, 4],
]));
models(["weact-mspm0g3507-core"], moduleBoard(2.53, black, [
  ["usb-c", -1, 25, 17, 50], ["chip", 23, 38, 6, 15], ["button", 38, 28, 9, 18], ["button", 38, 54, 9, 18],
  ["chip", 51, 31, 15, 38, "MSPM0"], ["led", 69, 45, 3, 9], ["header", 78, 27, 4, 47, 4],
], 18));
models(["weact-stm32h523-core"], moduleBoard(2.54, black, [
  ["usb-c", -1, 26, 16, 48], ["button", 24, 24, 9, 19], ["button", 24, 57, 9, 19],
  ["chip", 39, 27, 18, 46, "STM32H523"], ["crystal", 65, 27, 4.5, 17], ["crystal", 65, 54, 4.5, 14],
  ["button", 73, 54, 9, 19], ["header", 86, 28, 4, 44, 4],
], 20));
models(["weact-stm32c552-core"], moduleBoard(2.53, blue, [
  ["usb-c", -1, 26, 16, 48], ["button", 24, 28, 9, 19], ["button", 24, 53, 9, 19],
  ["chip", 39, 27, 18, 46, "STM32C552"], ["crystal", 64.5, 30, 5, 20],
  ["button", 74, 40, 8, 20], ["header", 86, 28, 4, 44, 4],
], 20));
models(["weact-esp32-c5-a"], moduleBoard(2.53, black, [
  ["usb-c", -1, 15, 14, 31], ["usb-c", -1, 54, 14, 31], ["button", 20, 20, 7, 18], ["button", 20, 62, 7, 18],
  ["led", 31, 41, 7, 18], ["chip", 41, 60, 7, 17], ["shield", 56, 18, 32, 64], ["antenna", 88, 18, 11, 64],
], 16));
models(["waveshare-esp32-c5-wifi6-kit"], moduleBoard(2.48, black, [
  ["usb-c", -1, 15, 14, 30], ["usb-c", -1, 55, 14, 30], ["jst", 14, 38, 9, 24], ["button", 18, 17, 7, 14], ["button", 18, 69, 7, 14],
  ["led", 6, 47, 3, 6], ["chip", 43, 41, 7, 17], ["shield", 55, 17, 34, 66], ["antenna", 89, 17, 10, 66],
], 16));
models(["heltec-wifi-lora-32-v4"], moduleBoard(51.7 / 25.4, black, [
  ["usb-c", -2, 32, 17, 36], ["button", 4, 15, 9, 11], ["button", 4, 74, 9, 11],
  ["chip", 20, 24, 6, 13], ["chip", 20, 62, 6, 13], ["screen", 30, 16, 60, 68], ["rf-socket", 92, 43, 7, 14],
], [["pads", 9, 2, 84, 10, 18], ["pads", 9, 88, 84, 10, 18]]));
models(["arduino-nano-xl-link"], board(43 / 23, teal, [
  ["header-2x", 7, 2, 86, 18, 15], ["header-2x", 7, 80, 86, 18, 15],
  ["usb-c", -2, 27, 16, 46], ["button", 22, 38, 7, 21], ["chip", 33, 25, 9, 18], ["chip", 53, 58, 7, 15],
  ["chip", 63, 27, 23, 46, "PIC32CK"], ["jst-sh", 90, 37, 11, 26],
]));

// December 2026 follow-up. Placed from each vendor's photo or pinout drawing;
// long modules are viewed with USB to the left.
models(["waveshare-rp2350-one"], moduleBoard(1.75, blue, [
  ["test-pads", 2, 26, 20, 48, 4], ["button", 33, 14, 8, 14], ["button", 33, 72, 8, 14],
  ["led", 35, 45, 5, 10], ["chip", 50, 30, 20, 40, "RP2350"],
], [["pads", 28, 3, 62, 10, 9], ["pads", 28, 87, 62, 10, 9], ["pads", 90, 18, 8, 64, 5]]));
models(["waveshare-rp2350-tiny"], moduleBoard(1.3, blue, [
  ["ribbon", 2, 22, 13, 56], ["memory", 20, 20, 12, 18], ["chip", 38, 30, 26, 36, "RP2350"],
  ["crystal", 20, 64, 8, 14], ["led", 70, 44, 6, 10],
], [["pads", 4, 3, 84, 10, 9], ["pads", 4, 87, 84, 10, 9], ["pads", 88, 18, 10, 64, 5]]));
models(["waveshare-rp2350b-plus-w"], moduleBoard(51 / 21, blue, [
  usbC, ["button", 18, 22, 8, 15], ["button", 18, 63, 8, 15], ["chip", 36, 30, 18, 40, "RP2350B"],
  ["shield", 66, 24, 21, 52], ["antenna", 89, 26, 9, 48],
], [["pads", 0, 1, 100, 12, 20], ["pads", 0, 87, 100, 12, 20]]));
models(["waveshare-esp32-h2-zero"], moduleBoard(1.31, blue, [
  ["usb-c", -2, 24, 30, 52], ["button", 34, 12, 11, 16], ["button", 34, 72, 11, 16],
  ["led", 37, 45, 6, 10], ["chip", 52, 34, 20, 30, "ESP32-H2"], ["ceramic-antenna", 84, 22, 11, 56],
], 9));
models(["waveshare-esp32-c5-zero"], moduleBoard(1.31, blue, [
  ["usb-c", -2, 24, 30, 52], ["shield", 32, 14, 46, 72], ["rf-socket", 82, 12, 13, 18],
  ["ceramic-antenna", 84, 42, 11, 40],
], 9));
models(["waveshare-esp32-p4-eth"], moduleBoard(3.2, black, [
  ["usb-c", -1, 31, 11, 38], ["ribbon", 13, 15, 5, 70], ["jst-sh", 21, 30, 7, 40], ["ribbon", 30, 15, 5, 70],
  ["chip", 38, 30, 12, 40, "ESP32-P4"], ["memory", 52, 34, 8, 30], ["header", 64, 30, 4, 40, 6],
  ["ethernet", 72, 8, 28, 84],
], [["pads", 0, 1, 70, 12, 20], ["pads", 0, 87, 70, 12, 20]]));
models(["waveshare-esp32-p4-wifi6"], moduleBoard(2.9, black, [
  ["usb-c", -1, 31, 11, 38], ["ribbon", 13, 15, 5, 70], ["ribbon", 23, 15, 5, 70],
  ["chip", 33, 30, 12, 40, "ESP32-P4"], ["memory", 47, 34, 8, 30], ["jst-sh", 58, 30, 7, 40],
  ["shield", 74, 18, 19, 64], ["antenna", 94, 18, 5, 64],
], [["pads", 0, 1, 72, 12, 20], ["pads", 0, 87, 72, 12, 20]]));
// FRDM-MCXA266 and A366 keep the FRDM-MCXA346's socket positions (Zephyr
// describes all three as one MCXAxx6 board), so the drawing repeats them.
function frdmMcxaxx6(chip: string) {
  return board(2.14, black, [
    ["usb-c", -3, 16, 10, 17],
    ["header-2x", 10.5, 1, 22.5, 10, 10],
    ["header-2x", 34, 1, 18, 10, 8],
    ["header-2x", 64.5, 1, 23, 10, 10],
    ["header-2x", 17, 87, 19.5, 10, 8],
    ["header-2x", 38, 87, 14, 10, 6],
    ["header", 71.5, 19, 19, 6, 8],
    ["header", 71.5, 64, 19, 6, 8],
    ["chip", 30.5, 35, 17, 37, chip],
    ["button", 5.5, 2, 3.5, 7],
    ["button", 91, 2, 3.5, 7],
    ["button", 92, 89, 3.5, 7],
  ]);
}
models(["nxp-frdm-mcxa266"], frdmMcxaxx6("MCX A266"));
models(["nxp-frdm-mcxa366"], frdmMcxaxx6("MCX A366"));
// VENTUNO Q, Arduino's full pinout: the UNO-style section at the left, the
// Dragonwing module and the 40-pin MPU header across the rest.
models(["arduino-ventuno-q"], board(1.57, teal, [
  ["header", 3, 3, 32, 5, 18], ["header", 6, 92, 25, 5, 14], ["header-2x", 16, 72, 6, 9, 3],
  ["usb-c", -1, 12, 8, 12], ["usb-a3", -1, 30, 12, 20, 2], ["ethernet", -1, 55, 14, 22],
  ["chip", 18, 32, 12, 14, "STM32H5"], ["header-2x", 42, 3, 40, 8, 20],
  ["bga", 50, 28, 24, 32, "IQ8"], ["shield", 80, 40, 15, 25], ["mezzanine", 42, 72, 34, 12],
]));
models(["heltec-wifi-lora-32-v4-r8"], moduleBoard(51.7 / 25.4, black, [
  ["usb-c", -2, 32, 17, 36], ["button", 4, 15, 9, 11], ["button", 4, 74, 9, 11],
  ["chip", 20, 24, 6, 13], ["chip", 20, 62, 6, 13], ["screen", 30, 16, 60, 68], ["rf-socket", 92, 43, 7, 14],
], [["pads", 9, 2, 84, 10, 18], ["pads", 9, 88, 84, 10, 18]]));
models(["m5stack-stamp-s3bat"], moduleBoard(1.45, black, [
  ["usb-c", -2, 30, 22, 40], ["chip", 50, 24, 26, 40, "ESP32-S3"], ["rf-socket", 86, 6, 11, 16],
  ["socket", 86, 30, 11, 52],
], [["pads", 22, 3, 60, 10, 9], ["pads", 22, 87, 60, 10, 9]]));
models(["m5stack-stamp-s3a"], moduleBoard(1.45, black, [
  ["usb-c", -2, 30, 22, 40], ["led", 27, 18, 6, 10], ["button", 27, 70, 8, 14],
  ["chip", 42, 28, 26, 40, "ESP32-S3"], ["antenna", 76, 10, 21, 80],
], [["pads", 4, 3, 92, 10, 17], ["pads", 4, 87, 58, 10, 11]]));
// EK-RA4L1 user's manual Figure 1, board upright: Pmod sockets in the top
// corners, Arduino power and analog headers on the left, digital on the right,
// the segment-LCD header along the bottom. Unpopulated footprints are left out.
models(["renesas-ek-ra4l1"], board(380 / 700, "#1e3a8a", [
  ["header-2x", 0, 7, 16, 9, 6], ["header-2x", 84, 7, 16, 9, 6],
  ["header", 19, 8, 4, 14, 8], ["header", 19, 24, 4, 9.5, 6],
  ["header", 78, 2, 4, 14, 10], ["header", 78, 18, 4, 15, 8],
  ["button", 3, 19, 9, 3.5], ["button", 3, 25, 9, 3.5], ["button", 3, 31, 9, 3.5],
  ["usb-c", -1, 41, 11, 7], ["usb-c", 88, 43, 12, 7],
  ["header-2x", 87, 22, 10, 9, 10], ["header-2x", 87, 33, 10, 6, 5],
  ["memory", 28, 53, 8, 5], ["switches", 43, 53, 12, 3, 8], ["chip", 42, 71, 17, 10, "RA4L1"],
  ["header", 10.5, 91.5, 77, 3.5],
]));

export function boardPortrait(id: string): BoardPortrait | undefined {
  return Object.hasOwn(portraitModels, id) ? portraitModels[id] : undefined;
}
