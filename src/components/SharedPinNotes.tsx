import type { Pinout } from "@/lib/boards";
import { sharedPinNotes, type PinFlagNotes } from "@/lib/pin-reference";

type SharedPinNotesProps = {
  pinout: Pinout;
  flagNotes?: PinFlagNotes;
  /** A panel of its own beside the map, or a part of the map. */
  panel?: boolean;
};

/**
 * Long notes that several of a map's pins share, written out once with the
 * letter those pins point to. It always comes before the pins, so it is read first.
 */
export function SharedPinNotes({ pinout, flagNotes, panel = false }: SharedPinNotesProps) {
  const shared = sharedPinNotes(pinout, flagNotes);
  if (!shared.size) return null;
  const Heading = panel ? "h2" : "h4";
  return (
    <section className={panel ? "ph-shared-notes surface-panel rounded-xl p-4" : "ph-shared-notes"} aria-label="Notes on several pins">
      <Heading>Notes on several pins</Heading>
      <ul>
        {[...shared].map(([text, letter]) => (
          <li key={letter}><b>{letter}</b><span>{text}</span></li>
        ))}
      </ul>
    </section>
  );
}
