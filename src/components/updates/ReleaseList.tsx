import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { VendorLogo } from "@/components/VendorLogo";
import { BoardPortrait } from "@/components/board-visual/BoardPortrait";
import { CarrierTape } from "@/components/updates/CarrierTape";
import { roleChipStyle, roleColors } from "@/components/board-visual/roles";
import type { Board, Pin, PinRole } from "@/lib/boards";
import { formatReleaseDate, type Correction, type Release, type SiteChange } from "@/lib/updates";

type BoardsById = ReadonlyMap<string, Board>;

/** "Waveshare RP2350-One" under a Waveshare heading only needs "RP2350-One". */
function shortName(board: Board): string {
  const prefix = `${board.vendor} `;
  return board.name.startsWith(prefix) ? board.name.slice(prefix.length) : board.name;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

function pinAt(board: Board | undefined, position: number): Pin | undefined {
  const pinout = board?.pinout;
  return [
    ...(pinout?.pins?.left ?? []),
    ...(pinout?.pins?.right ?? []),
    ...(pinout?.groups ?? []).flatMap((group) => group.pins),
  ].find((pin) => pin.position === position);
}

/** A plain text link to a board, for the corrections. */
function BoardLinks({ ids, boards }: { ids: readonly string[]; boards: BoardsById }) {
  return (
    <ul className="ph-update-links" aria-label="Boards corrected">
      {ids.map((id) => {
        const board = boards.get(id);
        return board ? (
          <li key={id}>
            <Link href={`/boards/${id}#pins`} prefetch={false} className="ph-update-link">{board.name}</Link>
          </li>
        ) : null;
      })}
    </ul>
  );
}

/**
 * A correction drawn the way an engineer redlines
 * a schematic, with the old name struck through beside the one that replaced it.
 * The pad and the new name take the pin's own role colour from the pin map.
 */
function Redline({ correction, boards }: { correction: Correction; boards: BoardsById }) {
  const board = boards.get(correction.boardIds[0]);
  const names = correction.boardIds.map((id) => boards.get(id)?.name ?? id).join(", ");
  return (
    <table className="ph-redline">
      <caption className="sr-only">Pins corrected on {names}</caption>
      <thead>
        <tr>
          <th scope="col">Pin</th>
          <th scope="col">Was</th>
          <th scope="col">Now</th>
        </tr>
      </thead>
      <tbody>
        {correction.pins?.map((pin) => {
          const role: PinRole = pinAt(board, pin.position)?.role ?? "gpio";
          return (
            <tr key={pin.position}>
              <th scope="row">
                <span className="ph-redline-pad" style={{ borderColor: roleColors[role].edge }}>
                  {pin.position}
                </span>
              </th>
              <td><del>{pin.was}</del></td>
              <td>
                <ins style={roleChipStyle(role)}>{pin.now}</ins>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Wrong pin data comes first and is marked in the caution colour; notes and warnings follow. */
function Corrections({ items, boards }: { items: readonly Correction[]; boards: BoardsById }) {
  const ordered = [...items].sort((a, b) => Number(Boolean(b.recheck)) - Number(Boolean(a.recheck)));
  return (
    <ul className="ph-holes">
      {ordered.map((item) => (
        <li key={item.title} data-caution={item.recheck ? "" : undefined}>
          {item.recheck ? <p className="text-[13px] font-semibold text-orange-200">Check your wiring</p> : null}
          <h4>{item.title}</h4>
          <p>{item.detail}</p>
          {item.pins ? <Redline correction={item} boards={boards} /> : null}
          <BoardLinks ids={item.boardIds} boards={boards} />
        </li>
      ))}
    </ul>
  );
}

function byVendor(ids: readonly string[], boards: BoardsById): Array<[string, Board[]]> {
  const groups = new Map<string, Board[]>();
  for (const id of ids) {
    const board = boards.get(id);
    if (board) groups.set(board.vendor, [...(groups.get(board.vendor) ?? []), board]);
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b, "en"));
}

/** The new boards: a row per brand, with the names of its boards. The board pages hold the rest. */
function BoardTable({ vendors, date }: { vendors: ReadonlyArray<[string, Board[]]>; date: string }) {
  return (
    <div className="ph-board-table surface-panel">
      <table>
        <caption className="sr-only">New boards by brand, {date}</caption>
        <thead>
          <tr>
            <th scope="col">Brand</th>
            <th scope="col">Boards</th>
          </tr>
        </thead>
        <tbody>
          {vendors.map(([vendor, added]) => (
            <tr key={vendor}>
              <th scope="row">
                <span><VendorLogo vendor={vendor} size={22} />{vendor}</span>
              </th>
              <td>
                <ul>
                  {added.map((board) => (
                    <li key={board.id}>
                      <Link href={`/boards/${board.id}`} aria-label={board.name} prefetch={false}>
                        <span className="ph-board-name">{shortName(board)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One board from each maker, so the tape shows the range without picking favourites. */
function NewBoardTape({ vendors }: { vendors: ReadonlyArray<[string, Board[]]> }) {
  return (
    <CarrierTape label="One new board from each maker">
      {vendors.map(([vendor, [board]]) => (
        <li key={vendor}>
          <Link href={`/boards/${board.id}`} aria-label={board.name} prefetch={false}>
            <BoardPortrait id={board.id} />
            <span className="ph-tape-name">{shortName(board)}</span>
            <span className="ph-tape-maker">{vendor}</span>
          </Link>
        </li>
      ))}
    </CarrierTape>
  );
}

function SiteItem({ change }: { change: SiteChange }) {
  const external = change.href?.startsWith("https://");
  return (
    <li>
      <h4>{change.title}</h4>
      <p>{change.detail}</p>
      {change.href && external ? (
        <a href={change.href} target="_blank" rel="noopener noreferrer" className="ph-update-link">
          {change.linkLabel}
          <ArrowUpRight className="size-4" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : change.href ? (
        <Link href={change.href} className="ph-update-link">{change.linkLabel}</Link>
      ) : null}
    </li>
  );
}

/** A section heading, fed by a branch off the release's trace. */
function Branch({ children }: { children: ReactNode }) {
  return (
    <h3 className="ph-branch">
      <svg width="40" height="32" viewBox="0 0 40 32" aria-hidden="true" focusable="false">
        <path d="M11.5 0V4L23.5 16H27" pathLength={1} />
        <circle cx="31" cy="16" r="4" />
      </svg>
      {children}
    </h3>
  );
}

function ReleaseItem({ release, boards, tape }: { release: Release; boards: BoardsById; tape: boolean }) {
  const date = formatReleaseDate(release.date);
  const vendors = byVendor(release.addedBoardIds ?? [], boards);
  return (
    <li className="ph-release">
      <h2 id={release.date}><time dateTime={release.date}>{date}</time></h2>
      {release.addedBoardIds ? (
        <section aria-label={`New boards, ${date}`}>
          <Branch>{plural(release.addedBoardIds.length, "new board", "new boards")}</Branch>
          {tape ? <NewBoardTape vendors={vendors} /> : null}
          <BoardTable vendors={vendors} date={date} />
        </section>
      ) : null}
      {release.corrections ? (
        <section aria-label={`Corrections, ${date}`}>
          <Branch>{plural(release.corrections.length, "correction", "corrections")}</Branch>
          <Corrections items={release.corrections} boards={boards} />
        </section>
      ) : null}
      {release.site ? (
        <section aria-label={`Site changes, ${date}`}>
          <Branch>{plural(release.site.length, "site change", "site changes")}</Branch>
          <ul className="ph-holes">
            {release.site.map((change) => <SiteItem key={change.title} change={change} />)}
          </ul>
        </section>
      ) : null}
    </li>
  );
}

/** Releases strung along one trace, newest first. The newest one with boards runs the tape. */
export function ReleaseList({ releases, boards }: { releases: readonly Release[]; boards: BoardsById }) {
  const tapeAt = releases.findIndex((release) => release.addedBoardIds);
  return (
    <ol className="ph-releases">
      {releases.map((release, index) => (
        <ReleaseItem key={release.date} release={release} boards={boards} tape={index === tapeAt} />
      ))}
    </ol>
  );
}
