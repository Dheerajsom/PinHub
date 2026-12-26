import { isBoardId } from "@/lib/board-id";
import { createBoardNameIndex, type BoardSearchEntry } from "@/lib/board-search";
import { readBoundedJson } from "@/lib/bounded-read";

/** What a header suggestion shows, and all it needs to open the board. */
export type BoardName = { id: string; name: string; vendor: string; processor: string };

/** About 85 KB today (10 KB compressed); the cap leaves room to grow. */
export const maxBoardIndexBytes = 500_000;
export const maxBoardIndexEntries = 5_000;
export const boardIndexTimeoutMs = 15_000;
const maxTextLength = 200;

function isText(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= maxTextLength;
}

/** Keeps the well-formed boards of an index payload and drops the rest. */
export function parseBoardNames(payload: unknown): BoardName[] {
  const boards = (payload as { boards?: unknown } | null)?.boards;
  if (!Array.isArray(boards)) throw new Error("Invalid board index");
  return boards.slice(0, maxBoardIndexEntries).flatMap((item) => {
    const { id, name, vendor, processor } = (item ?? {}) as Record<string, unknown>;
    return isBoardId(id) && isText(name) && isText(vendor) && isText(processor)
      ? [{ id, name, vendor, processor }]
      : [];
  });
}

let cached: Promise<BoardSearchEntry<BoardName>[]> | null = null;

/**
 * The header's search index, fetched the first time someone uses the search
 * and kept for the visit. No page carries the catalog just to have a header.
 * A failure clears the cache, so the next use tries again.
 */
export function loadBoardNames(
  fetcher: typeof fetch = (input, init) => fetch(input, init),
): Promise<BoardSearchEntry<BoardName>[]> {
  cached ??= fetcher("/api/boards", { signal: AbortSignal.timeout(boardIndexTimeoutMs) })
    .then(async (response) => {
      if (!response.ok) throw new Error("Board index unavailable");
      return createBoardNameIndex(
        parseBoardNames(await readBoundedJson(response, maxBoardIndexBytes, "Board index too large")),
      );
    })
    .catch((error) => {
      cached = null;
      throw error;
    });
  return cached;
}

/** Test hook: forget the visit's index. */
export function resetBoardNamesCache() {
  cached = null;
}
