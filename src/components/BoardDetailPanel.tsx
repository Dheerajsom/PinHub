import type { ReactNode } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Cable,
  Flag,
  LoaderCircle,
  ShieldAlert,
  Zap,
} from "lucide-react";
import { WiringCautions } from "@/components/WiringCautions";
import type { Board } from "@/lib/boards";
import type { BoardSummary } from "@/lib/board-summary";
import { VendorLogo } from "@/components/VendorLogo";
import { PinoutTabs } from "@/components/PinoutTabs";
import { BoardActions } from "@/components/BoardActions";
import { BoardPriceLink } from "@/components/BoardPriceLink";
import { classifySource, isOfficialVerificationSource, verificationSourceFor } from "@/lib/source-trust";
import { pinReportContextFor, pinReportUrl } from "@/lib/pin-report";
import { BoardPortrait } from "@/components/board-visual/BoardPortrait";
import { SharedPinNotes } from "@/components/SharedPinNotes";
import { SpecTable } from "@/components/SpecTable";
import { useLevelColumns } from "@/components/useLevelColumns";
import { useShownPinoutTab } from "@/components/board-visual/dynamic-view";

export type DetailState =
  | { status: "ready"; board: Board }
  | { status: "loading"; board: null; id: string }
  | { status: "error"; board: null; id: string };

type BoardDetailProps = {
  board: Board;
  /** Linux SBC, Microcontroller, and so on, as the catalog groups boards. */
  platform: string;
  matchedPins?: readonly string[];
  beside: boolean;
  onBackToResults: () => void;
};

type BoardDetailPanelProps = {
  expectedBoard: BoardSummary;
  detailState: DetailState;
  /** Keys of the pins that answer the search, marked on the Static map. */
  matchedPins?: readonly string[];
  onRetry: () => void;
  onBackToResults: () => void;
  /** Beside the list, rather than opened under its row. */
  beside?: boolean;
};

export function BoardDetailPanel({
  expectedBoard,
  detailState,
  matchedPins,
  onRetry,
  onBackToResults,
  beside = false,
}: BoardDetailPanelProps) {
  const board =
    detailState.status === "ready" &&
    detailState.board.id === expectedBoard.id
      ? detailState.board
      : null;
  const failed =
    detailState.status === "error" && detailState.id === expectedBoard.id;

  return (
    <>
      <span className="sr-only" role="status" aria-live="polite">
        {board
          ? `${expectedBoard.name} details loaded.`
          : failed
            ? `${expectedBoard.name} details could not be loaded.`
            : `Loading ${expectedBoard.name} details.`}
      </span>
      {board ? (
        <BoardDetail board={board} platform={expectedBoard.discovery.computeClass} matchedPins={matchedPins} beside={beside} onBackToResults={onBackToResults} />
      ) : (
        <aside
          className="min-w-0 space-y-4"
          aria-busy={!failed}
        >
          <button
            type="button"
            onClick={onBackToResults}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[var(--panel)] px-3 text-sm font-medium text-zinc-300 transition hover:border-white/25 hover:text-white lg:hidden"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
            Back to results
          </button>
          <section className="surface-panel rounded-xl p-5">
            <div className="flex items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-lg border border-transparent bg-cyan-300/10 text-cyan-100">
                {failed ? (
                  <ShieldAlert className="size-5" aria-hidden="true" />
                ) : (
                  <LoaderCircle
                    className="size-5 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                )}
              </div>
              <div className="min-w-0">
                <div className="truncate font-semibold tracking-tight text-white">
                  {expectedBoard.name}
                </div>
                <p className="mt-1 text-sm text-zinc-400">
                  {failed
                    ? "The board details could not be loaded."
                    : "Loading source-backed pin data…"}
                </p>
              </div>
            </div>
            {failed ? (
              <button
                type="button"
                onClick={onRetry}
                className="mt-4 min-h-11 rounded-lg border border-transparent bg-cyan-300/10 px-3 text-sm font-medium text-cyan-50 transition hover:bg-cyan-300/20"
              >
                Try again
              </button>
            ) : null}
          </section>
        </aside>
      )}
    </>
  );
}
function BoardDetail({ board, platform, matchedPins, beside, onBackToResults }: BoardDetailProps) {
  const verifySource = verificationSourceFor(board);
  const verifySourceOfficial = isOfficialVerificationSource(board, verifySource);
  const reportUrl = pinReportUrl(pinReportContextFor(board));
  const panelRef = useLevelColumns<HTMLElement>(board.id);
  const pinoutTab = useShownPinoutTab();
  return (
    <aside ref={panelRef} className="ph-inspector min-w-0">
      {/* Stacked-layout escape hatch: the detail panel sits below the result
          list below the desktop workspace, so offer a quick way back up. */}
      <button
        type="button"
        onClick={onBackToResults}
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[var(--panel)] px-3 text-sm font-medium text-zinc-300 shadow-[0_1px_2px_rgba(0,0,0,0.4)] transition hover:border-white/25 hover:bg-[var(--panel-hover)] hover:text-white active:scale-[0.99] lg:hidden"
      >
        <ArrowUp className="size-4" aria-hidden="true" />
        Back to results
      </button>
      {/* Identity and where to go next. No eyebrow or category chip: the
          panel's position says it is the selection, and the catalog row
          already names the category. */}
      <section className="ph-identity surface-panel rounded-xl p-4">
        <h2 className="ph-board-name flex items-center gap-3 text-[22px] font-semibold leading-tight tracking-tight text-white">
          <span className="grid size-7 shrink-0 place-items-center">
            <VendorLogo vendor={board.vendor} size={22} />
          </span>
          <span className="min-w-0 break-words">{board.name}</span>
        </h2>
        {/* Below lg the open row right above already says this. */}
        {beside ? <p className="ph-board-line">{platform} · {board.processor} · {board.logicLevel}</p> : null}
        <div className="ph-board-actions mt-4">
          <BoardActions board={board} showBoardPage />
        </div>
      </section>

      {/* The drawing is decorative, so a narrow panel can show it after the map
          without changing what is read or focused first. All recorded hazards
          come before the map, including board revisions whose critical warning
          appears late in the list. */}
      <div className="ph-board-facts">
      <BoardPortrait id={board.id} />
      <SpecTable board={board} />
      <WiringCautions
        warnings={board.warnings}
        verifySource={beside ? undefined : verifySource}
        verifySourceOfficial={verifySourceOfficial}
        reportUrl={beside ? null : reportUrl}
      />
      {/* Only the Static map's pins point to these letters. */}
      {pinoutTab === "static" && board.pinout ? (
        <SharedPinNotes pinout={board.pinout} flagNotes={board.pinFunctions?.flagNotes} panel />
      ) : null}
      </div>

      <section className="ph-board-map surface-panel rounded-xl p-4">
        <PinoutTabs board={board} matchedPins={matchedPins} />
      </section>

      {/* Beside the map while there is room, then in columns under it. */}
      <div className="ph-board-notes">
      <BoardPriceLink boardId={board.id} />
      {beside ? (
        <div className="ph-board-check">
          {verifySource ? (
            <a href={verifySource.url} target="_blank" rel="noopener noreferrer" title={verifySource.label}>
              <BookOpen aria-hidden="true" />
              {verifySourceOfficial ? "Official documentation" : "Third-party reference"}
              <ArrowUpRight aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : null}
          {reportUrl ? (
            <a href={reportUrl} target="_blank" rel="noopener noreferrer">
              <Flag aria-hidden="true" />
              Report a data error
              <span className="sr-only"> on GitHub (opens in a new tab)</span>
            </a>
          ) : null}
        </div>
      ) : null}

      <section className="surface-panel rounded-xl p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-md border border-white/10 bg-[#0a0c11]">
            <Cable className="size-3.5 text-cyan-200" aria-hidden="true" />
          </span>
          <h2 className="text-[13px] font-semibold tracking-tight text-white">Interfaces</h2>
        </div>
        <div className="flex flex-wrap gap-1.5">{board.interfaces.map((item) => <span key={item} className="surface-well rounded-md px-2 py-1 font-mono text-[11px] font-medium text-zinc-300">{item}</span>)}</div>
      </section>

      {board.highlights.length ? (
        <InfoBlock
          title="Why it matters"
          icon={<Zap className="size-3.5 text-emerald-200" aria-hidden="true" />}
          items={board.highlights}
        />
      ) : null}

      <section className="ph-sources surface-panel rounded-xl p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid size-7 place-items-center rounded-md border border-white/10 bg-[#0a0c11]">
            <BookOpen className="size-3.5 text-cyan-200" aria-hidden="true" />
          </span>
          <h2 className="text-[13px] font-semibold tracking-tight text-white">
            Source references
          </h2>
        </div>
        <div className="ph-source-list grid gap-2">
          {board.sourceLinks.map((source) => {
            const official =
              classifySource(board.vendor, source.url) === "official";
            return (
              <a
                key={source.url}
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ph-source-row surface-well group flex min-w-0 items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm text-zinc-300 hover:border-white/25 hover:text-white"
              >
                <span className="ph-source-name flex min-w-0 items-baseline gap-2">
                  <span className="shrink-0 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-zinc-500 transition group-hover:text-zinc-300">
                    {source.type}
                  </span>
                  <span className="min-w-0 truncate">{source.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {official ? (
                    <span
                      className="flex items-center gap-1 rounded border border-emerald-400/40 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-100"
                      title="Official board-vendor or primary-component documentation"
                    >
                      <BadgeCheck className="size-3" aria-hidden="true" />
                      Official
                    </span>
                  ) : (
                    <span
                      className="rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[10px] font-medium text-zinc-400"
                      title={`Not published by ${board.vendor} — cross-check against vendor documentation`}
                    >
                      3rd-party
                    </span>
                  )}
                  <ArrowUpRight
                    className="size-4 text-zinc-500 transition group-hover:text-cyan-200"
                    aria-hidden="true"
                  />
                </span>
              </a>
            );
          })}
        </div>
        <p className="mt-3 border-t border-white/10 pt-3 font-mono text-[11px] leading-5 text-zinc-500">
          Check your silkscreen revision against these sources before wiring.
        </p>
      </section>
      </div>
    </aside>
  );
}

type InfoBlockProps = {
  title: string;
  icon: ReactNode;
  items: string[];
};

function InfoBlock({ title, icon, items }: InfoBlockProps) {
  return (
    <section className="surface-panel rounded-xl p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="grid size-7 place-items-center rounded-md border border-white/10 bg-[#0a0c11]">
          {icon}
        </span>
        <h2 className="text-[13px] font-semibold tracking-tight text-white">
          {title}
        </h2>
      </div>
      <ul className="space-y-2 text-[13px] leading-6 text-zinc-400">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span
              className="mt-2.5 size-1 shrink-0 rounded-full bg-emerald-300/60"
              aria-hidden="true"
            />
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}
