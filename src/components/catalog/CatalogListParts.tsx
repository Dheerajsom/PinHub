import { memo, type ReactNode } from "react";
import { Star, TriangleAlert, X } from "lucide-react";
import { clsx } from "clsx";
import type { BoardSummary } from "@/lib/board-summary";
import {
  matchFieldLabels,
  type BoardMatchField,
} from "@/lib/board-search";
import { VendorLogo } from "@/components/VendorLogo";
import { InterfaceChip } from "@/components/InterfaceChip";

export type ActiveFilter = {
  key: string;
  label: string;
  onClear: () => void;
};

type ActiveFiltersProps = {
  filters: readonly ActiveFilter[];
  onReset: () => void;
};

/**
 * Every filter in effect, above the list it narrows, or at the top of the open
 * filter panel on a phone. A removed chip takes its focus with it, so focus
 * moves to a neighbouring chip first, or to the nearest control once none are
 * left.
 */
export function ActiveFilters({ filters, onReset }: ActiveFiltersProps) {
  if (filters.length === 0) return null;

  const focusControls = (control: HTMLElement) => {
    const chips = control.closest("[role=group]");
    const home = control.closest("#mobile-filters") ?? control.closest("#catalog-workspace");
    [...(home?.querySelectorAll("button") ?? [])]
      .find((button) => !chips?.contains(button))
      ?.focus({ preventScroll: true });
  };

  return (
    <div
      role="group"
      aria-label="Active filters"
      className="ph-active-filters flex flex-wrap items-center gap-x-1.5"
    >
      <div className="flex w-full items-center justify-between pl-1">
        <span className="text-xs font-semibold text-zinc-300">
          Active filters <span className="ml-1 font-mono text-cyan-200">{filters.length}</span>
        </span>
        <button
          type="button"
          onClick={(event) => {
            focusControls(event.currentTarget);
            onReset();
          }}
          className="min-h-11 min-w-11 rounded-lg px-1 text-xs text-zinc-400 underline-offset-4 transition hover:text-white hover:underline"
        >
          Reset
        </button>
      </div>
      {filters.map(({ key, label, onClear }, index) => (
        // The pill is small; the button around it keeps the 44 px target.
        <button
          key={key}
          type="button"
          data-active-filter=""
          onClick={(event) => {
            const chips = event.currentTarget.parentElement?.querySelectorAll<HTMLElement>("[data-active-filter]");
            const neighbour = chips?.[index + 1] ?? chips?.[index - 1];
            if (neighbour) neighbour.focus({ preventScroll: true });
            else focusControls(event.currentTarget);
            onClear();
          }}
          aria-label={`Remove ${label} filter`}
          className="group flex min-h-11 min-w-11 max-w-full items-center rounded-lg"
        >
          <span className="flex min-w-0 flex-1 items-center justify-between gap-1.5 rounded-md border border-transparent bg-cyan-300/10 py-1 pl-2 pr-1.5 text-left text-xs font-medium text-cyan-50">
            <span className="min-w-0 break-words">{label}</span>
            <X className="size-3 shrink-0 text-cyan-100 opacity-70 transition group-hover:opacity-100" aria-hidden="true" />
          </span>
        </button>
      ))}
    </div>
  );
}

type FilterPanelProps = {
  title: string;
  icon: ReactNode;
  items: readonly string[];
  active: string;
  counts?: ReadonlyMap<string, number>;
  /**
   * "list" stacks options with their counts; "tokens" packs short values
   * (interface names, logic levels) into a wrapping grid of mono tokens.
   */
  layout?: "list" | "tokens";
  onChange: (value: string) => void;
};

export function FilterPanel({
  title,
  icon,
  items,
  active,
  counts,
  layout = "list",
  onChange,
}: FilterPanelProps) {
  return (
    <section className="surface-panel rounded-xl p-3">
      <div className="ph-filter-heading mb-2 flex items-center gap-2 px-1">
        <span className="grid shrink-0 place-items-center">
          {icon}
        </span>
        <span className="text-sm font-semibold tracking-tight text-white">
          {title}
        </span>
      </div>
      {layout === "tokens" ? (
        <div className="flex flex-wrap gap-1">
          {items.map((item) => {
            const isActive = active === item;
            const count = counts?.get(item);
            return (
              <button
                key={item}
                type="button"
                onClick={() => onChange(item)}
                aria-pressed={isActive}
                data-empty={count === 0 ? "" : undefined}
                aria-label={count === undefined ? undefined : `${item}, ${count} boards`}
                title={count === undefined ? undefined : `${count} boards`}
                className={clsx(
                  "ph-token flex min-h-11 min-w-11 items-center justify-center rounded-md border px-2 transition",
                  isActive
                    ? "border-transparent bg-cyan-300/10 text-cyan-50"
                    : "border-white/10 text-zinc-400 hover:border-white/25 hover:text-white",
                )}
              >
                {item}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
          {items.map((item) => {
            const isActive = active === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onChange(item)}
                className={clsx(
                  "ph-option flex min-h-11 items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[13px] transition",
                  isActive
                    ? "border-transparent bg-cyan-300/10 font-medium text-cyan-50"
                    : "ph-filter-option border-transparent text-zinc-400 hover:text-white",
                )}
                aria-pressed={isActive}
                data-empty={counts?.get(item) === 0 ? "" : undefined}
              >
                <span className="truncate">{item}</span>
                {counts?.has(item) ? (
                  <span
                    className={clsx(
                      "shrink-0 rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums",
                      isActive
                        ? "bg-cyan-300/15 text-cyan-100"
                        : "bg-white/[0.05] text-zinc-500",
                    )}
                  >
                    {counts.get(item)}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

type BoardResultProps = {
  board: BoardSummary;
  selected: boolean;
  /**
   * Whether this row's inline detail is open. Null on the desktop layout,
   * where the row selects a board for the side column instead of disclosing
   * anything.
   */
  detailOpen: boolean | null;
  /** Field that put this board in the results; null when nothing is typed. */
  matchedBy: BoardMatchField | null;
  /** The record's words on which pins tolerate 5 V, when that is the search. */
  limits?: string;
  favorite: boolean;
  onSelect: (id: string) => void;
  onNavigate: (
    id: string,
    direction: "next" | "previous" | "first" | "last",
  ) => void;
  onPrefetch: (id: string) => void;
  onToggleFavorite: (id: string) => void;
};

// Memoized with stable callbacks so a keystroke, selection change, or favorite
// toggle only re-renders the rows whose props actually changed, not the whole
// catalog. content-visibility lets the browser skip layout/paint for rows far
// off screen, which keeps scrolling smooth on phones and low-end machines.
export const BoardResult = memo(function BoardResult({
  board,
  selected,
  detailOpen,
  matchedBy,
  limits,
  favorite,
  onSelect,
  onNavigate,
  onPrefetch,
  onToggleFavorite,
}: BoardResultProps) {
  // Beside the name in the stacked layout; after the specs in the narrow list,
  // where the name needs its line.
  const cautions = board.warningCount ? (
    <span className="ph-row-warning inline-flex items-center gap-1 text-[11px] text-orange-200">
      <TriangleAlert className="size-3" aria-hidden="true" />
      <span>{board.warningCount}<span className="sr-only"> wiring</span><span className="ph-row-warning-word"> {board.warningCount === 1 ? "caution" : "cautions"}</span></span>
    </span>
  ) : null;
  return (
    <article
      id={`board-result-${board.id}`}
      className={clsx(
        "ph-row group relative [contain-intrinsic-block-size:9rem] [content-visibility:auto]",
        selected && "ph-row-selected",
      )}
    >
      <button
        id={`board-result-action-${board.id}`}
        type="button"
        onClick={() => onSelect(board.id)}
        onKeyDown={(event) => {
          const direction =
            event.key === "ArrowDown"
              ? "next"
              : event.key === "ArrowUp"
                ? "previous"
                : event.key === "Home"
                  ? "first"
                  : event.key === "End"
                    ? "last"
                    : null;
          if (!direction) return;
          event.preventDefault();
          onNavigate(board.id, direction);
        }}
        onPointerEnter={() => onPrefetch(board.id)}
        onFocus={() => onPrefetch(board.id)}
        aria-label={
          detailOpen === null
            ? `Select ${board.name}`
            : detailOpen
              ? `Hide ${board.name} details`
              : `Show ${board.name} details`
        }
        // Two layouts, two roles for the same control: on lg+ it selects the
        // board for the persistent detail column; below that it discloses the
        // detail inline underneath the row.
        {...(detailOpen === null
          ? { "aria-pressed": selected }
          : {
              "aria-expanded": detailOpen,
              "aria-controls": detailOpen ? "mobile-board-detail" : undefined,
            })}
        className="absolute inset-0 z-0 outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0e13]"
      />
      <div className="ph-row-body pointer-events-none relative z-10 px-4 py-3.5">
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 pr-12">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg border border-white/10 bg-[#0a0c11] text-sm font-bold text-zinc-300">
              <VendorLogo vendor={board.vendor} size={20} />
              <span className="hidden only:inline" aria-hidden="true">
                {board.name.charAt(0)}
              </span>
            </span>
            <div className="ph-row-text min-w-0">
              <div className="ph-row-head flex min-w-0 flex-wrap items-center gap-1.5">
                <h2 className="break-words text-[17px] font-semibold tracking-tight text-white">{board.name}</h2>
                {!board.hasPinout ? <span className="text-[10px] text-zinc-400">No in-app map</span> : null}
                {detailOpen === null ? null : cautions}
              </div>
              <div className="ph-row-specs mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                {/* Voltage first and never cut: "3.3 V GPIO; not…" hides the
                    half that matters. The narrow list shortens the category. */}
                <span className="ph-row-meta text-xs text-zinc-500">
                  <span className="ph-row-vendor">{board.vendor} · </span><span className="ph-row-logic">{board.logicLevel}</span><span className="ph-row-category">{`\u00a0· ${board.category}`}</span>
                </span>
                {detailOpen === null ? cautions : null}
                {matchedBy ? (
                  <span className="shrink-0 rounded border border-transparent bg-cyan-300/[0.07] px-1.5 py-px font-mono text-[10px] uppercase tracking-[0.1em] text-cyan-200/90">
                    <span className="sr-only">
                      Matched by {matchFieldLabels[matchedBy]}
                    </span>
                    <span aria-hidden="true">
                      {matchFieldLabels[matchedBy]} match
                    </span>
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {limits ? <p className="mt-1.5 text-xs leading-[1.45] text-orange-200">{limits}</p> : null}

        <p
          className={clsx(
            "ph-row-about mt-2 line-clamp-2 text-[13px] leading-5 transition",
            selected ? "text-zinc-200" : "text-zinc-400",
          )}
        >
          {board.description}
        </p>

        <div className="ph-row-chips mt-2.5 flex flex-wrap items-center gap-1">
          {board.interfaces.slice(0, 7).map((item) => (
            <InterfaceChip key={item} name={item} />
          ))}
          {board.interfaces.length > 7 ? (
            <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] text-zinc-400">
              +{board.interfaces.length - 7}
            </span>
          ) : null}
          <span className="ml-auto hidden font-mono text-[11px] text-zinc-600 md:inline" aria-hidden="true">
            {board.processor}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onToggleFavorite(board.id)}
        aria-label={
          favorite
            ? `Remove ${board.name} from favorites`
            : `Add ${board.name} to favorites`
        }
        aria-pressed={favorite}
        title={favorite ? "Remove from favorites" : "Add to favorites"}
        className={clsx(
          "absolute right-2 top-2.5 z-20 grid size-11 place-items-center rounded-lg border transition",
          favorite
            ? "ph-fav-active border-amber-300/50 bg-amber-300/15 text-amber-300 hover:bg-amber-300/20"
            : "border-transparent text-zinc-600 hover:border-white/10 hover:bg-white/[0.08] hover:text-amber-200",
        )}
      >
        <Star
          className={clsx(
            "size-4",
            favorite && "fill-amber-300 text-amber-300",
          )}
          aria-hidden="true"
        />
      </button>
    </article>
  );
});
