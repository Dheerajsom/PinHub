// Visual geometry metadata for every catalog board.
//
// This file is deliberately separate from `boards.ts`: it carries *physical /
// visual* configuration (board orientation, form factor, where the connector
// sits) while the electrical truth — pin labels, roles, aliases, notes,
// warnings — stays authoritative in `boards.ts`. Nothing here duplicates a pin
// label; the geometry engine in `board-visual-geometry.ts` reads the real pins
// from a board's `pinout` and lays them onto the connector described here.
//
// Boards with genuinely identical form factors share a template (see the
// PRESETS below). Sharing is by physical form, never by pin count alone.

export type BoardForm = "horizontal" | "vertical";

// How the electrical pins are placed onto the artwork:
// - header2x:        interleaved 2xN header (Raspberry-Pi-style top header).
// - edge-dual:       two rows running down the two long edges of a module.
// - shield-split:    grouped Arduino-style headers on the two long edges.
// - edge-connector:  a single row of edge fingers along the bottom.
// - group-strips:    schematic, function-grouped strips (not to physical
//                    scale) for boards whose data is grouped by function and
//                    cannot be resolved to exact physical coordinates.
// - zio-quad:        Nucleo-144-style tall board with four stacked dual-row
//                    Zio headers, two down each long edge, debugger at top.
export type HeaderKind =
  | "header2x"
  | "edge-dual"
  | "shield-split"
  | "edge-connector"
  | "group-strips"
  | "zio-quad";

// Where the connector rows are read from. "pins" uses pinout.pins.left/right;
// "groups" uses pinout.groups (group 0 / group 1 for edge-dual).
export type RowSource = "pins" | "groups";

export type UsbEdge = "top" | "bottom" | "left" | "right" | "none";

export type PortKind =
  | "usb-c"
  | "usb-mini"
  | "usb-micro"
  | "usb-a"
  | "hdmi"
  | "ethernet"
  | "jst"
  | "barrel"
  | "audio"
  | "camera";

export type BoardVisual = {
  /** Family/form-factor template id — recorded so the audit can show sharing. */
  template: string;
  form: BoardForm;
  headerKind: HeaderKind;
  /** width / height of the board outline. */
  aspect: number;
  /** Human description of the viewing orientation (used as accessible text). */
  orientation: string;
  usb?: UsbEdge;
  ports?: PortKind[];
  /** edge-dual override: read the two rows from groups instead of pins. */
  source?: RowSource;
  /** True when the layout is schematic / not to physical scale. */
  notToScale?: boolean;
  revisionNote?: string;
  /** Optional PCB accent; defaults to a per-vendor color. */
  accent?: string;
  /**
   * zio-quad: the first pin row of each connector group, in millimetres from
   * the board's top edge, in group order. Places the stacked headers at their
   * measured heights instead of aligning their tops.
   */
  firstRowMm?: readonly number[];
};

type Preset = Omit<BoardVisual, "revisionNote" | "accent">;

// ---------------------------------------------------------------------------
// Family templates. Each preset is shared by boards with the same physical
// form factor and connector placement.
// ---------------------------------------------------------------------------
const PRESETS = {
  sbc: {
    template: "sbc-40pin",
    form: "horizontal",
    headerKind: "header2x",
    aspect: 1.5,
    usb: "none",
    ports: ["ethernet", "usb-a", "hdmi", "audio"],
    orientation: "Component side up, 40-pin GPIO header along the top edge",
  },
  sbcZero: {
    template: "sbc-zero",
    form: "horizontal",
    headerKind: "header2x",
    aspect: 2.3,
    usb: "bottom",
    ports: ["camera", "hdmi"],
    orientation: "Component side up, 40-pin GPIO header along the top edge",
  },
  jetson: {
    template: "jetson-carrier",
    form: "horizontal",
    headerKind: "header2x",
    aspect: 1.35,
    usb: "none",
    ports: ["ethernet", "usb-a", "hdmi"],
    orientation:
      "Carrier board component side up, 40-pin header along the top edge",
  },
  pico: {
    template: "pico",
    form: "vertical",
    headerKind: "edge-dual",
    aspect: 0.42,
    usb: "top",
    ports: ["usb-micro"],
    orientation: "USB at top, component side up, castellated edges left/right",
  },
  esp32Devkit: {
    template: "esp32-devkit",
    form: "vertical",
    headerKind: "edge-dual",
    aspect: 0.4,
    usb: "bottom",
    ports: ["usb-micro"],
    orientation: "USB at the bottom, component side up, headers on both edges",
  },
  moduleDip: {
    template: "module-dip",
    form: "vertical",
    headerKind: "edge-dual",
    aspect: 0.42,
    usb: "top",
    ports: ["usb-micro"],
    orientation: "USB at top, component side up, headers on both long edges",
  },
  feather: {
    template: "feather",
    form: "vertical",
    headerKind: "edge-dual",
    aspect: 0.46,
    usb: "top",
    ports: ["usb-c", "jst"],
    orientation: "USB at top, JST battery at top-right beside the short header, component side up",
  },
  xiao: {
    template: "xiao",
    form: "vertical",
    headerKind: "edge-dual",
    aspect: 17.8 / 21,
    usb: "top",
    ports: ["usb-c"],
    orientation: "USB-C at top, component side up, 7 pads down each long edge",
  },
  nano: {
    template: "arduino-nano",
    form: "vertical",
    headerKind: "edge-dual",
    aspect: 0.4,
    usb: "top",
    ports: ["usb-micro"],
    orientation: "USB at top, component side up, headers on both long edges",
  },
  mkr: {
    template: "arduino-mkr",
    form: "vertical",
    headerKind: "edge-dual",
    aspect: 0.34,
    usb: "top",
    ports: ["usb-micro", "jst"],
    orientation: "USB at top, component side up, headers on both long edges",
  },
  stm32Pill: {
    template: "stm32-pill",
    form: "vertical",
    headerKind: "edge-dual",
    aspect: 0.34,
    usb: "top",
    ports: ["usb-micro"],
    orientation: "USB at top, component side up, 2x20 headers on both edges",
  },
  arduinoUno: {
    template: "arduino-uno",
    form: "horizontal",
    headerKind: "shield-split",
    aspect: 1.3,
    usb: "left",
    ports: ["usb-a", "barrel"],
    orientation: "Component side up, shield headers along the long edges",
  },
  arduinoMega: {
    template: "arduino-mega",
    form: "horizontal",
    headerKind: "shield-split",
    aspect: 1.9,
    usb: "left",
    ports: ["usb-a", "barrel"],
    orientation: "Component side up, shield headers along the long edges",
  },
  nucleo144: {
    template: "nucleo-144-zio",
    form: "vertical",
    headerKind: "zio-quad",
    // 70 x 133.34 mm per the UM2407 mechanical drawing.
    aspect: 0.525,
    usb: "top",
    ports: ["usb-micro", "usb-micro", "ethernet"],
    orientation:
      "ST-LINK at top, component side up — Zio CN8/CN9 down the left edge, CN7/CN10 down the right",
    // CN7, CN8, CN9, CN10, measured from the UM2407 mechanical drawing
    // (Figure 6): CN7 starts 9.1 mm above CN8, and CN9 and CN10 end level.
    firstRowMm: [32.9, 42.04, 64.9, 59.8],
  },
  nucleo: {
    template: "nucleo-64",
    form: "horizontal",
    headerKind: "shield-split",
    aspect: 1.45,
    usb: "top",
    orientation: "Component side up, Arduino + Morpho headers on the long edges",
  },
  devKit: {
    template: "arduino-footprint-dk",
    form: "horizontal",
    headerKind: "shield-split",
    aspect: 1.3,
    usb: "top",
    orientation: "Component side up, Arduino-style headers on the long edges",
  },
  launchpad: {
    template: "launchpad",
    form: "horizontal",
    headerKind: "shield-split",
    aspect: 1.05,
    usb: "top",
    orientation: "Component side up, BoosterPack headers on the long edges",
  },
  microbit: {
    template: "microbit",
    form: "horizontal",
    headerKind: "edge-connector",
    aspect: 1.24,
    usb: "top",
    ports: ["usb-micro"],
    orientation: "Front side up, gold edge connector along the bottom",
  },
  grouped: {
    template: "grouped-schematic",
    form: "vertical",
    headerKind: "group-strips",
    aspect: 1.6,
    notToScale: true,
    orientation:
      "Signals grouped by function — schematic layout, not to physical scale",
  },
} satisfies Record<string, Preset>;

function preset(
  key: keyof typeof PRESETS,
  overrides?: Partial<BoardVisual>,
): BoardVisual {
  return { ...PRESETS[key], ...overrides };
}

// ---------------------------------------------------------------------------
// Per-board assignment. Every catalog board id maps to exactly one visual.
// ---------------------------------------------------------------------------
export const boardVisuals: Record<string, BoardVisual> = {
  // --- Raspberry Pi & 40-pin SBCs -----------------------------------------
  "raspberry-pi-5": preset("sbc", { ports: ["ethernet", "usb-a", "hdmi"] }),
  "raspberry-pi-4-model-b": preset("sbc"),
  "raspberry-pi-3-model-b-plus": preset("sbc"),
  "raspberry-pi-3-model-a-plus": preset("sbc", {
    aspect: 65 / 56,
    ports: ["usb-a", "hdmi", "camera"],
  }),
  "raspberry-pi-400": preset("sbc", {
    aspect: 2.6,
    ports: ["usb-a", "hdmi", "ethernet"],
    revisionNote: "Header sits on the rear edge of the keyboard unit.",
  }),
  "raspberry-pi-500": preset("sbc", {
    aspect: 2.6,
    ports: ["usb-a", "hdmi", "ethernet"],
    revisionNote: "Header sits on the rear edge of the keyboard unit.",
  }),
  "raspberry-pi-2-model-b": preset("sbc"),
  "raspberry-pi-1-model-b-plus": preset("sbc"),
  "raspberry-pi-zero-2-w": preset("sbcZero"),
  "raspberry-pi-zero-w": preset("sbcZero"),
  "raspberry-pi-zero": preset("sbcZero"),
  "banana-pi-bpi-m5": preset("sbc"),
  "banana-pi-bpi-m2-zero": preset("sbcZero"),
  "odroid-c4": preset("sbc"),
  "pine64-rockpro64": preset("sbc", { aspect: 1.6, ports: ["ethernet", "usb-a", "hdmi"] }),
  "libre-computer-le-potato": preset("sbc"),
  "orange-pi-5": preset("sbc", {
    aspect: 100 / 62,
    orientation: "Component side up, 26-pin expansion header along the top edge",
    revisionNote: "The illustration follows the Orange Pi 5 V1.3.2 component layout. Check the revision printed on your board.",
  }),
  "radxa-zero-3w": preset("sbcZero"),
  "radxa-zero-3e": preset("sbcZero", { ports: ["ethernet", "hdmi"] }),
  "radxa-rock-5b": preset("sbc"),
  "odroid-n2-plus": preset("sbc"),
  "odroid-m1": preset("sbc"),
  "pine64-quartz64-model-b": preset("sbc"),
  "khadas-vim4": preset("sbc", { aspect: 1.3 }),
  "seeed-reterminal": preset("sbc", {
    aspect: 1.5,
    ports: ["ethernet", "usb-a"],
    revisionNote:
      "40-pin expansion header is exposed on the rear of the HMI enclosure.",
  }),
  "beagley-ai": preset("sbc"),
  "seeed-beaglebone-green": preset("grouped", { accent: "#0f766e" }),
  "seeed-wio-terminal": preset("sbc", {
    aspect: 1.1,
    ports: ["usb-c"],
    revisionNote:
      "Raspberry-Pi-style 40-pin port is on the bottom edge of the handheld.",
  }),

  // --- Jetson carriers -----------------------------------------------------
  "jetson-orin-nano-dev-kit": preset("jetson"),
  "nvidia-jetson-nano-dev-kit": preset("jetson"),
  "nvidia-jetson-xavier-nx-dev-kit": preset("jetson"),

  // --- RP2040 / Pico family -----------------------------------------------
  "raspberry-pi-pico": preset("pico"),
  "raspberry-pi-pico-w": preset("pico"),
  "raspberry-pi-pico-2": preset("pico"),
  "raspberry-pi-pico-2-w": preset("pico"),

  // --- ESP32 DevKits -------------------------------------------------------
  "esp32-devkit-v1": preset("esp32Devkit"),
  "esp32-devkitc": preset("esp32Devkit", {
    source: "groups",
    revisionNote:
      "J2 and J3 follow the official ESP32-DevKitC V4 header numbering.",
  }),
  "esp32-s3-devkitc-1": preset("esp32Devkit"),
  "esp32-c3-devkitm-1": preset("esp32Devkit", { aspect: 0.36 }),
  "esp32-c3-devkitc-02": preset("esp32Devkit", {
    aspect: 0.48,
    revisionNote:
      "J1 and J3 follow the official ESP32-C3-DevKitC-02 header numbering, which is not the DevKitM-1 order.",
  }),
  "esp32-s2-devkitm-1": preset("esp32Devkit", { aspect: 0.4 }),
  "esp32-c6-devkitc-1": preset("esp32Devkit"),
  "esp32-h2-devkitm-1": preset("esp32Devkit", { ports: ["usb-c"] }),
  "esp32-s2-saola-1": preset("esp32Devkit", { aspect: 0.36 }),
  "nodemcu-devkit-v1": preset("esp32Devkit", { aspect: 0.46 }),

  // --- XIAO / QT Py tiny castellated --------------------------------------
  "seeed-xiao-rp2040": preset("xiao"),
  "seeed-xiao-esp32s3": preset("xiao"),
  "seeed-xiao-samd21": preset("xiao"),
  "seeed-xiao-nrf52840": preset("xiao"),
  "seeed-xiao-esp32c3": preset("xiao"),
  "seeed-xiao-esp32c6": preset("xiao"),
  "adafruit-qt-py-esp32-s3": preset("xiao"),
  "adafruit-qt-py-esp32-c3": preset("xiao"),
  "adafruit-qt-py-rp2040": preset("xiao"),

  // --- Adafruit Feather ----------------------------------------------------
  "adafruit-feather-rp2040": preset("feather"),
  "adafruit-feather-m4-express": preset("feather"),
  "adafruit-feather-nrf52840-express": preset("feather"),
  "adafruit-esp32-s3-feather": preset("feather"),

  // --- Arduino Nano family -------------------------------------------------
  "arduino-nano": preset("nano"),
  "arduino-nano-every": preset("nano"),
  "arduino-nano-33-iot": preset("nano"),
  "arduino-nano-rp2040-connect": preset("nano"),
  "arduino-nano-33-ble-sense": preset("nano"),
  "arduino-nano-esp32": preset("nano", { ports: ["usb-c"] }),

  // --- Arduino MKR family --------------------------------------------------
  "arduino-mkr-zero": preset("mkr"),
  "arduino-mkr-wifi-1010": preset("mkr"),
  "arduino-mkr-wan-1310": preset("mkr"),

  // --- STM32 pills ---------------------------------------------------------
  "stm32f103-blue-pill": preset("stm32Pill", { accent: "#1d4ed8" }),
  "weact-black-pill-stm32f411": preset("stm32Pill", {
    accent: "#27272a",
    ports: ["usb-c"],
  }),

  // --- Teensy / Pro Micro / ESP32 Thing (DIP modules) ---------------------
  "teensy-32": preset("grouped", { accent: "#166534" }),
  "teensy-40": preset("moduleDip", { aspect: 0.46, ports: ["usb-micro"] }),
  "teensy-lc": preset("moduleDip", { aspect: 0.46, ports: ["usb-micro"] }),
  "sparkfun-pro-micro-rp2040": preset("moduleDip", {
    aspect: 0.5,
    ports: ["usb-c"],
  }),
  "arduino-pro-mini": preset("grouped", { accent: "#0e7c86" }),
  "sparkfun-esp32-thing": preset("moduleDip", { aspect: 0.4 }),
  "lolin-d1-mini": preset("moduleDip", {
    aspect: 25.6 / 34.2,
    revisionNote: "The illustration shows the D1 mini V4.0. Earlier revisions use different USB connectors and radio layouts.",
  }),

  // --- MilkV Duo (grouped left/right edges → edge-dual) -------------------
  "milkv-duo": preset("moduleDip", { aspect: 0.42, source: "groups" }),

  // --- Arduino UNO-footprint shields --------------------------------------
  "arduino-uno-rev3": preset("arduinoUno"),
  "arduino-uno-r4-wifi": preset("arduinoUno", { ports: ["usb-c", "barrel"] }),
  "arduino-uno-r4-minima": preset("arduinoUno", { ports: ["usb-c", "barrel"] }),
  "arduino-leonardo": preset("grouped", { accent: "#0e7c86" }),
  "arduino-zero": preset("grouped", { accent: "#0e7c86" }),
  "arduino-micro": preset("grouped", { accent: "#0e7c86" }),

  // --- Arduino Mega-footprint shields -------------------------------------
  "arduino-mega-2560-rev3": preset("arduinoMega"),
  "arduino-due": preset("arduinoMega", { ports: ["usb-micro", "barrel"] }),

  // --- Nucleo-144 (Zio) ----------------------------------------------------
  "stm32-nucleo-h753zi": preset("nucleo144", { accent: "#155e75" }),

  // --- Nucleo-64 -----------------------------------------------------------
  "stm32-nucleo-f401re": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-f103rb": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-f446re": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-l476rg": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-g071rb": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-f411re": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-f072rb": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-f091rc": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-f303re": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-f334r8": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-g431rb": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-g474re": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-g0b1re": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-c031c6": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-l053r8": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-l073rz": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-l152re": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-h503rb": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-l432kc": preset("nano"),
  "stm32-nucleo-g431kb": preset("nano"),
  "stm32-nucleo-f303k8": preset("nano"),
  "raspberry-pi-3-model-b": preset("sbc"),
  "raspberry-pi-1-model-a-plus": preset("sbc", { aspect: 65 / 56 }),
  "adafruit-feather-rp2350": preset("feather"),
  "adafruit-kb2040": preset("feather"),
  "waveshare-rp2350-plus": preset("pico"),
  "waveshare-rp2350-zero": preset("grouped"),
  "adafruit-feather-esp32-v2": preset("feather"),
  "adafruit-feather-esp32-s2": preset("feather"),
  "adafruit-qt-py-esp32-s2": preset("xiao"),
  "adafruit-feather-m0-express": preset("feather"),
  "arduino-nano-33-ble": preset("nano"),
  "arduino-nano-33-ble-sense-rev2": preset("nano"),
  "arduino-mkr-1000-wifi": preset("mkr"),
  "sparkfun-redboard-qwiic": preset("arduinoUno"),
  "sparkfun-pro-micro": preset("nano"),
  "seeed-xiao-esp32s3-sense": preset("xiao"),
  "seeed-xiao-nrf52840-sense": preset("xiao"),
  "libre-computer-alta": preset("sbc"),
  "libre-computer-solitude": preset("sbc"),
  "libre-computer-tritium-h5": preset("sbc"),
  "orange-pi-zero-2w": preset("sbcZero", { aspect: 65 / 30, revisionNote: "The 40-pin footprint may be supplied without a soldered header." }),
  "orange-pi-3b": preset("sbc", { aspect: 85 / 56, revisionNote: "Component placement varies between Orange Pi 3B revisions. Check the markings on your board." }),
  "orange-pi-5-plus": preset("sbc", { aspect: 75 / 100 }),

  // --- Nordic / Arduino-footprint dev kits --------------------------------
  "nordic-nrf52840-dk": preset("devKit", { accent: "#1d4ed8" }),
  "nordic-nrf5340-dk": preset("devKit", { accent: "#1d4ed8" }),
  "nordic-nrf52-dk": preset("devKit", { accent: "#1d4ed8" }),

  // --- TI MSP430 LaunchPad (two BoosterPack rows) -------------------------
  "ti-msp-exp430g2et-launchpad": preset("launchpad", { accent: "#b91c1c" }),

  // --- micro:bit -----------------------------------------------------------
  "bbc-microbit-v2": preset("microbit", { accent: "#0d9488" }),

  // --- Function-grouped / schematic (not to physical scale) ---------------
  "teensy-41": preset("moduleDip", { aspect: 0.3, ports: ["usb-micro"] }),
  "beaglebone-black": preset("grouped", { accent: "#7e22ce" }),
  "beaglebone-ai-64": preset("grouped", { accent: "#7e22ce" }),
  "adafruit-metro-esp32-s3": preset("grouped"),
  "adafruit-metro-m4-express": preset("grouped"),
  "adafruit-grand-central-m4-express": preset("grouped"),
  "arduino-giga-r1-wifi": preset("grouped", { accent: "#0e7c86" }),
  "sparkfun-redboard-artemis-atp": preset("grouped", { accent: "#b91c1c" }),
  "sparkfun-redboard-turbo": preset("grouped", { accent: "#b91c1c" }),
  "sparkfun-thing-plus-rp2040": preset("grouped", { accent: "#b91c1c" }),
  "sparkfun-thing-plus-esp32-wroom-usbc": preset("grouped", {
    accent: "#b91c1c",
  }),
  "particle-photon-2": preset("grouped", { accent: "#0ea5e9" }),
  "particle-boron": preset("grouped", { accent: "#0ea5e9" }),
  "particle-argon": preset("grouped", { accent: "#0ea5e9" }),
  "adafruit-itsybitsy-m4": preset("grouped"),
  "adafruit-itsybitsy-rp2040": preset("grouped"),
  "lolin-s2-mini": preset("grouped"),
  "waveshare-rp2040-zero": preset("grouped"),
  "lilygo-t-display-s3": preset("grouped"),
  "ti-lp-mspm0g3507": preset("grouped", { accent: "#b91c1c" }),
  "silabs-xg24-explorer-kit": preset("grouped", { accent: "#1d4ed8" }),

  // --- Lattice Semiconductor FPGA boards ------------------------------------
  // MachXO2 / MachXO3D family
  "lattice-machxo2-breakout": preset("grouped", {
    accent: "#6d28d9",
    ports: ["usb-mini"],
  }),
  "lattice-machxo3d-breakout": preset("grouped", {
    accent: "#6d28d9",
    ports: ["usb-mini"],
    revisionNote: "UG FPGA-UG-02084 v0.90 (Jul 2019) was preliminary; check for updated revisions.",
  }),
  // iCE40 / CrossLink-NX families
  "lattice-icestick": preset("grouped", {
    accent: "#6d28d9",
    ports: ["usb-a"],
  }),
  "lattice-machxo3l-starter": preset("grouped", {
    accent: "#6d28d9",
    ports: ["usb-mini"],
  }),
  "lattice-crosslink-nx-eval": preset("grouped", {
    accent: "#6d28d9",
    ports: ["usb-micro"],
  }),

  // --- Industry / education boards (July 2026 research batch) --------------
  "nxp-frdm-kl25z": preset("grouped", {
    accent: "#0066a1",
    revisionNote:
      "Rev. E headers are shown as connector groups in ascending designator order.",
  }),
  "digilent-nexys-a7-100t": preset("grouped", {
    accent: "#b45309",
    revisionNote:
      "Five Pmod ports are grouped by connector; JXADC is the dual analog/digital port.",
  }),
  "terasic-de10-lite": preset("grouped", {
    accent: "#166534",
    revisionNote:
      "JP1 and the four Arduino R3 headers are grouped by physical connector.",
  }),
  // Coral has a Raspberry-Pi-style 40-pin header along the top edge.
  "google-coral-dev-board": preset("sbc", {
    accent: "#ea8600",
    ports: ["ethernet", "usb-a", "hdmi", "usb-c"],
  }),
  // The remaining boards have official pin references linked but no in-app
  // map yet, so only artwork renders; presets match their physical form.
  "stm32f4-discovery": preset("devKit", {
    accent: "#155e75",
    ports: ["usb-micro"],
  }),
  "ti-ek-tm4c123gxl-launchpad": preset("launchpad", { accent: "#b91c1c" }),
  "digilent-arty-a7": preset("devKit", { accent: "#b45309" }),
  "digilent-basys-3": preset("devKit", {
    accent: "#b45309",
    usb: "left",
    ports: ["usb-micro", "usb-a"],
  }),
  "arduino-portenta-h7": preset("mkr", { accent: "#0e7c86", ports: ["usb-c"] }),
  "nordic-nrf9160-dk": preset("devKit", { accent: "#1d4ed8" }),

  // --- RISC-V frontier boards (July 2026 research batch) -------------------
  "starfive-visionfive-2": preset("sbc", {
    accent: "#1d4ed8",
    ports: ["ethernet", "usb-a", "hdmi", "usb-c"],
    revisionNote:
      "Header is physically Raspberry-Pi-shaped; GPIO numbering is StarFive's, not BCM.",
  }),
  // Single row of 18 pins on a handheld — rendered as a function-grouped strip
  // rather than a two-row header.
  "flipper-zero": preset("grouped", {
    accent: "#ff8200",
    ports: ["usb-c"],
    revisionNote: "Map follows the F7 (STM32WB55) main-board firmware target.",
  }),
  // Espressif documents J1 as a flat 1-40 list, so it renders as a grouped
  // strip rather than an interleaved 2xN header.
  "esp32-p4-function-ev-board": preset("grouped", {
    accent: "#334155",
    ports: ["usb-c", "camera"],
    revisionNote: "Header table follows board revision v1.52.",
  }),
  "radxa-rock-3a": preset("sbc", {
    ports: ["ethernet", "usb-a", "hdmi", "usb-c"],
    revisionNote:
      "Hardware V1.3/V1.31 header; V1.2 differs on pins 7, 16, 17, 22, 27, 28, and 37.",
  }),

  // --- Professional FPGA / carrier dev kits (August 2026 research batch) ---
  "digilent-zybo-z7-20": preset("grouped", {
    accent: "#b45309",
    revisionNote:
      "Z7-20 six-Pmod layout, grouped by connector. The Z7-10 variant has no JB.",
  }),
  "digilent-arty-s7-50": preset("grouped", {
    accent: "#b45309",
    revisionNote:
      "Rev. E: four Pmods plus the Arduino/chipKIT shield header, grouped by connector.",
  }),
  "digilent-cmod-a7-35t": preset("grouped", {
    accent: "#b45309",
    revisionNote:
      "DIP rows and Pmod JA are grouped; the A7-15T and A7-35T connector maps are identical.",
  }),
  // Full-size carrier with the 40-pin header along the top edge.
  "nvidia-jetson-agx-orin-devkit": preset("jetson", {
    accent: "#3f6212",
    ports: ["ethernet", "usb-a", "usb-c"],
    revisionNote:
      "J30 header verified against carrier specification SP-10900-001 rev 1.2.",
  }),

  // --- Espressif module dev kits (August 2026 research batch) --------------
  // Two-header modules: J1 and J3 run down the two long edges, so the rows
  // come from the pinout's groups rather than a left/right pin split.
  "esp32-c61-devkitc-1": preset("esp32Devkit", {
    source: "groups",
    ports: ["usb-c"],
    revisionNote:
      "J1/J3 map for v2.0 (PW-2025-05-0781 and later); earlier v1.0 boards differ.",
  }),
  "esp8684-devkitm-1": preset("esp32Devkit", {
    source: "groups",
    ports: ["usb-micro"],
    revisionNote:
      "v1.1 header; v1.1 moved the RGB LED from GPIO8 alone to GPIO0/GPIO1/GPIO8.",
  }),
  "esp32-s3-devkitm-1": preset("esp32Devkit", {
    source: "groups",
    revisionNote:
      "MINI-module header — not interchangeable with the WROOM ESP32-S3-DevKitC-1.",
  }),
  "esp32-c6-devkitm-1": preset("esp32Devkit", {
    source: "groups",
    revisionNote:
      "MINI-module 30-pin header; the ESP32-C6-DevKitC-1 has 32 in a different order.",
  }),

  // --- Officially documented boards (August 2026 research batch) ---------
  "arduino-nicla-sense-me": preset("grouped", {
    accent: "#0e7c86",
    ports: ["usb-micro", "jst"],
    revisionNote:
      "SKU ABX00050; J1, J2, and the mixed-voltage debug fins are grouped by connector.",
  }),
  "milkv-duo-s-v12": preset("grouped", {
    accent: "#3f4654",
    ports: ["usb-c", "usb-a", "ethernet", "camera"],
    revisionNote:
      "Hardware V1.2+; J3 pin 9 is GND. Connectors are grouped and not drawn to scale.",
  }),
  "esp32-c5-devkitc-1": preset("grouped", {
    accent: "#334155",
    ports: ["usb-c"],
    revisionNote:
      "Header map is for board v1.2, production order PW-2025-04-0446 and later.",
  }),
  // --- October 2026 additions ---------------------------------------------
  "arduino-uno-q": preset("arduinoUno", {
    ports: ["usb-c"],
    revisionNote: "UNO-style headers only; JSPI, Qwiic, JMISC, and JMEDIA are not drawn.",
  }),
  "arduino-nano-r4": preset("nano", { ports: ["usb-c"] }),
  "arduino-nano-matter": preset("nano", { ports: ["usb-c"] }),
  "seeed-xiao-mg24": preset("xiao"),
  "seeed-xiao-rp2350": preset("xiao"),
  "seeed-xiao-nrf54l15": preset("xiao"),
  "seeed-xiao-nrf54lm20a": preset("xiao"),
  "seeed-xiao-esp32c5": preset("xiao"),
  "seeed-xiao-ra4m1": preset("xiao"),
  "raspberry-pi-500-plus": preset("sbc", {
    aspect: 2.6,
    ports: ["usb-a", "hdmi", "ethernet"],
    revisionNote: "Header sits on the rear edge of the keyboard unit.",
  }),
  // --- December 2026 additions --------------------------------------------
  "orange-pi-zero-3w": preset("sbcZero", { aspect: 65 / 32 }),
  "orange-pi-zero-4": preset("sbc", {
    aspect: 50 / 55,
    revisionNote: "Only the 26-pin header is mapped. The 13-pin header on the opposite edge is not.",
  }),
  "orange-pi-4-pro": preset("sbc", { aspect: 89 / 56 }),
  "orange-pi-5-pro": preset("sbc", { aspect: 89 / 56 }),
  "orange-pi-5-ultra": preset("sbc", { aspect: 89 / 57 }),
  "orange-pi-rv2": preset("sbc", { aspect: 56 / 89 }),
  "radxa-cubie-a5e": preset("sbc", { aspect: 65 / 55 }),
  "radxa-cubie-a7a": preset("sbc", { aspect: 85 / 56 }),
  "radxa-cubie-a7z": preset("sbcZero", { aspect: 65 / 30 }),
  "radxa-rock-4d": preset("sbc", { aspect: 85 / 56 }),
  "radxa-rock-5t": preset("sbc", {
    aspect: 110 / 82,
    revisionNote: "Map is for hardware V1.2. Pins 27 and 28 differ on the industrial V2.01 board.",
  }),
  "radxa-dragon-q6a": preset("sbc", { aspect: 85 / 56 }),
  "banana-pi-bpi-f3": preset("sbc", { aspect: 100 / 148 }),
  "adafruit-feather-esp32-c6": preset("feather"),
  "adafruit-itsybitsy-esp32": preset("moduleDip", { aspect: 0.5, ports: ["usb-micro"] }),
  "adafruit-qt-py-ch32v203": preset("xiao"),
  "adafruit-metro-rp2350": preset("grouped"),
  "adafruit-metro-esp32-p4": preset("grouped"),
  "adafruit-fruit-jam": preset("sbc", { aspect: 85.725 / 53.98 }),
  "sparkfun-thing-plus-esp32-c5": preset("feather"),
  "sparkfun-thing-plus-esp32-c6": preset("feather"),
  "sparkfun-thing-plus-rp2350": preset("feather", {
    revisionNote: "The LiPo connector is reversed on hardware v10 and fixed on v11.",
  }),
  "sparkfun-pro-micro-rp2350": preset("moduleDip", { aspect: 0.54, ports: ["usb-c"] }),
  "sparkfun-iot-redboard-rp2350": preset("grouped", {
    accent: "#b91c1c",
    revisionNote: "The analog header runs A5 to A0 from the VIN end, the reverse of an Arduino Uno.",
  }),
  "sparkfun-iot-redboard-esp32-p4": preset("grouped", {
    accent: "#b91c1c",
    revisionNote: "The analog header runs A5 to A0 from the VIN end, the reverse of an Arduino Uno.",
  }),
  "esp32-s31-function-coreboard-1": preset("sbc", {
    aspect: 65 / 55,
    accent: "#334155",
    revisionNote: "Map follows schematic v1.0 (May 2026).",
  }),
  "stm32-nucleo-c562re": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-c542rc": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-c092rc": preset("nucleo", { accent: "#155e75" }),
  "stm32-nucleo-u385rg-q": preset("nucleo", {
    accent: "#155e75",
    revisionNote: "Map is for MB1841E and F. On MB1841D, D14 is PB7 and D15 is PB6.",
  }),
  // The radio board covers the space where other Nucleo-64 boards carry their
  // ST-LINK section and buttons, so this one stays off the Nucleo template.
  "stm32-nucleo-wba65ri": preset("grouped", { accent: "#155e75" }),
  "nxp-frdm-mcxa346": preset("grouped", { accent: "#0066a1" }),
  "seeed-xiao-stm32c5": preset("grouped", { ports: ["usb-c"] }),
  "seeed-xiao-nrf52840-plus": preset("grouped", { ports: ["usb-c"] }),
  "seeed-xiao-esp32s3-plus": preset("grouped", { ports: ["usb-c"] }),
  "weact-rp2350b-core": preset("grouped", { accent: "#27272a", ports: ["usb-c"] }),
  "weact-mspm0g3507-core": preset("moduleDip", { accent: "#27272a", aspect: 0.4, ports: ["usb-c"] }),
  "weact-stm32h523-core": preset("stm32Pill", { accent: "#27272a", ports: ["usb-c"] }),
  "weact-stm32c552-core": preset("stm32Pill", { accent: "#1d4ed8", ports: ["usb-c"] }),
  "weact-esp32-c5-a": preset("esp32Devkit", { accent: "#27272a", ports: ["usb-c", "usb-c"] }),
  "waveshare-esp32-c5-wifi6-kit": preset("esp32Devkit", { accent: "#27272a", ports: ["usb-c", "usb-c"] }),
  "heltec-wifi-lora-32-v4": preset("esp32Devkit", {
    accent: "#27272a",
    aspect: 25.4 / 51.7,
    ports: ["usb-c"],
    revisionNote: "Radio amplifier control is GPIO46 on V4.2 and GPIO5 on V4.3.",
  }),
  "arduino-nano-xl-link": preset("grouped", { accent: "#0e7c86", ports: ["usb-c"] }),
  // --- December 2026 follow-up ------------------------------------------
  "waveshare-rp2350-one": preset("grouped", { ports: ["usb-a"] }),
  "waveshare-rp2350-tiny": preset("grouped"),
  "waveshare-rp2350b-plus-w": preset("grouped", { ports: ["usb-c"] }),
  "waveshare-esp32-h2-zero": preset("grouped", { ports: ["usb-c"] }),
  "waveshare-esp32-c5-zero": preset("grouped", { ports: ["usb-c"] }),
  "waveshare-esp32-p4-eth": preset("grouped", { accent: "#27272a", ports: ["usb-c", "ethernet"] }),
  "waveshare-esp32-p4-wifi6": preset("grouped", { accent: "#27272a", ports: ["usb-c"] }),
  "nxp-frdm-mcxa266": preset("grouped", { accent: "#0066a1" }),
  "nxp-frdm-mcxa366": preset("grouped", { accent: "#0066a1" }),
  "arduino-ventuno-q": preset("grouped", {
    accent: "#0e7c86",
    ports: ["usb-c", "usb-a", "ethernet"],
    revisionNote: "UNO-style headers and JSPI only; the MPU header and bottom connectors are not drawn.",
  }),
  "heltec-wifi-lora-32-v4-r8": preset("esp32Devkit", {
    accent: "#27272a",
    aspect: 25.4 / 51.7,
    ports: ["usb-c"],
    revisionNote: "Map follows the V4.3.2 R8 schematic.",
  }),
  "m5stack-stamp-s3bat": preset("grouped", { accent: "#27272a", ports: ["usb-c"] }),
  "m5stack-stamp-s3a": preset("grouped", { accent: "#27272a", ports: ["usb-c"] }),
  "renesas-ek-ra4l1": preset("grouped", { accent: "#1e3a8a" }),
};

// Default PCB accent by vendor, used when a visual does not specify one.
const vendorAccents: Record<string, string> = {
  "Raspberry Pi": "#15803d",
  Arduino: "#0e7c86",
  Adafruit: "#1f2937",
  Espressif: "#334155",
  Seeed: "#0f766e",
  "Seeed Studio": "#0f766e",
  SparkFun: "#b91c1c",
  "Pine64": "#166534",
  PINE64: "#166534",
  Hardkernel: "#9a3412",
  NVIDIA: "#3f6212",
  STMicroelectronics: "#155e75",
  "Nordic Semiconductor": "#1d4ed8",
  "Texas Instruments": "#b91c1c",
  Particle: "#0ea5e9",
  "Lattice Semiconductor": "#6d28d9",
  PJRC: "#166534",
  "BBC micro:bit": "#0d9488",
  "Micro:bit Educational Foundation": "#0d9488",
  BeagleBoard: "#7e22ce",
  Digilent: "#b45309",
  "NXP Semiconductors": "#0066a1",
  Terasic: "#166534",
  "Google Coral": "#ea8600",
};

export function accentForBoard(boardId: string, vendor: string): string {
  return (
    boardVisuals[boardId]?.accent ?? vendorAccents[vendor] ?? "#3f4654"
  );
}
