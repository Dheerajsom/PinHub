/**
 * What changed on PinHub, newest first: the record behind /updates.
 *
 * Rules for an entry (test/updates.test.ts enforces them):
 * - `date` is the day the release was announced on this page. The changes may have
 *   been live before that.
 * - Every board added to the catalog is listed under the release that added it.
 * - A corrected pin's `now` is what the catalog says today. If a later change
 *   moves it again, edit the older entry too, or drop the pin from it.
 * - `recheck` is for wrong pin data only: someone who wired from the old page
 *   could have made a wrong connection. A note, warning, or link is not that.
 */

export type PinCorrection = { position: number; was: string; now: string };

export type Correction = {
  title: string;
  detail: string;
  boardIds: readonly string[];
  /** The pins as PinHub had them and as they are now. The same on every listed board. */
  pins?: readonly PinCorrection[];
  /** True when following the old page could have led to a wrong connection. */
  recheck?: true;
};

export type SiteChange = {
  title: string;
  detail: string;
  /** A page on PinHub, or an https link to the repository. */
  href?: string;
  /** What the link opens. */
  linkLabel?: string;
};

export type Release = {
  /** UTC day, YYYY-MM-DD. */
  date: string;
  corrections?: readonly Correction[];
  addedBoardIds?: readonly string[];
  site?: readonly SiteChange[];
};

/** Boards in the catalog before the oldest release listed here. */
export const boardsBeforeFirstRelease = 196;

export const releases: readonly Release[] = [
  {
    date: "2027-01-01",
    corrections: [
      {
        title: "The 5V and 3V3 pads were numbered the wrong way round",
        detail:
          "Waveshare's schematics put 3V3 on pad 21 and 5V on pad 23. If you counted pads from PinHub instead of reading the names on the board, check those two wires before you power it.",
        boardIds: ["waveshare-rp2040-zero", "waveshare-rp2350-zero"],
        pins: [
          { position: 21, was: "5V", now: "3V3" },
          { position: 23, was: "3V3", now: "5V" },
        ],
        recheck: true,
      },
      {
        title: "Three header pins had the wrong GPIO name",
        detail:
          "The PWM channels on two of them were swapped as well: pin 16 is PWM1 and pin 24 is PWM11. If your code uses these pins, check which GPIO it drives.",
        boardIds: ["orange-pi-5"],
        pins: [
          { position: 16, was: "GPIO1_D4", now: "GPIO1_D3" },
          { position: 24, was: "GPIO1_A3", now: "GPIO1_C4" },
          { position: 26, was: "GPIO1_A2", now: "GPIO1_A3" },
        ],
        recheck: true,
      },
      {
        title: "Notes named the wrong chip",
        detail:
          "The notes under these pin maps described an RP2040. All four boards use an RP2350. This mistake did not change any pin.",
        boardIds: [
          "raspberry-pi-pico-2",
          "raspberry-pi-pico-2-w",
          "waveshare-rp2350-plus",
          "waveshare-rp2350-zero",
        ],
      },
      {
        title: "Added a warning about internal pull-downs",
        detail:
          "The A2 version of the RP2350 has a known fault with GPIO inputs, erratum E9. Read Raspberry Pi's datasheet before you rely on an internal pull-down.",
        boardIds: [
          "raspberry-pi-pico-2",
          "raspberry-pi-pico-2-w",
          "waveshare-rp2350-plus",
          "waveshare-rp2350-zero",
          "seeed-xiao-rp2350",
        ],
      },
      {
        title: "Reworded the 5 V note",
        detail:
          "The pages said these pins are not 5 V tolerant. Raspberry Pi's datasheet says they tolerate 5 V only while the chip has power, so PinHub now says to treat them as 3.3 V only.",
        boardIds: [
          "raspberry-pi-pico-2",
          "raspberry-pi-pico-2-w",
          "waveshare-rp2350-plus",
          "waveshare-rp2350-zero",
          "adafruit-feather-rp2350",
        ],
      },
      {
        title: "Marked GPIO25 as a strapping pin",
        detail:
          "The ESP32-H2 can read this pin at reset to choose its JTAG source. By default the chip ignores it.",
        boardIds: ["esp32-h2-devkitm-1"],
      },
    ],
    addedBoardIds: [
      "adafruit-feather-esp32-c6",
      "adafruit-fruit-jam",
      "adafruit-itsybitsy-esp32",
      "adafruit-metro-esp32-p4",
      "adafruit-metro-rp2350",
      "adafruit-qt-py-ch32v203",
      "arduino-nano-xl-link",
      "arduino-ventuno-q",
      "banana-pi-bpi-f3",
      "esp32-s31-function-coreboard-1",
      "heltec-wifi-lora-32-v4",
      "heltec-wifi-lora-32-v4-r8",
      "m5stack-stamp-s3a",
      "m5stack-stamp-s3bat",
      "nxp-frdm-mcxa266",
      "nxp-frdm-mcxa346",
      "nxp-frdm-mcxa366",
      "orange-pi-4-pro",
      "orange-pi-5-pro",
      "orange-pi-5-ultra",
      "orange-pi-rv2",
      "orange-pi-zero-3w",
      "orange-pi-zero-4",
      "radxa-cubie-a5e",
      "radxa-cubie-a7a",
      "radxa-cubie-a7z",
      "radxa-dragon-q6a",
      "radxa-rock-4d",
      "radxa-rock-5t",
      "renesas-ek-ra4l1",
      "seeed-xiao-esp32s3-plus",
      "seeed-xiao-nrf52840-plus",
      "seeed-xiao-stm32c5",
      "sparkfun-iot-redboard-esp32-p4",
      "sparkfun-iot-redboard-rp2350",
      "sparkfun-pro-micro-rp2350",
      "sparkfun-thing-plus-esp32-c5",
      "sparkfun-thing-plus-esp32-c6",
      "sparkfun-thing-plus-rp2350",
      "stm32-nucleo-c092rc",
      "stm32-nucleo-c542rc",
      "stm32-nucleo-c562re",
      "stm32-nucleo-u385rg-q",
      "stm32-nucleo-wba65ri",
      "waveshare-esp32-c5-wifi6-kit",
      "waveshare-esp32-c5-zero",
      "waveshare-esp32-h2-zero",
      "waveshare-esp32-p4-eth",
      "waveshare-esp32-p4-wifi6",
      "waveshare-rp2350-one",
      "waveshare-rp2350-tiny",
      "waveshare-rp2350b-plus-w",
      "weact-esp32-c5-a",
      "weact-mspm0g3507-core",
      "weact-rp2350b-core",
      "weact-stm32c552-core",
      "weact-stm32h523-core",
    ],
    site: [
      {
        title: "Run PinHub with Docker",
        detail: "Build the image from a clone of the repository and open your own copy on your computer.",
        href: "https://github.com/Dheerajsom/PinHub/blob/main/docs/docker.md",
        linkLabel: "Docker guide",
      },
    ],
  },
];

export const updateViews = ["all", "corrections", "boards", "site"] as const;
export type UpdateView = (typeof updateViews)[number];

/** `?show=` on /updates. Anything unknown, repeated, or missing shows everything. */
export function parseUpdateView(value: string | string[] | undefined): UpdateView {
  return typeof value === "string" && (updateViews as readonly string[]).includes(value)
    ? (value as UpdateView)
    : "all";
}

/** The releases with only the parts a view asks for; a release left empty is dropped. */
export function releasesFor(view: UpdateView, all: readonly Release[] = releases): Release[] {
  return all
    .map((release) => ({
      date: release.date,
      corrections: view === "all" || view === "corrections" ? release.corrections : undefined,
      addedBoardIds: view === "all" || view === "boards" ? release.addedBoardIds : undefined,
      site: view === "all" || view === "site" ? release.site : undefined,
    }))
    .filter((release) => release.corrections || release.addedBoardIds || release.site);
}

export function countUpdates(all: readonly Release[] = releases) {
  return {
    corrections: all.reduce((sum, release) => sum + (release.corrections?.length ?? 0), 0),
    boards: all.reduce((sum, release) => sum + (release.addedBoardIds?.length ?? 0), 0),
    site: all.reduce((sum, release) => sum + (release.site?.length ?? 0), 0),
  };
}

const dayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** "December 25, 2026", the same on every server and in every browser. */
export function formatReleaseDate(date: string): string {
  return dayFormatter.format(new Date(`${date}T00:00:00Z`));
}

const shortDayFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** "Jan 1", for the catalog's one-line summary. */
export function formatShortReleaseDate(date: string): string {
  return shortDayFormatter.format(new Date(`${date}T00:00:00Z`));
}

function counted(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * "57 boards added, 6 corrections". Site changes are named only when a release
 * has nothing else, since boards and corrections are what people come back for.
 */
export function summarizeRelease({ addedBoardIds = [], corrections = [], site = [] }: Release): string {
  const parts = [
    addedBoardIds.length ? counted(addedBoardIds.length, "board added", "boards added") : "",
    corrections.length ? counted(corrections.length, "correction", "corrections") : "",
  ].filter(Boolean);
  if (parts.length) return parts.join(", ");
  return site.length === 1 ? site[0].title : counted(site.length, "site change", "site changes");
}
