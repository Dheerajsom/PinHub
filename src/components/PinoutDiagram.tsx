import { ProductPortrait } from "@/components/board-visual/ProductPortrait";
import type { CSSProperties } from "react";
import { clsx } from "clsx";
import type { Pin, PinRole, Pinout, PinoutGroup } from "@/lib/boards";
import {
  roleChipStyle,
  roleColors,
  roleLabels,
  roleOrder,
} from "@/components/board-visual/roles";
import { CopyPinTable, type PinExportBoard } from "@/components/CopyPinTable";
import { CopyPinButton } from "@/components/CopyPinButton";
import { PinCautions } from "@/components/board-visual/PinCautions";
import type { PinFlagNotes } from "@/lib/pin-reference";
import type { Board } from "@/lib/boards";

type PinoutDiagramProps = {
  pinout?: Pinout;
  /** Board the map belongs to, so exports name their board and source. */
  board?: PinExportBoard & Partial<Pick<Board, "pinFunctions">>;
};

export function PinoutDiagram({ pinout, board }: PinoutDiagramProps) {
  if (!pinout) {
    return (
      <section className="rounded-lg border border-dashed border-white/15 bg-[#101319] p-4">
        {board && <div className="mb-3"><ProductPortrait id={board.id} name={board.name} /></div>}
        <div className="text-sm font-medium text-white">Pin map queued</div>
        <p className="mt-2 text-sm leading-6 text-zinc-400">
          This board has official references linked, but its in-app connector map
          still needs a source-backed import.
        </p>
      </section>
    );
  }

  const presentRoles = new Set<PinRole>(
    [
      ...(pinout.pins ? [...pinout.pins.left, ...pinout.pins.right] : []),
      ...(pinout.groups ?? []).flatMap((group) => group.pins),
    ].map((pin) => pin.role),
  );

  return (
    // Laid out by the panel's real width, not the viewport (`.ph-pin-row`).
    <section className="ph-map">
      <div className="ph-map-head">
        <h3>{pinout.connector}</h3>
        <CopyPinTable pinout={pinout} board={board} />
      </div>
      <ul className="ph-map-legend" aria-label="Pin role legend">
        {roleOrder.filter((role) => presentRoles.has(role)).map((role) => (
          <li key={role}>
            <span style={{ background: roleColors[role].edge }} aria-hidden="true" />
            {roleLabels[role]}
          </li>
        ))}
      </ul>

      {pinout.pins ? <DualRowPins pins={pinout.pins} flagNotes={board?.pinFunctions?.flagNotes} /> : null}
      {pinout.groups ? <GroupedPins groups={pinout.groups} flagNotes={board?.pinFunctions?.flagNotes} /> : null}

      <ul className="mt-5 space-y-1.5 text-sm leading-6 text-zinc-400">
        {pinout.notes.map((note) => (
          <li key={note} className="flex gap-2">
            <span
              className="mt-2.5 size-1 shrink-0 rounded-full bg-zinc-600"
              aria-hidden="true"
            />
            <span className="min-w-0">{note}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const roleEdge = (pin: Pin) => ({ "--role": roleColors[pin.role].edge }) as CSSProperties;

type DualRowPinsProps = {
  pins: NonNullable<Pinout["pins"]>;
  flagNotes?: PinFlagNotes;
};

// Two columns of pads on a connector body, each joined to its signal by a line
// in its role's colour, so the layout reads like a real dual-row header.
function DualRowPins({ pins, flagNotes }: DualRowPinsProps) {
  return (
    <div className="ph-map-field ph-map-header">
      {pins.left.map((leftPin, index) => {
        const rightPin = pins.right[index];
        return (
          <div key={`${leftPin.position}-${rightPin?.position ?? "empty"}`} className="ph-pin-row">
            <PinSignal pin={leftPin} side="left" flagNotes={flagNotes} />
            <PinPad pin={leftPin} />
            {rightPin ? (
              <>
                <PinPad pin={rightPin} />
                <PinSignal pin={rightPin} side="right" flagNotes={flagNotes} />
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

type PinSignalProps = {
  pin: Pin;
  side?: "left" | "right";
  flagNotes?: PinFlagNotes;
};

// The signal's name sits next to its line; other functions follow it outward.
function PinSignal({ pin, side, flagNotes }: PinSignalProps) {
  return (
    <div className="ph-pin-signal" data-side={side} style={roleEdge(pin)}>
      <span className="ph-pin-label">{pin.label}</span>
      {pin.aliases?.length ? <span className="ph-pin-aliases">{pin.aliases.join(" / ")}</span> : null}
      <CopyPinButton pin={pin} flagNotes={flagNotes} />
      <PinCautions pin={pin} flagNotes={flagNotes} />
    </div>
  );
}

type GroupedPinsProps = {
  groups: PinoutGroup[];
  flagNotes?: PinFlagNotes;
};

// Connectors without a clean two-column geometry are shown as labelled groups,
// in as many columns as the panel has room for.
function GroupedPins({ groups, flagNotes }: GroupedPinsProps) {
  return (
    <div className="ph-map-field space-y-5">
      {groups.map((group) => (
        <div key={group.label}>
          <h4 className="mb-1 text-sm font-semibold text-zinc-200">
            {group.label}
          </h4>
          <div className="ph-pin-grid">
            {group.pins.map((pin) => (
              <div key={`${group.label}-${pin.position}-${pin.label}`} className="ph-pin-cell">
                <PinPad pin={pin} />
                <PinSignal pin={pin} flagNotes={flagNotes} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Position 1 is square, the mark for pin 1 on a schematic, not a pad's shape. */
function PinPad({ pin }: { pin: Pin }) {
  return (
    <span
      style={roleChipStyle(pin.role)}
      className={clsx("ph-pin-pad pin-tech", pin.position === 1 && "ph-pin-one")}
      title={`${pin.position}: ${pin.label}, ${roleLabels[pin.role]}`}
      role="img"
      aria-label={`Pin ${pin.position}, ${pin.label}, ${roleLabels[pin.role]}`}
    >
      {pin.position}
    </span>
  );
}
