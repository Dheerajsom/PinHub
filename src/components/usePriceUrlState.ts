"use client";

import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";
import { parsePriceFilters, pricesUrl, type PriceFilters } from "@/lib/price-filters";
import { currentSearch, pushUrl, replaceUrlSoon } from "@/lib/url-writer";

const changed = "pinhub:price-filters";
function subscribe(callback: () => void) {
  window.addEventListener("popstate", callback);
  window.addEventListener(changed, callback);
  return () => {
    window.removeEventListener("popstate", callback);
    window.removeEventListener(changed, callback);
  };
}

/** Synchronous URL store: controls never wait for a Next router transition,
 * nor for the pause that delays the address bar while someone types.
 * useSearchParams also causes a new snapshot on Next Link navigation; the
 * server snapshot keeps the initial render identical during hydration.
 */
export function usePriceUrlState() {
  const params = useSearchParams();
  const serverSearch = params.size ? `?${params}` : "";
  const search = useSyncExternalStore(subscribe, currentSearch, () => serverSearch);
  const filters = parsePriceFilters(new URLSearchParams(search));

  function update(patch: Partial<PriceFilters>, replace = false) {
    const current = parsePriceFilters(new URLSearchParams(currentSearch()));
    const url = pricesUrl({ ...current, ...patch });
    if (replace) replaceUrlSoon(url);
    else pushUrl(url);
    window.dispatchEvent(new Event(changed));
  }
  return [filters, update] as const;
}
