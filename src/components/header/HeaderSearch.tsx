"use client";

import {
  useContext,
  useEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type RefObject,
} from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { loadBoardNames, type BoardName } from "@/lib/board-index-client";
import { tokenizeQuery, type BoardSearchEntry } from "@/lib/board-search";
import { maxCatalogQueryLength } from "@/lib/catalog-state";
import { pinBoardQuery } from "@/lib/pin-match";
import { trySearches } from "@/components/header/try-searches";
import { CatalogSearchContext, type CatalogSearch } from "@/components/header/catalog-search";
import { useBoardCombobox } from "@/components/catalog/useBoardCombobox";
import { useEarlyTyping } from "@/components/catalog/useEarlyTyping";
import { useSlashToFocus } from "@/components/catalog/useSlashToFocus";

/**
 * The header's board search, in the same place on every page. On a page that
 * lists boards it filters the list; anywhere else it suggests boards and opens
 * the one you pick.
 */
export function HeaderSearch() {
  const catalog = useContext(CatalogSearchContext);
  return catalog ? <CatalogField catalog={catalog} /> : <BoardJump />;
}

/** Shows and hides the page's filters, where they are not always on screen. */
export function HeaderFilters() {
  const filters = useContext(CatalogSearchContext)?.filters;
  if (!filters) return null;
  const { buttonRef, open, active, onToggle, panelId } = filters;
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      aria-controls={panelId}
      title="Filters"
      // From lg both pages that filter keep their filters on the page itself.
      className="ph-chrome-button ph-filter-toggle relative grid size-11 shrink-0 place-items-center rounded-xl transition active:scale-[0.96] lg:hidden"
    >
      <SlidersHorizontal aria-hidden="true" />
      <span className="sr-only">Filters</span>
      {active > 0 ? <span className="ph-filter-count">{active}</span> : null}
    </button>
  );
}

function CatalogField({ catalog }: { catalog: CatalogSearch }) {
  const { inputRef, query, onQuery, onKeyDown, field } = catalog;
  // The empty field offers searches to try, until a key says where to go.
  const [trying, setTrying] = useState(false);
  useSlashToFocus(inputRef);
  useEarlyTyping(inputRef, onQuery);
  return (
    <div
      className="ph-bar-search"
      role="search"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setTrying(false);
      }}
    >
      <SearchField
        inputRef={inputRef}
        query={query}
        onClear={() => {
          onQuery("");
          inputRef.current?.focus();
        }}
        input={{
          "aria-label": field?.label ?? "Search boards",
          "aria-controls": field?.listId ?? "board-results",
          "aria-describedby": field?.describedBy,
          maxLength: field?.maxLength ?? maxCatalogQueryLength,
          ...(field ? { placeholder: field.placeholder } : {}),
          value: query,
          onFocus: () => setTrying(true),
          onClick: () => setTrying(true),
          onChange: (event) => onQuery(event.target.value),
          onKeyDown: (event) => {
            if (event.key !== "Tab") setTrying(false);
            if (event.key === "Escape") {
              onQuery("");
              event.currentTarget.blur();
            } else {
              onKeyDown?.(event);
            }
          },
        }}
      />
      {trying && !query && !field ? (
        <TrySearches>
          {trySearches.map((search) => (
            <button
              key={search}
              type="button"
              onClick={() => {
                onQuery(search);
                inputRef.current?.focus();
                setTrying(false);
              }}
            >
              {search}
            </button>
          ))}
        </TrySearches>
      ) : null}
    </div>
  );
}

/** Wide screens only: a phone's catalog keeps these in a row of their own. */
function TrySearches({ children }: { children: ReactNode }) {
  return (
    <div role="group" aria-label="Searches to try" className="ph-jump ph-try surface-panel">
      <span aria-hidden="true">Try</span>
      {children}
    </div>
  );
}

const noBoards: readonly BoardSearchEntry<BoardName>[] = [];
/** Names only: "pico sda" suggests the Pico, as it does in the catalog. */
const boardTokens = (query: string) => tokenizeQuery(pinBoardQuery(query));

/**
 * Board suggestions as links. The names are fetched when the field is first
 * used, so a page never carries the catalog for its header. Without them the
 * form still opens the catalog at that search.
 */
function BoardJump() {
  const [names, setNames] = useState<readonly BoardSearchEntry<BoardName>[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const catalogLinkRef = useRef<HTMLAnchorElement>(null);
  useSlashToFocus(inputRef);

  const { listId, query, setQuery, results, inputProps, optionProps } = useBoardCombobox<BoardName>({
    index: names ?? noBoards,
    limit: 7,
    maxQueryLength: maxCatalogQueryLength,
    tokenize: boardTokens,
    // Enter follows the highlighted link, so a click and a key do one thing.
    onPick: (id) => document.getElementById(`${listId}-${id}`)?.click(),
  });
  const trimmed = query.trim();
  const shown = open && trimmed !== "";

  function wake() {
    setOpen(true);
    if (names) return;
    setFailed(false);
    loadBoardNames().then(setNames, () => setFailed(true));
  }

  useEarlyTyping(inputRef, (text) => {
    setQuery(text);
    wake();
  });

  function leave() {
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
  }

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!formRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  const status = names
    ? results.length
      ? `${results.length} ${results.length === 1 ? "suggestion" : "suggestions"}`
      : `No board is named “${trimmed}”.`
    : failed
      ? "Board suggestions could not load."
      : "Loading boards…";

  return (
    <form
      ref={formRef}
      role="search"
      action="/"
      className="ph-bar-search"
      onSubmit={(event) => {
        if (!trimmed) event.preventDefault();
        else if (catalogLinkRef.current) {
          event.preventDefault();
          catalogLinkRef.current.click();
        }
      }}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <SearchField
        inputRef={inputRef}
        query={query}
        onClear={() => {
          setQuery("");
          inputRef.current?.focus();
        }}
        input={{
          ...inputProps,
          "aria-label": "Find a board",
          "aria-expanded": shown && results.length > 0,
          "aria-activedescendant": shown ? inputProps["aria-activedescendant"] : undefined,
          name: "q",
          onFocus: wake,
          onChange: (event) => {
            inputProps.onChange(event);
            wake();
          },
          onKeyDown: (event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              leave();
            } else if (!shown && event.key !== "Tab") {
              // Closed by a click elsewhere: the arrows bring the list back,
              // and Enter searches the catalog instead of a list out of sight.
              if (event.key.startsWith("Arrow")) setOpen(true);
            } else {
              inputProps.onKeyDown(event);
            }
          },
        }}
      />
      {open && !trimmed ? (
        <TrySearches>
          {trySearches.map((search) => (
            <Link key={search} href={`/?${new URLSearchParams({ q: search })}`} prefetch={false} onClick={leave}>
              {search}
            </Link>
          ))}
        </TrySearches>
      ) : null}
      {shown ? (
        <div className="ph-jump surface-panel">
          <p className={clsx("ph-jump-status", results.length > 0 && "sr-only")} role="status">{status}</p>
          <div id={listId} role="listbox" aria-label="Boards" className="ph-jump-list">
            {results.map((board) => (
              <Link
                key={board.id}
                {...optionProps(board)}
                href={`/boards/${board.id}`}
                prefetch={false}
                tabIndex={-1}
                onClick={leave}
                className="ph-jump-option"
              >
                <span className="ph-jump-name">{board.name}</span>
                <span className="ph-jump-chip">{board.vendor}, {board.processor}</span>
              </Link>
            ))}
          </div>
          <Link
            ref={catalogLinkRef}
            href={`/?${new URLSearchParams({ q: trimmed })}`}
            prefetch={false}
            onClick={leave}
            className="ph-jump-all"
          >
            <Search aria-hidden="true" />
            <span>Search the full catalog for “{trimmed}”</span>
          </Link>
        </div>
      ) : null}
    </form>
  );
}

function SearchField({
  inputRef,
  query,
  onClear,
  input,
}: {
  inputRef: RefObject<HTMLInputElement | null>;
  query: string;
  onClear: () => void;
  input: InputHTMLAttributes<HTMLInputElement>;
}): ReactNode {
  return (
    <label className="ph-search-shell">
      <Search className="ph-search-icon" aria-hidden="true" />
      <input
        ref={inputRef}
        placeholder="Search boards, pins or interfaces…"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        enterKeyHint="search"
        {...input}
        className="ph-search-input"
      />
      {query ? (
        <button type="button" onClick={onClear} aria-label="Clear search" className="ph-search-clear">
          <X aria-hidden="true" />
        </button>
      ) : (
        <kbd className="ph-kbd ph-search-key" aria-hidden="true">/</kbd>
      )}
    </label>
  );
}
