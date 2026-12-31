import type { Pin, Pinout } from "@/lib/boards";

/**
 * The pins a pin index's keys name on a board. Keys are the drawing's
 * (`board-visual-geometry.ts`): a row and index for a header (`pL:3`), a
 * connector and index (`g2:5`), or an index through all the connectors (`e:7`).
 * A board with one connector down each side is drawn as a header's two rows.
 */
export function pinsForKeys(pinout: Pinout, keys: readonly string[]): ReadonlySet<Pin> {
  const groups = pinout.groups ?? [];
  const every = groups.flatMap((group) => group.pins);
  return new Set(keys.flatMap((key) => {
    const [row, at] = key.split(":");
    const pins = row === "pL" ? (pinout.pins?.left ?? groups[0]?.pins)
      : row === "pR" ? (pinout.pins?.right ?? groups[1]?.pins)
      : row === "e" ? every
      : groups[Number(row.slice(1))]?.pins;
    return pins?.[Number(at)] ?? [];
  }));
}
