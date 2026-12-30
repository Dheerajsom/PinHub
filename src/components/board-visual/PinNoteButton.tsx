"use client";

import { useId, useState } from "react";
import type { PinCautionLine } from "@/lib/pin-reference";

/**
 * The cautions of one pin that point to the map's key. Pressing them writes the
 * notes out under the pin, so nobody has to go and find a letter. One button for
 * all of a pin's letters: two or three lines apart would be too close to tap.
 */
export function PinNoteButton({ lines }: { lines: Required<PinCautionLine>[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li>
      <button type="button" className="ph-pin-notes" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
        {lines.map(({ text, note }) => (
          <span key={note.letter}>{text}{text === "See" ? " " : ", "}<u>note {note.letter}</u> </span>
        ))}
      </button>
      {open ? (
        <div id={id} className="ph-pin-notes-text">
          {lines.map(({ note }) => <p key={note.letter}><b>{note.letter}</b> {note.text}</p>)}
        </div>
      ) : null}
    </li>
  );
}
