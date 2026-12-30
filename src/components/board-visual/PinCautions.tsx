import type { Pin } from "@/lib/boards";
import { PinNoteButton } from "@/components/board-visual/PinNoteButton";
import { pinCautionLines, type PinCautionLine, type PinFlagNotes } from "@/lib/pin-reference";

type PinCautionsProps = {
  pin: Pin;
  flagNotes?: PinFlagNotes;
  /** Notes written out once in the map's key, with their letters. */
  shared?: ReadonlyMap<string, string>;
};

const lettered = (line: PinCautionLine): line is Required<PinCautionLine> => Boolean(line.note);

export function PinCautions({ pin, flagNotes, shared }: PinCautionsProps) {
  const lines = pinCautionLines(pin, flagNotes, shared);
  if (!lines.length) return null;
  const keyed = lines.filter(lettered);
  return (
    <ul aria-label={`Cautions for ${pin.label}`} className="mt-2 space-y-1 break-words text-xs leading-5 text-orange-200">
      {lines.filter((line) => !line.note).map(({ text }) => <li key={text}>{text}</li>)}
      {keyed.length ? <PinNoteButton lines={keyed} /> : null}
    </ul>
  );
}
