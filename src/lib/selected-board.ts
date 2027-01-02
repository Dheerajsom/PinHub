import { isBoardId } from "@/lib/board-id";

/** The homepage's selected board in the URL, so Back and reload bring it back. */
export const selectedBoardParam = "board";

/** The board a URL selects, or null for none, several, or one the catalog lacks. */
export function parseSelectedBoard(params: URLSearchParams, known: ReadonlySet<string>): string | null {
  const values = params.getAll(selectedBoardParam);
  const [id] = values;
  return values.length === 1 && isBoardId(id) && known.has(id) ? id : null;
}

export function selectedBoardSearch(id: string | null): string {
  return id !== null && isBoardId(id) ? new URLSearchParams({ [selectedBoardParam]: id }).toString() : "";
}
