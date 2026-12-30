"use client";

import { Children, useState, type ReactNode } from "react";

type ConnectorPickerProps = {
  connectors: readonly { label: string; pins: number }[];
  /** One panel per connector, in the same order. */
  children: ReactNode;
};

/** Pins in a map worth narrowing. A shorter one is quicker to look over. */
const longMap = 40;

/**
 * Buttons that show one connector's pins at a time, for long maps with more than
 * two. Every connector is shown until one is chosen, so nothing is hidden from a
 * reader who has not asked. Mount it with the board's id as its key.
 */
export function ConnectorPicker({ connectors, children }: ConnectorPickerProps) {
  const [chosen, setChosen] = useState<number | null>(null);
  const panels = Children.toArray(children);
  const total = connectors.reduce((sum, connector) => sum + connector.pins, 0);
  if (connectors.length < 3 || total < longMap) return panels;

  // "CN7 Zio (upper right)" is "CN7 Zio" on its button, unless that would name
  // two of them. The panel and the accessible name keep the whole label.
  const short = connectors.map(({ label }) => label.split(" (")[0]);
  const names = new Set(short).size === short.length ? short : connectors.map(({ label }) => label);
  const option = (index: number | null, label: string, pins: number) => (
    <button
      key={index ?? "all"}
      type="button"
      aria-pressed={chosen === index}
      aria-label={`${label}, ${pins} ${pins === 1 ? "pin" : "pins"}`}
      onClick={() => setChosen(index)}
    >
      {index === null ? label : names[index]} <span>{pins}</span>
    </button>
  );
  return (
    <>
      <div role="group" aria-label="Connector" className="ph-connectors">
        {option(null, "All", total)}
        {connectors.map((connector, index) => option(index, connector.label, connector.pins))}
      </div>
      {chosen === null ? panels : panels[chosen]}
    </>
  );
}
