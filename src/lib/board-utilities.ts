import type { Board, Pin, PinRole } from "@/lib/boards";

function allPins(board: Board): Pin[] {
  if (!board.pinout) return [];
  if (board.pinout.pins) {
    return [...board.pinout.pins.left, ...board.pinout.pins.right].sort(
      (a, b) => a.position - b.position,
    );
  }
  return (board.pinout.groups ?? []).flatMap((group) => group.pins);
}

const starterRoles: PinRole[] = ["i2c", "spi", "uart", "pwm", "adc", "gpio"];

export function boardPinSnippet(board: Board): string | null {
  const pins = allPins(board);
  if (!pins.length) return null;
  const selected = starterRoles.flatMap((role) => {
    const pin = pins.find((candidate) => candidate.role === role);
    return pin ? [{ role, pin }] : [];
  });
  if (!selected.length) return null;
  const lines = selected.map(
    ({ role, pin }) =>
      `  ${role}: { physical: ${pin.position}, signal: ${JSON.stringify(pin.label)}, aliases: ${JSON.stringify(pin.aliases ?? [])} },`,
  );
  return [
    `// ${board.name} — source-backed PinHub lookup; verify warnings before wiring.`,
    "export const pinLookup = {",
    ...lines,
    "} as const;",
  ].join("\n");
}

type ToleranceRecord = Pick<Board, "logicLevel" | "warnings"> & Partial<Pick<Board, "pinout">>;

const statedNotTolerant = /\b(?:not\s+5\s?V[-\s]+tolerant|never\s+apply\s+5\s?V\s+to\s+(?:an?\s+)?(?:IO|I\/O|GPIO)(?:\s+pin)?)\b/i;
const mentionsTolerance = /\b5\s?V(?:\s+I\/?O)?[-\s]+toleran(?:t|ce)\b/i;
// "Not stated as", "does not document", "publishes no … figure", "does not imply".
const negated = /\b(?:not|no|never|nor|neither|without|cannot)\b|n[’']t\b/i;
// A part the reader would add, not one of the board's own pins.
const externalPart = /\b(?:external|buffer|shifter|translator|transceiver)s?\b/i;
// One limit on every pin. A list of pins that are not tolerant is a partial
// record; this beside a tolerant statement is a record that contradicts itself.
const limitsEveryPin = /\b(?:GPIO|I\/?Os?)\b.*(?:3\.3\s?V only|not\s+5\s?V[-\s]+tolerant)/i;

/** Sentences end at a stop or semicolon before a space, so "3.3 V" stays whole. */
function sentences(text: string): string[] {
  return text.split(/(?<=[.;])\s+/);
}

/**
 * What a record says about 5 V on its 3.3 V pins, in its own words:
 * - "some": it states that at least some pins tolerate 5 V.
 * - "not": it states that they do not.
 * - null: it states neither, or only says that nobody documents it.
 * A record that says both about every pin is never "some": the limit wins.
 */
export function statedFiveVoltTolerance(board: ToleranceRecord): "some" | "not" | null {
  // Connector notes count too: many records state tolerance only there.
  const text = [board.logicLevel, ...board.warnings, ...(board.pinout?.notes ?? [])].flatMap(sentences);
  const positive = text
    .flatMap((sentence) => sentence.split(/,?\s+but\s+/i))
    .some((clause) => mentionsTolerance.test(clause) && !negated.test(clause) && !externalPart.test(clause));
  if (positive && !text.some((sentence) => limitsEveryPin.test(sentence))) return "some";
  return text.some((sentence) => statedNotTolerant.test(sentence)) ? "not" : null;
}

/**
 * The record's own words on which pins tolerate 5 V and which do not, for a board
 * that has some. A connector note that gives both sides is quoted alone.
 */
export function fiveVoltLimits(board: ToleranceRecord): string | null {
  if (statedFiveVoltTolerance(board) !== "some") return null;
  const mentions = (text: string) => mentionsTolerance.test(text);
  const note = board.pinout?.notes.find((text) => mentions(text) && statedNotTolerant.test(text));
  return note ?? (board.warnings.filter(mentions).join(" ") || board.logicLevel);
}

/**
 * The short caution shown under a board's logic level. It repeats what the
 * record states and never infers tolerance. A 3.3 V board gets no caption only
 * when its record states that some pins tolerate 5 V (FT pins, digital inputs),
 * because only its own wording says which. Otherwise the caption quotes an
 * explicit "not 5 V tolerant" (from the logic level, warnings, or connector
 * notes) or gives the conservative default. That default covers a record that
 * says nothing, one that says tolerance is "not stated" or "not documented",
 * and one whose sources disagree.
 */
export function fiveVoltCaution(board: ToleranceRecord): string | null {
  if (!/\b3\.3\s?V\b/i.test(board.logicLevel)) return null;
  const stated = statedFiveVoltTolerance(board);
  if (stated === "some") return null;
  return stated === "not" ? "Not 5 V tolerant" : "Treat as not 5 V tolerant";
}

export function revisionNotesFor(board: Board): string[] {
  const pattern = /\b(rev(?:ision)?|variant|version|silkscreen|batch|module|unverified)\b/i;
  return [...new Set([...board.warnings, ...(board.pinout?.notes ?? [])])].filter((note) =>
    pattern.test(note),
  );
}

