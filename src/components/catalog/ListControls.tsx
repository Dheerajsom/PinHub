"use client";

import { Star } from "lucide-react";
import { SortMenu, sortOptionsFor } from "@/components/catalog/SortMenu";
import type { CatalogSort } from "@/lib/catalog-state";

/** Favorites and the sort, on the row above a board list. */
export function ListControls({
  favoritesOnly,
  favoriteCount,
  onFavorites,
  sort,
  sorts,
  hasQuery,
  onSort,
}: {
  favoritesOnly: boolean;
  favoriteCount: number;
  onFavorites: () => void;
  sort: CatalogSort;
  sorts: readonly CatalogSort[];
  hasQuery: boolean;
  onSort: (sort: CatalogSort) => void;
}) {
  return (
    <div className="ph-list-controls">
      <button type="button" onClick={onFavorites} aria-pressed={favoritesOnly} className="ph-favorites">
        <Star className="fav-star" aria-hidden="true" />
        Favorites
        {favoriteCount > 0 ? <span className="ph-favorites-count">{favoriteCount}</span> : null}
      </button>
      <SortMenu value={sort} options={sortOptionsFor(sorts, hasQuery)} onChange={onSort} align="end" />
    </div>
  );
}
