"use client";

import { useId, useMemo, useState } from "react";
import Link from "next/link";
import type { BoardSearchEntry } from "@/lib/board-search";
import { isPinLikeQuery, pinBoardQuery, pinQueryTokens, type LookupPin } from "@/lib/pin-match";
import { lookupPins, maxLookupBoards, matchedPinSignals, pinMatchKind, type PinLookupResult } from "@/lib/pin-lookup";
import { pinLookupHref } from "@/lib/pinout-state";
import { roleChipStyle, roleLabels } from "@/components/board-visual/roles";
import { usePinIndex } from "@/components/catalog/usePinIndex";
import type { PinSearch } from "@/components/catalog/usePinSearch";

type PinLookupAnswerProps = { query: string; search: readonly BoardSearchEntry[] };

/** Compare's lookup: folded until asked for, beside a list of the boards the words match. */
export function PinLookupAnswer({ query, search }: PinLookupAnswerProps) {
  if (!isPinLikeQuery(query)) return null;
  return <CollapsedLookup key={query} query={query} search={search} />;
}

function CollapsedLookup({ query, search }: PinLookupAnswerProps) {
  const [open, setOpen] = useState(false);
  return <details onToggle={(event) => setOpen(event.currentTarget.open)} className="surface-panel mb-3 min-w-0 rounded-lg p-3.5">
    <summary className="min-h-11 cursor-pointer text-sm font-semibold text-white">Pin lookup for “{query}”</summary>
    {open ? <LookupContent query={query} search={search} /> : null}
  </details>;
}

function LookupContent({ query, search }: PinLookupAnswerProps) {
  const { index, failed, retry } = usePinIndex(true);
  const [boardLimit, setBoardLimit] = useState(maxLookupBoards);
  const answer = useMemo(() => index ? lookupPins(query, search, index, boardLimit) : null, [index, query, search, boardLimit]);
  const term = pinQueryTokens(query).at(-1) ?? "";
  return (
    <section aria-label="Pin lookup" className="min-w-0">
      <p role="status" className="mt-1 text-xs leading-5 text-zinc-400">
        {failed ? "Pin lookup could not load. Try again." : !answer ? "Loading pin records…" : !answer.boards.length ? "No recorded pins match this query. Try a board and signal, such as pico sda, or an exact label. Missing records do not prove a capability is absent." : "Recorded matches, including known alternate functions. Check mux settings, restrictions, and linked documentation before wiring."}
      </p>
      {failed ? <button type="button" className="min-h-11 text-sm text-cyan-200" onClick={retry}>Retry pin lookup</button> : null}
      {answer?.boards.length ? <>
        <p className="mt-2 text-xs text-zinc-400">{answer.totalBoards} matching {answer.totalBoards === 1 ? "board" : "boards"}. Defaults and labelled pins first; expand a board for alternate routes.</p>
        <div tabIndex={0} role="region" aria-label="Recorded pin matches" className="mt-2 max-h-[min(28rem,55svh)] overflow-y-auto overscroll-contain rounded-md focus-visible:outline-2 focus-visible:outline-[var(--focus)]">
          {answer.boards.map((board) => <BoardMatches key={board.id} board={board} term={term} />)}
          {answer.boards.length < answer.totalBoards ? <button type="button" className="min-h-11 w-full px-3 text-left text-sm text-cyan-200" onClick={() => setBoardLimit((value) => value + maxLookupBoards)}>Show {Math.min(maxLookupBoards, answer.totalBoards - answer.boards.length)} more boards ({answer.boards.length} of {answer.totalBoards} shown)</button> : null}
        </div>
      </> : null}
    </section>
  );
}

/** Pins of the selected board named in the answer; the map marks them all. */
const answerPins = 3;

type PinSearchAnswerProps = {
  query: string;
  search: PinSearch;
  /** The boards in the list right now, in its order, and how many more it has. */
  listed: readonly string[];
  total: number;
  selectedId: string;
  onShowMore: () => void;
};

/**
 * The homepage's answer to a pin search: how many boards have the pin, where it
 * is on the selected one, and the same boards as the list, folded. It stays
 * short, because the pin map under it is the full answer.
 */
export function PinSearchAnswer({ query, search, listed, total, selectedId, onShowMore }: PinSearchAnswerProps) {
  const [open, setOpen] = useState(false);
  const headingId = useId();
  const boardsId = useId();
  if (search.status === "off") return null;
  const term = pinQueryTokens(query).at(-1) ?? "";
  const boardWords = pinBoardQuery(query);
  const fallback = total
    ? `The list shows boards that match “${boardWords}”.`
    : `No board matches “${boardWords}” either.`;
  const status = {
    loading: "Loading pin records…",
    failed: `Pin records could not load. ${fallback}`,
    none: `No recorded pin matches “${query.trim()}”. ${fallback} A missing record does not prove a pin is absent.`,
    matched: null,
  }[search.status];
  if (status) {
    return (
      <section aria-label="Pin lookup" className="ph-answer">
        <p role="status">{status}</p>
        {search.status === "failed" ? <button type="button" className="ph-answer-more" onClick={search.retry}>Retry pin lookup</button> : null}
      </section>
    );
  }

  const found = search.boards!;
  const selected = total ? found.get(selectedId) : undefined;
  const boards = listed.flatMap((id) => found.get(id) ?? []);
  const shown = selected?.pins.slice(0, answerPins) ?? [];
  const more = (selected?.pinCount ?? 0) - shown.length;
  const hasMore = boards.length > 1 || more > 0;
  return (
    <section aria-label="Pin lookup" className="ph-answer">
      <div className="ph-answer-head">
        <p role="status">
          {total ? <>
            <strong>{total} {total === 1 ? "board" : "boards"}</strong> for “{query.trim()}”
            {total < found.size ? `, of ${found.size} before filters` : ""}.{" "}
            Check mux settings, restrictions, and linked documentation before wiring.
          </> : <>Your filters hide {found.size === 1 ? "the one board" : `all ${found.size} boards`} for “{query.trim()}”.</>}
        </p>
        {hasMore ? (
          <button type="button" className="ph-answer-more" aria-expanded={open} aria-controls={boardsId} onClick={() => setOpen(!open)}>
            {open ? "Hide" : "Show"}{" "}
            {total === 1 ? `all ${selected?.pinCount} pins` : `pins on ${total === boards.length ? `all ${total}` : `the first ${boards.length}`}`}
          </button>
        ) : null}
      </div>
      {open && hasMore ? (
        <div id={boardsId} tabIndex={0} role="region" aria-label="Recorded pin matches" className="ph-answer-boards">
          {boards.map((board) => <BoardMatches key={board.id} board={board} term={term} whole={total === 1} />)}
          {boards.length < total ? <button type="button" className="ph-answer-more" onClick={onShowMore}>Show more boards ({boards.length} of {total} shown)</button> : null}
        </div>
      ) : null}
      {selected ? (
        <div role="group" aria-labelledby={headingId}>
          <h2 id={headingId}>
            {selected.name}
            <span>
              {selected.pinCount
                ? `${selected.pinCount} matching ${selected.pinCount === 1 ? "pin" : "pins"}${more > 0 ? `, ${more} more on the map` : ""}`
                : "Matched by name; no such pin recorded"}
            </span>
          </h2>
          {shown.length ? (
            <div className="ph-answer-pins">
              {shown.map((pin) => <PinMatch key={pin.key} boardId={selected.id} pin={pin} term={term} />)}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

const flagLabels: Record<string, string> = {
  strapping: "Boot strap", boot: "Boot restriction", "onboard-led": "Onboard LED", usb: "USB shared",
  "input-only": "Input only", "adc-unavailable-with-wifi": "ADC unavailable with Wi-Fi", "module-memory": "Module memory", jtag: "JTAG shared",
};

function PinMatch({ boardId, pin, term }: { boardId: string; pin: LookupPin; term: string }) {
  const kind = pinMatchKind(pin, term);
  const signal = matchedPinSignals(pin, term);
  // A caution the note already states in full is not said again under it.
  const note = pin.note?.toLowerCase() ?? "";
  const cautions = (pin.flags ?? []).map((flag) => flagLabels[flag] ?? flag.replaceAll("-", " ")).filter((label) => !note.includes(label.toLowerCase()));
  return <Link href={pinLookupHref(boardId, pin.key)} className="block min-h-11 min-w-0 rounded-md px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-[var(--focus)] hover:bg-white/5">
    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <span className="font-mono text-zinc-400">Pin {pin.position}</span>
      <span className="font-mono font-semibold text-white">{pin.label}</span>
      <span className="text-xs text-cyan-200">{kind === "default" ? "Recorded default" : kind === "alternate" ? "Alternate function" : "Labelled signal"}</span>
      <span className="bv-role-chip rounded border px-1.5 text-xs" style={roleChipStyle(pin.role)}>{roleLabels[pin.role]}</span>
    </span>
    {signal ? <span className="mt-1 block break-words font-mono text-xs text-zinc-400">{signal}</span> : null}
    {pin.group ? <span className="mt-1 block break-words text-xs text-zinc-500">{pin.group}</span> : null}
    {pin.note ? <span className="mt-1 block break-words text-xs leading-5 text-orange-300">{pin.note}</span> : null}
    {cautions.length ? <span className="mt-1 block text-xs text-orange-300">Cautions: {cautions.join(", ")}</span> : null}
  </Link>;
}

function BoardMatches({ board, term, whole = false }: {
  board: PinLookupResult["boards"][number];
  term: string;
  /** Opens with every pin shown, for the only board there is. */
  whole?: boolean;
}) {
  const [expanded, setExpanded] = useState(whole);
  const pins = expanded ? board.pins : board.pins.slice(0, 2);
  return <div className="mb-3 min-w-0">
    <h3 className="mb-1 text-sm font-medium text-zinc-200">{board.name} <span className="font-normal text-zinc-500">({board.pinCount} {board.pinCount === 1 ? "pin" : "pins"})</span></h3>
    {board.secondary ? <p className="mb-1 text-xs text-zinc-500">Matched chip or family; board name differs.</p> : null}
    {board.pinCount ? null : <p className="mb-1 text-xs text-zinc-500">Matched by name; no such pin recorded.</p>}
    {board.pinCount ? <div className="surface-well divide-y divide-white/10 rounded-md">
      {pins.map((pin) => <PinMatch key={pin.key} boardId={board.id} pin={pin} term={term} />)}
      {board.pins.length > 2 ? <button type="button" aria-expanded={expanded} className="min-h-11 w-full px-3 text-left text-xs text-cyan-200" onClick={() => setExpanded((value) => !value)}>{expanded ? "Show fewer" : `Show ${board.pins.length - 2} more pins`}<span className="sr-only"> for {board.name}</span></button> : null}
      {board.pinCount > board.pins.length ? <Link href={`/boards/${board.id}#pins`} className="block min-h-11 px-3 py-2 text-xs text-cyan-200">Lookup contains the first {board.pins.length} of {board.pinCount} matches. Open full pinout.</Link> : null}
    </div> : null}
  </div>;
}
