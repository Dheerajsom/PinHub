"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  BookCheck,
  ChevronDown,
  CircuitBoard,
  Cpu,
  Database,
  Factory,
  Layers3,
  LoaderCircle,
  Plug,
  Radio,
  Search,
  SlidersHorizontal,
  Star,
  Zap,
} from "lucide-react";
import { clsx } from "clsx";
import type { Board } from "@/lib/boards";
import type { BoardSummary } from "@/lib/board-summary";
import { asksForFiveVoltTolerance, createBoardSearchIndex, shownMatchReason } from "@/lib/board-search";
import { respellQuery } from "@/lib/search-words";
import { createBoardDetailLoader } from "@/lib/board-detail-loader";
import { createFacetCounter, type FacetCounts } from "@/lib/catalog-facets";
import { useFavorites } from "@/lib/favorites";
import { CircuitBackground } from "@/components/CircuitBackground";
import { VendorLogo } from "@/components/VendorLogo";
import { ActiveFilters, type ActiveFilter, BoardResult, FilterPanel } from "@/components/catalog/CatalogListParts";
import { FacetMenu } from "@/components/catalog/FacetMenu";
import { BoardDetailPanel, type DetailState } from "@/components/BoardDetailPanel";
import { LibraryRail } from "@/components/ProjectShelf";
import { useCatalogUrlState } from "@/components/catalog/useCatalogUrlState";
import { useCatalogResults } from "@/components/catalog/useCatalogResults";
import { FavoriteLimitToast, useFavoriteToggle } from "@/components/catalog/useFavoriteToggle";
import { trySearches } from "@/components/header/try-searches";
import { CatalogSearchContext } from "@/components/header/catalog-search";
import { revealBelowHeader } from "@/components/catalog/reveal-below-header";
import { PinSearchAnswer } from "@/components/catalog/PinLookupAnswer";
import { usePinSearch } from "@/components/catalog/usePinSearch";
import { RespelledNote } from "@/components/catalog/RespelledNote";
import { ListControls } from "@/components/catalog/ListControls";
import {
  isDesktopCatalogLayout,
  useDesktopCatalogLayout,
} from "@/components/catalog/useDesktopCatalogLayout";
import {
  activeCatalogFilterCount,
  boundCatalogQuery,
  defaultCatalogState,
  parseCatalogState,
  type CatalogFilterKey,
  type CatalogSort,
  type CatalogState,
} from "@/lib/catalog-state";
import { scrollBehavior } from "@/lib/motion";
import { parseSelectedBoard, selectedBoardSearch } from "@/lib/selected-board";

const all = "All";
const catalogSorts: CatalogSort[] = [
  "relevance",
  "catalog",
  "name",
  "vendor",
  "recentlyAdded",
  "interfaceCount",
];
// Render a useful first screen without embedding dozens of offscreen cards in
// the initial HTML. Additional results remain available through the existing
// pagination control and all records remain searchable client-side.
const initialResultLimit = 16;
const resultPageSize = 32;

/** The result page (1-based, as stored in the URL) that shows `index`. */
function pageForIndex(index: number): number {
  return index < initialResultLimit
    ? 1
    : Math.ceil((index + 1 - initialResultLimit) / resultPageSize) + 1;
}

// How each list facet reads as a removable chip. Facets without a prefix are
// values that already say what they are ("SBC", "3.3 V", "Breadboard").
const chipPrefixes: Record<CatalogFilterKey, string> = {
  category: "",
  interface: "",
  vendor: "Maker: ",
  family: "Family: ",
  platform: "Platform: ",
  logic: "",
  power: "",
  form: "",
  wireless: "Wireless: ",
  connector: "Connector: ",
};
const chipOrder: CatalogFilterKey[] = [
  "category",
  "interface",
  "vendor",
  "family",
  "platform",
  "logic",
  "power",
  "form",
  "wireless",
  "connector",
];

type TriState = CatalogState["wirelessCapability"];
const wirelessOptions: Record<TriState, string> = {
  any: all,
  has: "Has wireless",
  none: "No wireless",
};
const documentationOptions: Record<TriState, string> = {
  any: all,
  has: "Official documentation",
  none: "No official source",
};

/** A facet's options with the number of boards each would list right now. */
function countItems(
  items: readonly string[],
  counts: FacetCounts,
  valueOf: (item: string) => string = (item) => item,
): Map<string, number> {
  return new Map(items.map((item) => [item, item === all ? counts.total : counts.of(valueOf(item))]));
}

function optionKey(options: Record<TriState, string>, label: string): TriState {
  return (Object.keys(options) as TriState[]).find((key) => options[key] === label) ?? "any";
}

function uniqueValues(values: Iterable<string>, sorted = false): string[] {
  const unique = [...new Set(values)];
  return [all, ...(sorted ? unique.sort((a, b) => a.localeCompare(b)) : unique)];
}

type PinHubAppProps = {
  catalog: BoardSummary[];
  initialBoard: Board;
  /** `SiteHeader` and `LatestUpdate`, rendered by the page on the server. */
  header?: ReactNode;
  latestUpdate?: ReactNode;
};


export function PinHubApp({
  catalog,
  initialBoard,
  header,
  latestUpdate,
}: PinHubAppProps) {
  const catalogIds = useMemo(
    () => new Set(catalog.map((board) => board.id)),
    [catalog],
  );
  // Empty means the first board in the list, whichever that is.
  const [selectedId, setSelectedId] = useState(initialBoard.id);
  const restoreSelection = useCallback((params: URLSearchParams) => {
    const state = parseCatalogState(params);
    const narrowed = state.query.trim() !== "" || activeCatalogFilterCount(state) > 0;
    setSelectedId(parseSelectedBoard(params, catalogIds) ?? (narrowed ? "" : initialBoard.id));
  }, [catalogIds, initialBoard.id]);
  // The board the URL would open on by itself is left out of it.
  const selectionSearch = (state: CatalogState) =>
    selectedId === initialBoard.id && !state.query.trim() && !activeCatalogFilterCount(state)
      ? ""
      : selectedBoardSearch(selectedId || null);
  const [catalogState, setCatalogState] = useCatalogUrlState("/", defaultCatalogState, selectionSearch, restoreSelection);
  const query = catalogState.query;
  const showFavoritesOnly = catalogState.favoritesOnly;
  const visibleLimit =
    initialResultLimit + (catalogState.page - 1) * resultPageSize;
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  // Counts openBoard calls, so opening the board that is already open still
  // brings its detail back into view.
  const [detailReveal, setDetailReveal] = useState(0);
  const [detailRetry, setDetailRetry] = useState(0);
  const [detailState, setDetailState] = useState<DetailState>({
    status: "ready",
    board: initialBoard,
  });
  // Filters stay folded away until asked for: the list and the board share the
  // width. On the desktop they dock beside the list and stay open while used.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const filtersToggleRef = useRef<HTMLButtonElement>(null);
  // The category disclosure is the reader's to open and close. It opens itself
  // when a category becomes active (say, from a shared URL) but never closes
  // itself: it used to follow `category.length`, so clearing the filter from
  // inside it collapsed the panel under the reader's focus.
  const categoryActive = catalogState.category.length > 0;
  const [categoryOpen, setCategoryOpen] = useState(categoryActive);
  const [categoryWasActive, setCategoryWasActive] = useState(categoryActive);
  if (categoryActive !== categoryWasActive) {
    setCategoryWasActive(categoryActive);
    if (categoryActive) setCategoryOpen(true);
  }
  // Paging in 32 more result rows is the one interaction here that can take
  // long enough to look broken, so it runs as a transition: the button says it
  // is working and stops accepting clicks until the rows are committed.
  const [paging, startPaging] = useTransition();
  const storedFavorites = useFavorites();
  const { onToggleFavorite, favoriteMessage } = useFavoriteToggle();
  const isDesktop = useDesktopCatalogLayout();
  const searchRef = useRef<HTMLInputElement>(null);
  const benchRef = useRef<HTMLDivElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const [detailLoader] = useState(() =>
    createBoardDetailLoader([initialBoard]),
  );

  const favorites = useMemo(
    () =>
      new Set(
        [...storedFavorites].filter((boardId) => catalogIds.has(boardId)),
      ),
    [catalogIds, storedFavorites],
  );
  const boardSearchEntries = useMemo(
    () => createBoardSearchIndex(catalog),
    [catalog],
  );
  const facetItems = useMemo(
    () => ({
      category: uniqueValues(catalog.map((board) => board.category)),
      interface: uniqueValues(catalog.flatMap((board) => board.interfaces)),
      logic: uniqueValues(catalog.map((board) => board.discovery.logicProfile)),
      power: uniqueValues(catalog.flatMap((board) => board.discovery.powerInputs)),
      form: uniqueValues(catalog.map((board) => board.discovery.formFactorProfile)),
      vendor: uniqueValues(catalog.map((board) => board.vendor), true),
      family: uniqueValues(catalog.map((board) => board.family), true),
      platform: uniqueValues(catalog.map((board) => board.discovery.computeClass)),
      connector: uniqueValues(catalog.flatMap((board) => board.discovery.connectorEcosystems)),
    }),
    [catalog],
  );
  // Everything below answers this reading of the search; the field and the URL
  // keep what was typed.
  const respelled = useMemo(() => respellQuery(query, boardSearchEntries), [boardSearchEntries, query]);
  const searchState = useMemo(
    () => (respelled.changes.length ? { ...catalogState, query: respelled.query } : catalogState),
    [catalogState, respelled],
  );
  const pinSearch = usePinSearch(searchState.query, boardSearchEntries);
  // Counts follow the search and the other filters, so a tab never promises
  // boards that choosing it would not list.
  const facetCounts = useMemo(() => {
    const countsFor = createFacetCounter(boardSearchEntries, searchState, favorites, pinSearch.boards);
    const byKey = (key: keyof typeof facetItems) => countItems(facetItems[key], countsFor(key));
    return {
      category: byKey("category"),
      vendor: byKey("vendor"),
      family: byKey("family"),
      interface: byKey("interface"),
      logic: byKey("logic"),
      power: byKey("power"),
      form: byKey("form"),
      platform: byKey("platform"),
      connector: byKey("connector"),
      wireless: countItems(Object.values(wirelessOptions), countsFor("wirelessCapability"), (item) =>
        optionKey(wirelessOptions, item)),
      documentation: countItems(Object.values(documentationOptions), countsFor("officialDocumentation"), (item) =>
        optionKey(documentationOptions, item)),
    };
  }, [boardSearchEntries, facetItems, favorites, pinSearch.boards, searchState]);
  const results = useCatalogResults(boardSearchEntries, searchState, favorites, pinSearch.boards);
  const asksForTolerance = asksForFiveVoltTolerance(searchState.query);
  const filteredBoards = useMemo(
    () => results.map((result) => result.board),
    [results],
  );
  const matchReasons = useMemo(
    () =>
      new Map(
        results.map((result) => [result.board.id, shownMatchReason(result.matchedBy)]),
      ),
    [results],
  );

  const selectedBoard =
    filteredBoards.find((board) => board.id === selectedId) ??
    filteredBoards[0] ??
    catalog[0];
  const visibleBoards = filteredBoards.slice(0, visibleLimit);
  const matchedPins = useMemo(
    () => pinSearch.boards?.get(selectedBoard.id)?.pins.map((pin) => pin.key),
    [pinSearch.boards, selectedBoard.id],
  );
  // Read by the stable `selectBoard` callback, which must not close over the
  // selection without re-rendering every memoized row.
  const selectedIdRef = useRef(selectedBoard.id);
  useEffect(() => {
    selectedIdRef.current = selectedBoard.id;
  }, [selectedBoard.id]);

  const loadBoardDetail = detailLoader.load;

  const prefetchBoard = useCallback(
    (id: string) => {
      void loadBoardDetail(id).catch(() => {
        // Hover/focus prefetching is opportunistic; selection exposes a retry
        // state if the endpoint is genuinely unavailable.
      });
    },
    [loadBoardDetail],
  );

  // Favorites-only with an empty shortlist is a different situation from a
  // search that found nothing, and it gets its own copy.
  const favoritesEmpty = showFavoritesOnly && favorites.size === 0;

  const showMore = useCallback(() => {
    if (paging) return;
    startPaging(() => {
      setCatalogState((current) => ({ ...current, page: current.page + 1 }));
    });
  }, [paging, setCatalogState]);

  // Count of sidebar filters in effect, surfaced as a badge on the mobile
  // Filters toggle so users know constraints are applied while it is collapsed.
  const activeFilterCount = activeCatalogFilterCount(catalogState);
  const hasActiveFilters = query.trim().length > 0 || activeFilterCount > 0;

  useEffect(() => {
    if (!selectedBoard || (!isDesktop && !mobileDetailOpen)) return;
    let current = true;
    void loadBoardDetail(selectedBoard.id)
      .then((board) => {
        if (current) setDetailState({ status: "ready", board });
      })
      .catch(() => {
        if (current) {
          setDetailState({
            status: "error",
            board: null,
            id: selectedBoard.id,
          });
        }
      });

    return () => {
      current = false;
    };
  }, [
    detailRetry,
    isDesktop,
    loadBoardDetail,
    mobileDetailOpen,
    selectedBoard,
  ]);

  useEffect(() => {
    if (isDesktop || !mobileDetailOpen || !selectedBoard) return;
    const frame = window.requestAnimationFrame(() => {
      const detail = document.getElementById("mobile-board-detail");
      if (!detail) return;
      // Distant rows have estimated heights until they enter the viewport.
      // Animating through them can shift the target during the scroll.
      const top = detail.getBoundingClientRect().top;
      detail.scrollIntoView({
        behavior: Math.abs(top) > window.innerHeight ? "instant" : scrollBehavior(),
        block: "start",
      });
      detail.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [detailReveal, isDesktop, mobileDetailOpen, selectedBoard]);

  // Any change to the result set invalidates the current selection and the
  // open mobile detail, so every filter control funnels through this instead
  // of repeating the resets.
  function resetResultView() {
    setSelectedId("");
    setMobileDetailOpen(false);
    document.getElementById("board-results")?.scrollTo?.({ top: 0 });
  }

  function applyFilters(update: (current: CatalogState) => Partial<CatalogState>) {
    setCatalogState((current) => ({ ...current, ...update(current), page: 1 }));
    resetResultView();
  }

  function updateFilters(
    update: (current: CatalogState) => Partial<CatalogState>,
    { closeFilters = false } = {},
  ) {
    applyFilters(update);
    if (closeFilters && filtersOpen && !isDesktop) {
      setFiltersOpen(false);
      // The panel takes the control just used with it; hand focus back to the
      // toggle that opened it instead of dropping it on <body>.
      filtersToggleRef.current?.focus({ preventScroll: true });
    }
  }

  function selectFacet(key: CatalogFilterKey, value: string) {
    // Choosing a value closes the phone panel to show the results; clearing
    // one ("All") keeps it open, since the reader is still adjusting filters.
    updateFilters(() => ({ [key]: value === all ? [] : [value] }), {
      closeFilters: value !== all,
    });
  }

  function resetFilters() {
    setCatalogState(defaultCatalogState);
    resetResultView();
  }

  // The brand and Pin Maps lead here from every page, this one included: the
  // catalog as it first opens. The copy is a new object so the state always
  // changes, and with it the pending history mode; Back returns to the search it
  // left.
  function goHome() {
    setCatalogState({ ...defaultCatalogState });
    resetResultView();
    setSelectedId(initialBoard.id);
    setFiltersOpen(false);
    setCategoryOpen(false);
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "instant" }));
  }

  // Every filter in effect, whichever panel (or shared URL) set it.
  const activeFilters: ActiveFilter[] = chipOrder.flatMap((key) =>
    catalogState[key].map((value) => ({
      key: `${key}-${value}`,
      label: `${chipPrefixes[key]}${value}`,
      onClear: () =>
        applyFilters((current) => ({
          [key]: current[key].filter((item) => item !== value),
        })),
    })),
  );
  if (catalogState.wirelessCapability !== "any") {
    activeFilters.push({
      key: "wireless-capability",
      label: wirelessOptions[catalogState.wirelessCapability],
      onClear: () => applyFilters(() => ({ wirelessCapability: "any" })),
    });
  }
  if (catalogState.officialDocumentation !== "any") {
    activeFilters.push({
      key: "official-documentation",
      label: catalogState.officialDocumentation === "has" ? "Official docs" : "No official docs",
      onClear: () => applyFilters(() => ({ officialDocumentation: "any" })),
    });
  }
  if (catalogState.pinoutOnly) {
    activeFilters.push({
      key: "pinout-only",
      label: "In-app pin map",
      onClear: () => applyFilters(() => ({ pinoutOnly: false })),
    });
  }
  if (catalogState.favoritesOnly) {
    activeFilters.push({
      key: "favorites-only",
      label: "Favorites",
      onClear: () => applyFilters(() => ({ favoritesOnly: false })),
    });
  }

  function toggleFilters() {
    setFiltersOpen(!filtersOpen);
    if (filtersOpen || isDesktop) return;
    // The panel opens above the results while its button is pinned, so from
    // partway down the list it would open off screen, active filters and all.
    window.requestAnimationFrame(() =>
      revealBelowHeader(document.getElementById("mobile-filters")),
    );
  }

  function changeQuery(nextQuery: string) {
    const boundedQuery = boundCatalogQuery(nextQuery);
    setCatalogState(
      (current) => ({
        ...current,
        query: boundedQuery,
        page: 1,
        sort:
          boundedQuery.trim() &&
          (current.sort === "name" || current.sort === "catalog")
            ? "relevance"
          : !boundedQuery.trim() && current.sort === "relevance"
              ? "catalog"
              : current.sort,
      }),
      "replace",
    );
    resetResultView();
    // The search is in reach from anywhere in the list, and the matches start
    // at the top of it.
    window.requestAnimationFrame(() =>
      revealBelowHeader(isDesktop ? benchRef.current : resultsRef.current, "instant"),
    );
  }

  // On the desktop the page scrolls the board, not the list. A newly selected
  // board starts at its name, and its row stays in view in the list.
  const shownIdRef = useRef(selectedBoard.id);
  useEffect(() => {
    if (!isDesktop || shownIdRef.current === selectedBoard.id) return;
    shownIdRef.current = selectedBoard.id;
    revealBelowHeader(benchRef.current, "instant");
    const list = resultsRef.current;
    const row = document.getElementById(`board-result-${selectedBoard.id}`);
    if (!list || !row) return;
    const view = list.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    // At the top of the page the list runs on below the window, and its last
    // rows are under the fade.
    const bottom = Math.min(view.bottom, window.innerHeight) - 44;
    if (box.top < view.top) list.scrollTop -= view.top - box.top + 8;
    else if (box.bottom > bottom) list.scrollTop += box.bottom - bottom;
  }, [isDesktop, selectedBoard.id]);

  // Stable identity so the memoized result rows don't re-render when only the
  // query or an unrelated row's state changes — which is why the layout and the
  // current selection are read at click time instead of being closed over. The
  // layout check must use the same query the layout does: a separate
  // `(max-width: 1023px)` query disagrees at fractional widths, where neither
  // matches and the detail would then render in neither column.
  const selectBoard = useCallback((id: string) => {
    const reselected = selectedIdRef.current === id;
    setSelectedId(id);
    if (!isDesktopCatalogLayout()) {
      // In the compact layout the row discloses its inline detail below it, so
      // tapping the open board closes it again — which is what `aria-expanded`
      // on that row promises.
      setMobileDetailOpen((open) => !(open && reselected));
    }
  }, []);

  const revealResult = useCallback((index: number) => {
    if (index >= visibleLimit) {
      setCatalogState((current) => ({ ...current, page: pageForIndex(index) }));
    }
  }, [setCatalogState, visibleLimit]);

  // Opens a board without the row's toggle semantics: Enter in the search field
  // always shows the detail, even when that board's detail is already open.
  const openBoard = useCallback((id: string) => {
    setSelectedId(id);
    if (!isDesktopCatalogLayout()) {
      // The compact inspector mounts under its row, so that page of results
      // has to be rendered first.
      revealResult(filteredBoards.findIndex(board => board.id === id));
      setMobileDetailOpen(true);
      setDetailReveal((count) => count + 1);
    }
  }, [filteredBoards, revealResult]);

  /**
   * Moves the selection through the current results, paging in more rows when
   * the target is not rendered yet. Returns the newly selected board.
   */
  const stepSelection = useCallback(
    (
      fromId: string,
      direction: "next" | "previous" | "first" | "last",
    ): BoardSummary | null => {
      if (!filteredBoards.length) return null;
      const currentIndex = filteredBoards.findIndex((board) => board.id === fromId);
      const lastIndex = filteredBoards.length - 1;
      const nextIndex =
        direction === "first"
          ? 0
          : direction === "last"
            ? lastIndex
            : Math.min(
                Math.max(currentIndex + (direction === "next" ? 1 : -1), 0),
                lastIndex,
              );
      const next = filteredBoards[nextIndex];
      if (!next || next.id === fromId) return null;
      revealResult(nextIndex);
      setSelectedId(next.id);
      prefetchBoard(next.id);
      return next;
    },
    [filteredBoards, prefetchBoard, revealResult],
  );

  const navigateBoard = useCallback(
    (id: string, direction: "next" | "previous" | "first" | "last") => {
      if (filteredBoards.every((board) => board.id !== id)) return;
      const next = stepSelection(id, direction);
      if (!next) return;
      requestAnimationFrame(() => {
        document.getElementById(`board-result-action-${next.id}`)?.focus();
      });
    },
    [filteredBoards, stepSelection],
  );

  const retryBoardDetail = useCallback(() => {
    setDetailState({
      status: "loading",
      board: null,
      id: selectedBoard.id,
    });
    setDetailRetry((value) => value + 1);
  }, [selectedBoard.id]);

  const facetIcon = (Icon: typeof Layers3) => (
    <Icon className="size-4 text-cyan-200" aria-hidden="true" />
  );
  const panelFacets: {
    key: CatalogFilterKey;
    title: string;
    icon: ReactNode;
    layout: "list" | "tokens";
  }[] = [
    { key: "interface", title: "Interface", icon: facetIcon(SlidersHorizontal), layout: "tokens" },
    { key: "logic", title: "Logic level", icon: facetIcon(Zap), layout: "tokens" },
    { key: "power", title: "Power input", icon: facetIcon(Plug), layout: "list" },
    { key: "form", title: "Form factor", icon: facetIcon(CircuitBoard), layout: "list" },
  ];
  const renderPanelFacet = ({ key, title, icon, layout }: (typeof panelFacets)[number]) => (
    <FilterPanel
      key={key}
      title={title}
      icon={icon}
      layout={layout}
      items={facetItems[key as keyof typeof facetItems]}
      active={catalogState[key][0] ?? all}
      counts={facetCounts[key as keyof typeof facetCounts]}
      onChange={(value) => selectFacet(key, value)}
    />
  );

  // On a phone the open panel pushes the list a long way down, so the filters in
  // effect go to the top of the panel instead.
  const chips = <ActiveFilters filters={activeFilters} onReset={resetFilters} />;
  const chipsInPanel = !isDesktop && filtersOpen;

  const headerSearch = {
    query,
    onQuery: changeQuery,
    onHome: goHome,
    inputRef: searchRef,
    onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter" && filteredBoards.length) {
        openBoard(selectedBoard.id);
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        // Arrow keys walk the selection through the current results without
        // leaving the search field, so a lookup can stay entirely on the
        // keyboard: type, arrow, read the pin map.
        event.preventDefault();
        stepSelection(selectedBoard.id, event.key === "ArrowDown" ? "next" : "previous");
      }
    },
    filters: {
      open: filtersOpen,
      active: activeFilterCount,
      onToggle: toggleFilters,
      panelId: "mobile-filters",
      buttonRef: filtersToggleRef,
    },
  };

  return (
    <main className="ph-catalog relative isolate">
      <CircuitBackground />
      <CatalogSearchContext value={headerSearch}>{header}</CatalogSearchContext>

      <div data-catalog-view className="ph-workspace">
        <FavoriteLimitToast message={favoriteMessage} />
        {/* Announced, not shown: the list itself shows what matched. */}
        <span className="sr-only" role="status" aria-live="polite">
          Showing {visibleBoards.length} of {filteredBoards.length}{" "}
          {hasActiveFilters ? "matches" : "boards"}
          {hasActiveFilters ? ` · ${catalog.length} total` : ""}
          {paging ? " · loading more" : ""}
        </span>
        {/* Below lg only: a wide header has Updates and the searches to try. */}
        {!hasActiveFilters ? (
          <div className="ph-intro">
            {latestUpdate}
            <TryQueries
              onQuery={(suggestion) => {
                changeQuery(suggestion);
                searchRef.current?.focus();
              }}
            />
          </div>
        ) : null}

      {/* One bench: the controls, the list they act on, and the selected board
          share a frame. Below lg the same parts stack. */}
      <div
        id="catalog-workspace"
        ref={benchRef}
        className={clsx("ph-bench", filteredBoards.length === 0 && "ph-bench-empty")}
      >
        <div className="ph-bench-bar">
          {isDesktop ? (
            <>
              <div role="group" aria-label="Platform" className="ph-platforms">
                {facetItems.platform.map((platform) => (
                  <button
                    key={platform}
                    type="button"
                    data-empty={facetCounts.platform.get(platform) === 0 || undefined}
                    aria-pressed={platform === (catalogState.platform[0] ?? all)}
                    onClick={() => selectFacet("platform", platform)}
                  >
                    {platform} <span>{facetCounts.platform.get(platform)}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={toggleFilters}
                aria-expanded={filtersOpen}
                aria-controls="mobile-filters"
                className="ph-bench-filters"
              >
                <SlidersHorizontal aria-hidden="true" />
                Filters
                {activeFilterCount > 0 ? <span className="ph-bench-count">{activeFilterCount}</span> : null}
              </button>
            </>
          ) : null}
          <ListControls
            favoritesOnly={showFavoritesOnly}
            favoriteCount={favorites.size}
            onFavorites={() =>
              updateFilters((current) => ({ favoritesOnly: !current.favoritesOnly }))
            }
            sort={catalogState.sort}
            sorts={catalogSorts}
            hasQuery={Boolean(query)}
            onSort={(sort) => setCatalogState((current) => ({ ...current, sort, page: 1 }))}
          />
        </div>

        <aside
          id="mobile-filters"
          aria-label="Filters"
          className={clsx("ph-filter-rail min-w-0", !filtersOpen && "hidden")}
        >
          {chipsInPanel ? chips : null}
          {!isDesktop ? (
            <FilterPanel title="Platform" icon={facetIcon(Cpu)} items={facetItems.platform} active={catalogState.platform[0] ?? all} counts={facetCounts.platform} onChange={(value) => selectFacet("platform", value)} />
          ) : null}
          <details className="surface-panel rounded-xl p-3" open={categoryOpen} onToggle={(event) => setCategoryOpen(event.currentTarget.open)}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-1 text-sm font-semibold text-white">
              {facetIcon(Layers3)}
              Catalog category
              <ChevronDown aria-hidden="true" className="ml-auto size-4" />
            </summary>
            <p className="mb-2 text-xs leading-5 text-zinc-400">A narrower catalog grouping. Platform above groups boards by hardware type.</p>
            <FilterPanel
              title="Catalog category"
              icon={facetIcon(Layers3)}
              items={facetItems.category}
              active={catalogState.category[0] ?? all}
              counts={facetCounts.category}
              onChange={(value) => selectFacet("category", value)}
            />
          </details>
          <FacetMenu
            title="Manufacturer"
            icon={facetIcon(Factory)}
            items={facetItems.vendor}
            active={catalogState.vendor[0] ?? all}
            counts={facetCounts.vendor}
            allLabel="All manufacturers"
            noun="manufacturers"
            renderMark={(vendor) => <VendorLogo vendor={vendor} size={16} />}
            onChange={(value) => selectFacet("vendor", value)}
          />
          <FacetMenu
            title="Processor family"
            icon={facetIcon(Cpu)}
            items={facetItems.family}
            active={catalogState.family[0] ?? all}
            counts={facetCounts.family}
            allLabel="All families"
            noun="families"
            onChange={(value) => selectFacet("family", value)}
          />
          {panelFacets.map(renderPanelFacet)}
          <FilterPanel
            title="Wireless capability"
            icon={facetIcon(Radio)}
            items={Object.values(wirelessOptions)}
            active={wirelessOptions[catalogState.wirelessCapability]}
            counts={facetCounts.wireless}
            onChange={(value) =>
              updateFilters(() => ({ wirelessCapability: optionKey(wirelessOptions, value) }), {
                closeFilters: true,
              })
            }
          />
          <FilterPanel
            title="Documentation"
            icon={facetIcon(BookCheck)}
            items={Object.values(documentationOptions)}
            active={documentationOptions[catalogState.officialDocumentation]}
            counts={facetCounts.documentation}
            onChange={(value) =>
              updateFilters(
                () => ({ officialDocumentation: optionKey(documentationOptions, value) }),
                { closeFilters: true },
              )
            }
          />
          <label className="surface-panel flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl p-3 text-sm text-zinc-300">
            Has in-app pin map
            <input
              type="checkbox"
              checked={catalogState.pinoutOnly}
              onChange={(event) => {
                const pinoutOnly = event.target.checked;
                updateFilters(() => ({ pinoutOnly }));
              }}
              className="size-4 accent-cyan-300"
            />
          </label>
          <FacetMenu title="Connector" icon={facetIcon(Plug)} items={facetItems.connector} active={catalogState.connector[0] ?? all} counts={facetCounts.connector} allLabel="All connectors" noun="connectors" onChange={(value) => selectFacet("connector", value)} />
          {!isDesktop ? <LibraryRail catalog={catalog} /> : null}
        </aside>

        <div className="ph-bench-answer">
          <PinSearchAnswer
            query={searchState.query}
            search={pinSearch}
            listed={visibleBoards.map((board) => board.id)}
            total={filteredBoards.length}
            selectedId={selectedBoard.id}
            onShowMore={showMore}
          />
        </div>

        <section
          ref={resultsRef}
          id="board-results"
          className="ph-bench-list min-w-0"
          aria-label="Board results"
        >
          {chipsInPanel ? null : chips}
          <RespelledNote changes={respelled.changes} />
          <div className="ph-results grid grid-cols-1">
            {visibleBoards.map((board) => (
              <Fragment key={board.id}>
                <BoardResult
                  board={board}
                  selected={board.id === selectedBoard.id}
                  detailOpen={
                    isDesktop
                      ? null
                      : mobileDetailOpen && board.id === selectedBoard.id
                  }
                  matchedBy={matchReasons.get(board.id) ?? null}
                  limits={asksForTolerance ? board.fiveVoltLimits : undefined}
                  favorite={favorites.has(board.id)}
                  onSelect={selectBoard}
                  onNavigate={navigateBoard}
                  onPrefetch={prefetchBoard}
                  onToggleFavorite={onToggleFavorite}
                />
                {!isDesktop &&
                mobileDetailOpen &&
                board.id === selectedBoard.id ? (
                  <div
                    id="mobile-board-detail"
                    role="region"
                    aria-label={`${board.name} details`}
                    tabIndex={-1}
                    className="min-w-0 outline-none lg:hidden"
                  >
                    <BoardDetailPanel
                      expectedBoard={board}
                      detailState={detailState}
                      matchedPins={matchedPins}
                      onRetry={retryBoardDetail}
                      onBackToResults={() => {
                        setMobileDetailOpen(false);
                        window.requestAnimationFrame(() => {
                          const row = document.getElementById(
                            `board-result-${board.id}`,
                          );
                          row?.scrollIntoView({
                            behavior: scrollBehavior(),
                            block: "center",
                          });
                          document
                            .getElementById(`board-result-action-${board.id}`)
                            ?.focus({ preventScroll: true });
                        });
                      }}
                    />
                  </div>
                ) : null}
              </Fragment>
            ))}
          </div>

          {visibleBoards.length < filteredBoards.length ? (
            <button
              type="button"
              onClick={showMore}
              disabled={paging}
              aria-disabled={paging}
              aria-controls="board-results"
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[var(--panel)] px-4 text-sm font-medium text-zinc-300 transition hover:border-white/25 hover:bg-[var(--panel-hover)] hover:text-white disabled:cursor-progress disabled:border-white/10 disabled:bg-[var(--panel)] disabled:text-zinc-500"
            >
              {paging ? (
                <>
                  <LoaderCircle
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                  Loading boards…
                </>
              ) : (
                <>
                  Show{" "}
                  {Math.min(
                    resultPageSize,
                    filteredBoards.length - visibleBoards.length,
                  )}{" "}
                  more
                </>
              )}
            </button>
          ) : null}

          {filteredBoards.length === 0 ? (
            favoritesEmpty ? (
              <div className="rounded-xl border border-dashed border-amber-300/25 bg-[#15120c] p-8 text-center">
                <Star
                  className="mx-auto size-8 fill-amber-300/20 text-amber-300/80"
                  aria-hidden="true"
                />
                <h2 className="mt-4 text-lg font-semibold tracking-tight text-white">
                  No saved boards yet
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-400">
                  Star a board from the catalog to pin it here. Favorites are
                  kept on this device, so your shortlist is waiting the next
                  time you open PinHub.
                </p>
                <button
                  type="button"
                  onClick={() => updateFilters(() => ({ favoritesOnly: false }))}
                  className="mt-4 min-h-11 rounded-lg border border-amber-300/40 bg-amber-300/10 px-4 py-2 text-sm font-medium text-amber-50 transition hover:bg-amber-300/20"
                >
                  Browse the catalog
                </button>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 bg-[#101319] p-8 text-center">
                <Database
                  className="mx-auto size-8 text-zinc-500"
                  aria-hidden="true"
                />
                <h2 className="mt-4 text-lg font-semibold tracking-tight text-white">
                  No boards match that filter
                </h2>
                <p className="mt-2 text-sm text-zinc-400">
                  Try a broader search term or clear one of the filters.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
                  {trySearches.slice(1).map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => changeQuery(suggestion)}
                      className="ph-quick-chip min-h-11 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[11px] text-zinc-400 hover:border-white/25 hover:text-cyan-100"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 min-h-11 rounded-lg border border-transparent bg-cyan-300/10 px-4 py-2 text-sm font-medium text-cyan-50 transition hover:bg-cyan-300/20"
                >
                  Reset filters
                </button>
              </div>
            )
          ) : null}
          {isDesktop ? (
            <div className="ph-bench-library">
              <LibraryRail catalog={catalog} />
            </div>
          ) : null}
        </section>

        {filteredBoards.length > 0 && isDesktop ? (
          <>
            <div className="ph-bench-board">
              <BoardDetailPanel
                beside
                expectedBoard={selectedBoard}
                detailState={detailState}
                matchedPins={matchedPins}
                onRetry={retryBoardDetail}
                onBackToResults={() =>
                  resultsRef.current?.scrollIntoView({
                    behavior: scrollBehavior(),
                    block: "start",
                  })
                }
              />
            </div>
          </>
        ) : null}
      </div>
      </div>
    </main>
  );
}

/** A few searches that show what the index covers. */
function TryQueries({ onQuery }: { onQuery: (query: string) => void }) {
  return (
    <div className="ph-queries">
      <span className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-zinc-500">
        <Search className="size-3.5" aria-hidden="true" />
        Try
      </span>
      {trySearches.map((suggestion) => (
        <button
          key={suggestion}
          type="button"
          onClick={() => onQuery(suggestion)}
          className="ph-quick-chip"
        >
          <span>{suggestion}</span>
        </button>
      ))}
    </div>
  );
}
