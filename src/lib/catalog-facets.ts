import type { BoardSummary } from "@/lib/board-summary";
import { matchBoardSearchEntry, tokenizeQuery, type BoardSearchEntry } from "@/lib/board-search";
import { matchesCatalogFilters, type CatalogFilterKey, type CatalogState } from "@/lib/catalog-state";
import { pinBoardQuery } from "@/lib/pin-match";

type TriStateKey = "wirelessCapability" | "officialDocumentation";
type FacetKey = CatalogFilterKey | TriStateKey;

const valuesOf: Record<CatalogFilterKey, (board: BoardSummary) => readonly string[]> = {
  category: (board) => [board.category],
  vendor: (board) => [board.vendor],
  family: (board) => [board.family],
  platform: (board) => [board.discovery.computeClass],
  interface: (board) => board.interfaces,
  logic: (board) => [board.discovery.logicProfile],
  power: (board) => board.discovery.powerInputs,
  form: (board) => [board.discovery.formFactorProfile],
  wireless: (board) => board.discovery.wireless,
  connector: (board) => board.discovery.connectorEcosystems,
};

export type FacetCounts = {
  /** Boards listed with this facet cleared, whatever else is in effect. */
  total: number;
  /** Boards listed after choosing this value. */
  of: (value: string) => number;
};

/**
 * How many boards each option of a facet would list, given the search and every
 * other filter in effect: choosing "FPGA 2" lists two boards. The facet's own
 * value is left out, because choosing another one replaces it.
 *
 * `answered` is a search answered elsewhere (a pin search): the ids it found, in
 * place of matching the query's words here.
 */
export function createFacetCounter(
  entries: readonly BoardSearchEntry[],
  state: CatalogState,
  favorites: ReadonlySet<string>,
  answered: Pick<ReadonlyMap<string, unknown>, "has"> | null = null,
): (key: FacetKey) => FacetCounts {
  const tokens = tokenizeQuery(pinBoardQuery(state.query));
  const found = entries
    .filter((entry) => (answered ? answered.has(entry.board.id) : matchBoardSearchEntry(entry, tokens)))
    .map((entry) => entry.board);
  const listed = (patch: Partial<CatalogState>) =>
    found.filter((board) => matchesCatalogFilters(board, { ...state, ...patch }, favorites));

  return (key) => {
    if (key === "wirelessCapability" || key === "officialDocumentation") {
      return {
        total: listed({ [key]: "any" }).length,
        of: (value) => listed({ [key]: value as CatalogState[TriStateKey] }).length,
      };
    }
    const base = listed({ [key]: [] });
    const counts = new Map<string, number>();
    for (const board of base) {
      for (const value of new Set(valuesOf[key](board))) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    return { total: base.length, of: (value) => counts.get(value) ?? 0 };
  };
}
