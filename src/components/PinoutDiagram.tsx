import { ProductPortrait } from "@/components/board-visual/ProductPortrait";
import { Fragment, type CSSProperties } from "react";
import { clsx } from "clsx";
import type { Pin, PinRole, Pinout, PinoutGroup } from "@/lib/boards";
import {
  roleChipStyle,
  roleColors,
  roleLabels,
  roleOrder,
} from "@/components/board-visual/roles";
import { ConnectorPicker } from "@/components/ConnectorPicker";
import { CopyPinTable, type PinExportBoard } from "@/components/CopyPinTable";
import { CopyPinButton } from "@/components/CopyPinButton";
import { SharedPinNotes } from "@/components/SharedPinNotes";
import { PinCautions } from "@/components/board-visual/PinCautions";
import { pinsForKeys } from "@/lib/pin-keys";
import { sharedPinNotes, type PinFlagNotes } from "@/lib/pin-reference";
import type { Board } from "@/lib/boards";

type PinoutDiagramProps = {
  pinout?: Pinout;
  /** Board the map belongs to, so exports name their board and source. */
  board?: PinExportBoard & Partial<Pick<Board, "pinFunctions">>;
  /** The caller shows this map's title row and its `SharedPinNotes`, before the map. */
  embedded?: boolean;
  /** Keys of the pins that answer a search. Their names are filled in. */
  matchedPins?: readonly string[];
};

export function PinoutDiagram({ pinout, board, embedded = false, matchedPins }: PinoutDiagramProps) {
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

  // One panel per connector, laid out around the facts beside them (`.ph-map-flow`).
  const flows = (pinout.groups?.length ?? 0) > 1;
  const flagNotes = board?.pinFunctions?.flagNotes;
  const shared = sharedPinNotes(pinout, flagNotes);
  const matched = matchedPins?.length ? pinsForKeys(pinout, matchedPins) : undefined;
  const presentRoles = new Set<PinRole>(
    [
      ...(pinout.pins ? [...pinout.pins.left, ...pinout.pins.right] : []),
      ...(pinout.groups ?? []).flatMap((group) => group.pins),
    ].map((pin) => pin.role),
  );

  return (
    // Laid out by the panel's real width, not the viewport (`.ph-pin-row`).
    <section className={clsx("ph-map", flows && "ph-map-flow")}>
      {embedded ? null : (
        <div className="ph-map-head">
          <h3>{pinout.connector}</h3>
          <CopyPinTable pinout={pinout} board={board} />
        </div>
      )}
      <ul className="ph-map-legend" aria-label="Pin role legend">
        {roleOrder.filter((role) => presentRoles.has(role)).map((role) => (
          <li key={role}>
            <span style={{ background: roleColors[role].edge }} aria-hidden="true" />
            {roleLabels[role]}
          </li>
        ))}
      </ul>

      {embedded ? null : <SharedPinNotes pinout={pinout} flagNotes={flagNotes} />}

      {pinout.pins ? <DualRowPins pins={pinout.pins} flagNotes={flagNotes} shared={shared} matched={matched} /> : null}
      {pinout.groups ? (
        <ConnectorPicker
          key={board?.id}
          connectors={pinout.groups.map((group) => ({ label: group.label, pins: group.pins.length }))}
        >
          {pinout.groups.map((group) => (
            <PinGroup key={group.label} group={group} titled={flows} flagNotes={flagNotes} shared={shared} matched={matched} />
          ))}
        </ConnectorPicker>
      ) : null}

      {pinout.notes.length ? (
        <div className="ph-map-notes">
          <h4>About this map</h4>
          <ul className="space-y-1.5 text-sm leading-6 text-zinc-400">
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
        </div>
      ) : null}
    </section>
  );
}

const roleEdge = (pin: Pin) => ({ "--role": roleColors[pin.role].edge }) as CSSProperties;

type DualRowPinsProps = {
  pins: NonNullable<Pinout["pins"]>;
  flagNotes?: PinFlagNotes;
  shared: ReadonlyMap<string, string>;
  matched?: ReadonlySet<Pin>;
};

// Two columns of pads on a connector body, each joined to its signal by a line
// in its role's colour, so the layout reads like a real dual-row header.
function DualRowPins({ pins, flagNotes, shared, matched }: DualRowPinsProps) {
  return (
    <div className="ph-map-field ph-map-header">
      {pins.left.map((leftPin, index) => {
        const rightPin = pins.right[index];
        return (
          <div key={`${leftPin.position}-${rightPin?.position ?? "empty"}`} className="ph-pin-row">
            <PinSignal pin={leftPin} side="left" flagNotes={flagNotes} shared={shared} matched={matched} />
            <PinPad pin={leftPin} />
            {rightPin ? (
              <>
                <PinPad pin={rightPin} />
                <PinSignal pin={rightPin} side="right" flagNotes={flagNotes} shared={shared} matched={matched} />
              </>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

// As many characters as a name can have and still fit a line on a phone.
const longestWholeName = 9;

/**
 * Text that wraps between pin names and never inside one: half of GPIO11 reads as
 * GPIO1, which is another pin. A line may end after a space, a comma, or a slash.
 * Browsers would also end one after a hyphen, as in SPI1-MOSI. A name too long for
 * a phone's line may end one after a hyphen or an underscore, which shows that it
 * goes on.
 */
function wholeNames(text: string) {
  const names = text.replaceAll(" / ", "\u00a0/ ").split(/(?<=[\s,/])(?!\s)/);
  return names.map((name, index) => {
    const word = name.trimEnd();
    const long = word.length > longestWholeName;
    return (
      <Fragment key={index}>
        {long
          ? word.split(/(?<=_)(?!_)/).map((part, at) => <Fragment key={at}>{at ? <wbr /> : null}{part}</Fragment>)
          : word.includes("-") ? <span className="whitespace-nowrap">{word}</span> : word}
        {name.length > word.length ? " " : <wbr />}
      </Fragment>
    );
  });
}

type PinSignalProps = {
  pin: Pin;
  side?: "left" | "right";
  flagNotes?: PinFlagNotes;
  shared: ReadonlyMap<string, string>;
  matched?: ReadonlySet<Pin>;
};

// The signal's name sits next to its line; other functions follow it outward.
function PinSignal({ pin, side, flagNotes, shared, matched }: PinSignalProps) {
  const match = matched?.has(pin);
  return (
    <div className="ph-pin-signal" data-side={side} data-match={match || undefined} style={roleEdge(pin)}>
      <span className="ph-pin-label">{match ? <mark>{wholeNames(pin.label)}</mark> : wholeNames(pin.label)}</span>
      {pin.aliases?.length ? <span className="ph-pin-aliases">{wholeNames(pin.aliases.join(" / "))}</span> : null}
      <CopyPinButton pin={pin} flagNotes={flagNotes} />
      <PinCautions pin={pin} flagNotes={flagNotes} shared={shared} />
    </div>
  );
}

// A connector without a clean two-column geometry, in as many columns as its
// panel has room for. Positions read down each column.
type PinGroupProps = Pick<PinSignalProps, "flagNotes" | "shared" | "matched"> & { group: PinoutGroup; titled: boolean };

function PinGroup({ group, titled, flagNotes, shared, matched }: PinGroupProps) {
  return (
    <div className="ph-map-field ph-pin-group">
      <h4>
        {group.label}
        {titled ? <span>{group.pins.length} {group.pins.length === 1 ? "pin" : "pins"}</span> : null}
      </h4>
      <div className="ph-pin-grid">
        {group.pins.map((pin) => (
          <div key={`${group.label}-${pin.position}-${pin.label}`} className="ph-pin-cell">
            <PinPad pin={pin} />
            <PinSignal pin={pin} flagNotes={flagNotes} shared={shared} matched={matched} />
          </div>
        ))}
      </div>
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
