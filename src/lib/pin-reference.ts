import { isRecordedGpioName } from "@/lib/pin-match";
import type { Pin, PinFlag, PinFunction, PinFunctionData, Pinout } from "@/lib/boards";

export type PinFlagNotes = PinFunctionData["flagNotes"];

/** Preserve recorded restrictions without inventing electrical limits. */
export function pinCautionTexts(pin: Pin, notes: PinFlagNotes = {}): string[] {
  return [...new Set([
    ...(pin.note ? [pin.note] : []),
    ...(pin.flags ?? []).map((flag) => notes[flag] ?? `Recorded flag: ${flag.replaceAll("-", " ")}. Verify the linked documentation.`),
  ])];
}

/** What a flag means in a few words, for a pin whose full note is in the map's key. */
const flagNames: Record<PinFlag, string> = {
  strapping: "Strapping pin",
  boot: "Boot pin",
  "onboard-led": "Onboard LED",
  usb: "USB",
  "input-only": "Input only",
  "adc-unavailable-with-wifi": "ADC conflicts with Wi-Fi",
  "module-memory": "Flash or PSRAM",
  jtag: "JTAG",
};

/**
 * How a pin's own note names the same caution. Such a note carries the letter
 * itself, so a pin does not say "Boot strap" and then "Strapping pin".
 */
const flagWords: Partial<Record<PinFlag, RegExp>> = {
  strapping: /\bstrap/i,
  boot: /\bboot\b/i,
  "onboard-led": /\bLED\b/,
  usb: /\bUSB\b/,
  "input-only": /\binput[- ]only\b/i,
  jtag: /\bJTAG\b/,
};

/** Shorter notes take no more room than a pointer to them would. */
const longNote = 40;

/**
 * Long notes that two or more of a map's pins share, word for word, each with
 * the letter its pins point to. In the order the pins are listed.
 */
export function sharedPinNotes(pinout: Pinout, notes?: PinFlagNotes): Map<string, string> {
  const pins = [
    ...(pinout.pins ? [...pinout.pins.left, ...pinout.pins.right] : []),
    ...(pinout.groups ?? []).flatMap((group) => group.pins),
  ];
  const uses = new Map<string, number>();
  for (const text of pins.flatMap((pin) => pinCautionTexts(pin, notes))) uses.set(text, (uses.get(text) ?? 0) + 1);
  const shared = [...uses].filter(([text, count]) => count > 1 && text.length > longNote).map(([text]) => text);
  // Past Z a letter would no longer be one, and no map comes near it.
  return new Map(shared.slice(0, 26).map((text, index) => [text, String.fromCharCode(65 + index)]));
}

/** One caution as a map prints it. A letter stands for a note in the map's key. */
export type PinCautionLine = { text: string; note?: { letter: string; text: string } };

/**
 * A pin's cautions where the map's key holds the shared ones. A line with a
 * letter still names what the pin is flagged for: in the words of the pin's own
 * note when that says it, which is always kept whole, or by the flag's name.
 */
export function pinCautionLines(pin: Pin, notes: PinFlagNotes = {}, shared: ReadonlyMap<string, string> = new Map()): PinCautionLine[] {
  const lines: PinCautionLine[] = [];
  for (const text of pinCautionTexts(pin, notes)) {
    const letter = shared.get(text);
    if (!letter) {
      lines.push({ text });
      continue;
    }
    const note = { letter, text };
    const flag = pin.flags?.find((name) => notes[name] === text);
    const own = flag && lines.find((line) => line.text === pin.note && !line.note && flagWords[flag]?.test(line.text));
    if (own) {
      own.text = own.text.replace(/[.\s]+$/, "");
      own.note = note;
    } else lines.push({ text: flag ? flagNames[flag] : "See", note });
  }
  return lines;
}

/** Digital GPIO identity, with explicit analog-only restrictions taking precedence. */
export function isReferenceGpio(pin: Pin): boolean {
  if (["power", "ground", "reserved"].includes(pin.role)) return false;
  if (/\banalog(?:ue)?(?:[- ]input)?[- ]only\b|\bnot (?:a )?(?:general[- ]purpose )?(?:digital )?(?:gpio|i\/?o)\b/i.test(pin.note ?? "")) return false;
  if (pin.role === "gpio" || typeof pin.mcu?.gpio === "number") return true;
  // An MCU name such as ADC6 or A0 alone is not evidence of digital I/O.
  if (pin.mcu && isRecordedGpioName(pin.mcu.name)) return true;
  if (pin.mcu && /^(?:PIN\d+|GPIO(?:\d+|_[A-Z0-9_]+)|GP\d+|P[A-Z]\d+|P\d+[._]\d+|P\d{2,3})\b/i.test(pin.mcu.name)) return true;
  return [pin.label, ...(pin.aliases ?? [])].some((name) =>
    isRecordedGpioName(name) || /^(?:GP|P[A-Z])\d+\b/i.test(name) || (pin.role !== "adc" && /^IO\d+\b/i.test(name)));
}

/** Same recorded matrix eligibility as the planner, including input-only limits. */
export function referenceFunctions(pin: Pin, data?: PinFunctionData): PinFunction[] {
  const functions = [...(pin.functions ?? [])];
  if (!pin.mcu || ["power", "ground", "reserved"].includes(pin.role) ||
      (pin.role === "system" && !pin.flags?.length) || data?.mux.model !== "matrix") return functions;
  for (const route of data.mux.routable ?? []) {
    for (const signal of route.signals) {
      if (pin.flags?.includes("input-only") && route.peripheral !== "ADC" && !["RX", "MISO"].includes(signal)) continue;
      // One instance is enough to describe discoverability; the planner owns
      // instance allocation and conflict-free routing.
      if (!functions.some((item) => item.peripheral === route.peripheral && item.signal === signal)) {
        functions.push({ peripheral: route.peripheral, instance: route.instances[0], signal });
      }
    }
  }
  return functions;
}
