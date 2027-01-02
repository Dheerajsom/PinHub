"use client";

import { useMemo } from "react";
import type { BoardSearchEntry } from "@/lib/board-search";
import { isPinLikeQuery } from "@/lib/pin-match";
import { searchPins, type PinSearchBoard } from "@/lib/pin-lookup";
import { usePinIndex } from "@/components/catalog/usePinIndex";

export type PinSearch = {
  /**
   * "off": not a pin search. "matched": `boards` answers it, and the list shows
   * those boards. Otherwise the list shows what the board part of the search
   * finds, and the answer says why.
   */
  status: "off" | "loading" | "failed" | "none" | "matched";
  /** Every board that answers the search, best first; null unless matched. */
  boards: ReadonlyMap<string, PinSearchBoard> | null;
  retry: () => void;
};

/** Answers a pin search over the whole catalog, for the list and its counts alike. */
export function usePinSearch(query: string, entries: readonly BoardSearchEntry[]): PinSearch {
  const enabled = isPinLikeQuery(query);
  const { index, failed, retry } = usePinIndex(enabled);
  const boards = useMemo(
    () => (enabled && index ? searchPins(query, entries, index) : null),
    [enabled, entries, index, query],
  );
  const status = !enabled ? "off" : failed ? "failed" : !boards ? "loading" : boards.size ? "matched" : "none";
  return useMemo(
    () => ({ status, boards: status === "matched" ? boards : null, retry }),
    [boards, retry, status],
  );
}
