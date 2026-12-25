import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { VendorLogo } from "@/components/VendorLogo";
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

function BoardLink({ board, name, href }: { board: Board; name: string; href: string }) {
  return (
    <Link href={href} aria-label={board.name} prefetch={false} className="ph-update-board">
      {name}
    </Link>
  );
}

/**
 * The page's one loud element: a correction drawn the way an engineer redlines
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

function CorrectedBoards({ correction, boards }: { correction: Correction; boards: BoardsById }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-2" aria-label="Boards corrected">
      {correction.boardIds.map((id) => {
        const board = boards.get(id);
        return board ? (
          <li key={id}><BoardLink board={board} name={board.name} href={`/boards/${id}#pins`} /></li>
        ) : null;
      })}
    </ul>
  );
}

/**
 * Corrections that could have caused a wrong connection each get the caution
 * panel and a redline. Notes and warnings share one quiet panel below them, so
 * the two kinds never compete.
 */
function Corrections({ items, boards }: { items: readonly Correction[]; boards: BoardsById }) {
  const wiring = items.filter((item) => item.recheck);
  const notes = items.filter((item) => !item.recheck);
  return (
    <div className="grid gap-3">
      {wiring.map((item) => (
        <article key={item.title} className="rounded-xl border border-orange-300/30 bg-[#1b1410] p-4 sm:p-5">
          <p className="mb-1.5 text-xs font-semibold text-orange-200">Check your wiring</p>
          <div className="ph-correction-body">
            <div className="min-w-0">
              <h4 className="text-base font-semibold leading-snug text-white">{item.title}</h4>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{item.detail}</p>
              <CorrectedBoards correction={item} boards={boards} />
            </div>
            {item.pins ? <Redline correction={item} boards={boards} /> : null}
          </div>
        </article>
      ))}
      {notes.length ? (
        <div className="ph-update-notes surface-panel rounded-xl">
          {notes.map((item) => (
            <article key={item.title}>
              <h4 className="text-sm font-semibold leading-snug text-white">{item.title}</h4>
              <p className="mt-1 max-w-[68ch] text-sm leading-6 text-zinc-300">{item.detail}</p>
              <CorrectedBoards correction={item} boards={boards} />
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function AddedBoards({ ids, boards }: { ids: readonly string[]; boards: BoardsById }) {
  const byVendor = new Map<string, Board[]>();
  for (const id of ids) {
    const board = boards.get(id);
    if (board) byVendor.set(board.vendor, [...(byVendor.get(board.vendor) ?? []), board]);
  }
  const vendors = [...byVendor].sort(([a], [b]) => a.localeCompare(b, "en"));
  return (
    <dl className="ph-update-vendors surface-panel rounded-xl">
      {vendors.map(([vendor, added]) => (
        <div key={vendor}>
          <dt><VendorLogo vendor={vendor} size={18} />{vendor}</dt>
          <dd>
            <ul className="flex flex-wrap gap-2">
              {added.map((board) => (
                <li key={board.id}>
                  <BoardLink board={board} name={shortName(board)} href={`/boards/${board.id}`} />
                </li>
              ))}
            </ul>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function SiteItem({ change }: { change: SiteChange }) {
  const external = change.href?.startsWith("https://");
  const linkClass =
    "mt-1 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-cyan-200 underline-offset-4 hover:underline";
  return (
    <li className="surface-panel rounded-xl p-4 sm:p-5">
      <h4 className="text-base font-semibold leading-snug text-white">{change.title}</h4>
      <p className="mt-1.5 max-w-[62ch] text-sm leading-6 text-zinc-300">{change.detail}</p>
      {change.href && external ? (
        <a href={change.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {change.linkLabel}
          <ArrowUpRight className="size-4" aria-hidden="true" />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      ) : change.href ? (
        <Link href={change.href} className={linkClass}>
          {change.linkLabel}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
    </li>
  );
}

function summary(release: Release): string[] {
  return [
    release.corrections ? plural(release.corrections.length, "correction", "corrections") : "",
    release.addedBoardIds ? plural(release.addedBoardIds.length, "board added", "boards added") : "",
    release.site ? plural(release.site.length, "site change", "site changes") : "",
  ].filter(Boolean);
}

export function ReleaseList({ releases, boards }: { releases: readonly Release[]; boards: BoardsById }) {
  return (
    <ol className="ph-releases">
      {releases.map((release) => (
        <li key={release.date} className="ph-release">
          <div className="ph-release-date">
            <h2 id={release.date}><time dateTime={release.date}>{formatReleaseDate(release.date)}</time></h2>
            <ul>{summary(release).map((line) => <li key={line}>{line}</li>)}</ul>
          </div>
          <div className="grid min-w-0 gap-6">
            {release.corrections ? (
              <section aria-label={`Corrections, ${formatReleaseDate(release.date)}`}>
                <h3 className="mb-3 text-sm font-semibold text-zinc-200">Corrected</h3>
                <Corrections items={release.corrections} boards={boards} />
              </section>
            ) : null}
            {release.addedBoardIds ? (
              <section aria-label={`Boards added, ${formatReleaseDate(release.date)}`}>
                <h3 className="mb-3 text-sm font-semibold text-zinc-200">Added to the catalog</h3>
                <AddedBoards ids={release.addedBoardIds} boards={boards} />
              </section>
            ) : null}
            {release.site ? (
              <section aria-label={`Site changes, ${formatReleaseDate(release.date)}`}>
                <h3 className="mb-3 text-sm font-semibold text-zinc-200">New on PinHub</h3>
                <ul className="grid gap-3">
                  {release.site.map((change) => <SiteItem key={change.title} change={change} />)}
                </ul>
              </section>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
