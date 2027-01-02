"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, CircuitBoard, X } from "lucide-react";
import { clsx } from "clsx";
import { formatPrice, hasRecentStockCheck, priceFreshness } from "@/lib/board-prices";
import { defaultPriceFilters, filterPrices, maxPriceQueryLength, type PriceListing } from "@/lib/price-filters";
import { VendorLogo } from "@/components/VendorLogo";
import { CatalogSearchContext } from "@/components/header/catalog-search";
import { revealBelowHeader } from "@/components/catalog/reveal-below-header";
import { usePriceUrlState } from "@/components/usePriceUrlState";
import { useLivePrices } from "@/components/useLivePrices";
import { PriceCheckTime } from "@/components/PriceCheckTime";
import { PriceStockStatus } from "@/components/PriceStockStatus";

const categories = [{ value: "all", label: "All boards" }, { value: "Microcontroller", label: "Microcontrollers" }, { value: "SBC", label: "SBCs" }];

export function PricesApp({ listings: initialListings, now, initialSource = "fallback", header }: {
  listings: PriceListing[];
  now: number;
  initialSource?: "shared" | "fallback";
  /** `SiteHeader`, rendered by the page on the server. Its search is this list's. */
  header?: ReactNode;
}) {
  const feed = useLivePrices();
  const source = feed.source === "loading" ? initialSource : feed.source;
  const listings = initialListings.map((listing) => {
    const updated = feed.prices?.find((price) => price.id === listing.id);
    return updated && Date.parse(updated.checkedAt) >= Date.parse(listing.checkedAt) ? { ...listing, ...updated } : listing;
  });
  const [filters, update] = usePriceUrlState();
  const [clock, setClock] = useState(now);
  const notesRef = useRef<HTMLDetailsElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLElement>(null);

  // The notes link, and a shared #price-notes URL, should land on the notes
  // themselves, not on a closed disclosure.
  useEffect(() => {
    const openNotes = () => {
      if (window.location.hash === "#price-notes" && notesRef.current) notesRef.current.open = true;
    };
    openNotes();
    window.addEventListener("hashchange", openNotes);
    return () => window.removeEventListener("hashchange", openNotes);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const matches = filterPrices(listings, filters, clock);
  const selectedBoard = listings.find((item) => item.boardId === filters.board);
  const filtered = Boolean(filters.query || filters.board || filters.category !== "all" || filters.inStock);
  const olderCount = listings.filter((item) => priceFreshness(item, clock) !== "fresh").length;

  const query = filters.query.trim();
  const search = {
    query: filters.query,
    onQuery: (next: string) => {
      update({ query: next.slice(0, maxPriceQueryLength) }, true);
      // The search is in reach from anywhere in the list, and the matches start
      // at the top of it.
      window.requestAnimationFrame(() => revealBelowHeader(listRef.current, "instant"));
    },
    inputRef: searchRef,
    field: {
      label: "Search board prices",
      placeholder: selectedBoard ? `Search within ${selectedBoard.name}…` : "Search prices by board, variant or store…",
      listId: "price-results",
      maxLength: maxPriceQueryLength,
      describedBy: filters.board ? "price-search-scope" : undefined,
    },
  };

  return (
    <>
    <CatalogSearchContext value={search}>{header}</CatalogSearchContext>
    <div className="mx-auto max-w-[1560px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <h1 className="brand-title text-2xl leading-tight text-white sm:text-3xl">Prices &amp; availability</h1>
        <div className="ph-price-rule pl-3 text-xs leading-5 text-zinc-400">
          <div className="font-medium text-zinc-200">US stores · USD · one board · shipping and tax excluded</div>
          <a href="#price-notes" onClick={() => { if (notesRef.current) notesRef.current.open = true; }} className="ph-price-ink inline-flex min-h-11 items-center underline underline-offset-4">{source === "shared" ? "Hourly checks · page updates automatically" : "Reference prices · updates unavailable"}</a>
        </div>
      </div>

      <section aria-label="Filter board prices" className="price-filters">
          <div className="price-filter-category flex flex-wrap gap-1" role="group" aria-label="Board category">
            {categories.map(({ value, label }) => <button key={value} type="button" aria-pressed={filters.category === value} onClick={() => update({ category: value })}
              className={clsx("min-h-11 rounded-lg border px-2 text-xs font-medium transition sm:px-3", filters.category === value ? "border-transparent bg-cyan-300/10 text-cyan-100" : "border-transparent text-zinc-400 hover:bg-white/[0.05] hover:text-white")}>{label}</button>)}
          </div>
          <label className="price-filter-stock flex min-h-11 cursor-pointer items-center gap-2 text-xs text-zinc-300">
            <input type="checkbox" checked={filters.inStock} onChange={(event) => update({ inStock: event.target.checked })} className="size-4 shrink-0 accent-cyan-300" /> In stock at recent check
          </label>
          <label className="price-filter-sort flex min-h-11 min-w-0 items-center text-xs text-zinc-400">
            <span className="sr-only">Sort by</span>
            <select value={filters.sort} onChange={(event) => update({ sort: event.target.value })} className="surface-well min-h-11 min-w-0 w-full rounded-lg px-2 text-base text-zinc-200 sm:px-3 sm:text-sm">
              <option value="featured">Featured</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Board name</option>
            </select>
          </label>
      </section>

      {filters.board ? <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
        <button type="button" onClick={() => update({ board: "" })} aria-label={`Remove board filter: ${selectedBoard?.name ?? filters.board}`} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg border border-transparent bg-cyan-300/10 px-3 text-cyan-100">
          <span className="min-w-0 break-words">Board: {selectedBoard?.name ?? filters.board}</span><X className="size-3.5 shrink-0" aria-hidden="true" />
        </button>
        <span id="price-search-scope" className="text-zinc-400">Search is limited to this board. Remove the filter to search all boards.</span>
      </div> : null}
      <p role="status" aria-live="polite" className="sr-only">{matches.length} of {listings.length} listings{selectedBoard ? ` · ${selectedBoard.name}` : ""}</p>
      {filtered && matches.length ? <div className="flex justify-end py-1.5 text-xs">
        <button type="button" onClick={() => update(defaultPriceFilters)} className="inline-flex min-h-11 items-center gap-1.5 text-cyan-200 hover:text-white"><X className="size-3.5" aria-hidden="true" /> Show all boards</button>
      </div> : <div className="h-4" aria-hidden="true" />}
      {olderCount > 0 ? <p className="mb-4 rounded-lg border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-100">{olderCount} {olderCount === 1 ? "listing has" : "listings have"} an older check. These prices remain available for reference; confirm price and stock with the retailer.</p> : null}
      {filters.inStock ? <p className="mb-3 text-xs text-zinc-400">Showing listings checked in stock less than two hours ago. Current availability can change.</p> : null}

      <section ref={listRef} id="price-results" aria-label="Board price listings" className="surface-panel overflow-hidden rounded-xl">
        <div aria-hidden="true" className="price-grid hidden border-b border-white/10 px-5 py-3 text-[13px] font-semibold text-zinc-400 lg:grid">
          <span>Board / exact variant</span><span>Listed price</span><span>Seller / availability</span><span>Last checked</span><span>Explore</span>
        </div>
        {matches.length ? <ul className="divide-y divide-white/10">
          {matches.map((listing) => <PriceRow key={listing.id} listing={listing} now={clock} />)}
        </ul> : <div className="px-4 py-12 text-center">
          <h2 className="text-lg font-semibold text-white">No matching listings</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-zinc-400">Prices cover a selection of the PinHub catalog. Try another name, clear the filters, or look for its pin map instead.</p>
          {query ? <Link href={`/?${new URLSearchParams({ q: query })}`} prefetch={false} className="mt-5 mr-2 inline-flex min-h-11 max-w-full items-center gap-2 rounded-lg px-4 text-sm font-medium text-cyan-200 hover:text-white"><CircuitBoard className="size-4 shrink-0" aria-hidden="true" /> <span className="min-w-0 [overflow-wrap:anywhere]">Search pin maps for “{query}”</span></Link> : null}
          <button type="button" onClick={() => update(defaultPriceFilters)} className="mt-5 min-h-11 rounded-lg border border-transparent bg-cyan-300/10 px-4 text-sm text-cyan-100">Show all boards</button>
        </div>}
      </section>

      <details ref={notesRef} id="price-notes" className="surface-panel mt-5 rounded-xl px-4 sm:px-5">
        <summary className="cursor-pointer py-4 text-sm font-medium text-zinc-200">How to read these prices</summary>
        <div className="grid gap-4 border-t border-white/10 py-4 text-sm leading-6 text-zinc-400 md:grid-cols-3">
          <p><strong className="font-medium text-zinc-200">Automatic checks.</strong> Retailer checks are scheduled hourly; this page retrieves updates every minute while visible. Schedules can be delayed. Failed checks keep the previous price and date. After three hours prices say “Older check”, and after 24 hours “Needs new check”. Stock checks expire after two hours.</p>
          <p><strong className="font-medium text-zinc-200">The exact board matters.</strong> Prices apply to the named variant at quantity one. Memory, headers, and bundles can change the cost. Shipping, taxes, and import charges are extra.</p>
          <p><strong className="font-medium text-zinc-200">Confirm before buying.</strong> These are selected US listings, not a lowest-price guarantee. The retailer sets the final price and availability. PinHub does not sell boards.</p>
        </div>
      </details>
      <p className="mt-4 text-xs leading-5 text-zinc-400">Need a board that isn’t listed? <Link href="/" className="inline-flex min-h-11 items-center text-cyan-200 underline underline-offset-4">Explore the full pinout catalog</Link>.</p>
    </div>
    </>
  );
}

function PriceRow({ listing, now }: { listing: PriceListing; now: number }) {
  const freshness = priceFreshness(listing, now);
  const recentStock = hasRecentStockCheck(listing, now);
  return (
    <li id={listing.id} className="price-grid grid gap-x-4 gap-y-4 px-4 py-3 transition sm:px-5">
      <div className="price-board min-w-0">
        <div className="flex items-center gap-2 text-xs text-zinc-400"><VendorLogo vendor={listing.vendor} size={16} />{listing.vendor} / {listing.category === "SBC" ? "SBC" : "MCU"}</div>
        <h2><Link href={`/boards/${listing.boardId}`} className="inline-flex min-h-11 items-center text-base font-semibold leading-6 text-white hover:text-cyan-200">{listing.name}</Link></h2>
        <p className="text-xs leading-5 text-zinc-400">{listing.variant}</p>
      </div>
      <div className="price-amount ph-price-rule min-w-0 pl-3">
        <div className="text-xs text-zinc-400">{freshness === "fresh" ? "Listed price" : "Reference price"}</div>
        <div className="mt-1 ph-price-ink font-mono text-2xl font-medium tabular-nums tracking-tight">{formatPrice(listing)}</div>
        {listing.stock === "out-of-stock" && recentStock ? <div className="mt-1 text-[11px] text-zinc-400">Unavailable at check</div> : null}
      </div>
      <div className="price-seller min-w-0 text-xs leading-5">
        <div className="font-semibold text-zinc-200">{listing.retailer} <span className="font-normal text-zinc-400">/ {listing.sellerType}</span></div>
        <div className="mt-1"><PriceStockStatus price={listing} now={now} /></div>
        <div className="mt-1 font-mono text-[11px] text-zinc-400">SKU {listing.sku}</div>
      </div>
      <div className="price-checked text-xs leading-5 text-zinc-400">
        <span className="mr-1 lg:hidden">Checked</span><PriceCheckTime checkedAt={listing.checkedAt} showAgeWarning={false} />
        <div className={clsx("text-[11px]", freshness !== "fresh" ? "text-amber-200" : "text-zinc-400")}>{freshness === "stale" ? "Needs new check" : freshness === "aging" ? "Older check" : "Recent check"}</div>
      </div>
      <div className="price-actions flex gap-2 lg:flex-col">
        <a href={listing.url} target="_blank" rel="noopener noreferrer" aria-label={`View ${listing.name} at ${listing.retailer} (opens in a new tab)`}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 ph-price-button rounded-lg px-3 text-xs font-medium transition">View store <ArrowUpRight className="size-3.5" aria-hidden="true" /></a>
        <Link href={`/boards/${listing.boardId}#pins`} aria-label={`Pin map for ${listing.name}`} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs text-cyan-200 transition hover:bg-white/[0.05]"><CircuitBoard className="size-3.5" aria-hidden="true" /> Pin map</Link>
      </div>
    </li>
  );
}
