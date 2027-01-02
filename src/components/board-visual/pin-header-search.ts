import type { PinAnchor } from "@/lib/board-visual-geometry";

// Header names as boards print them: J3, P8, CN10, JP2, CON1, H7.
const headerName = /^(?:j|p|cn|jp|con|h)\d+$/;
const headerRange = /\b(j|p|cn|jp|con|h)(\d+)\s*[-–]\s*\1(\d+)\b/gi;

/** Whole words, so "J1" is not found in "J10" or "P1" in "GP16". "P8_12" has the word "P8". */
const wordsIn = (text: string) => text.toLowerCase().split(/[^a-z0-9]+/);

/** The headers a connector's text names. "J1-J4" names all four. */
function namedHeaders(connector: string): Set<string> {
  const names = new Set(wordsIn(connector).filter((word) => headerName.test(word)));
  for (const [, prefix, first, last] of connector.matchAll(headerRange)) {
    // The cap only guards against a typo in the text; no board has 40 headers.
    for (let number = Number(first); number <= Math.min(Number(last), Number(first) + 40); number += 1) {
      names.add(`${prefix.toLowerCase()}${number}`);
    }
  }
  return names;
}

export type HeaderSearch = {
  matches: PinAnchor[];
  /** The board has this header, but PinHub does not record which pins are on it. */
  unrecorded: boolean;
};

/**
 * A search for one of the board's headers by name, or null when the query is
 * anything else. The pins recorded on that header match, with any pin named
 * after it ("P1.03" is on port P1). When nothing records the header, every pin
 * matches: naming none of them would read as "no such header".
 */
export function searchHeader(
  anchors: PinAnchor[],
  query: string,
  connector: string,
): HeaderSearch | null {
  const header = query.trim().toLowerCase();
  if (!headerName.test(header)) return null;
  const named = namedHeaders(connector);
  const recorded = anchors.some(({ group }) => wordsIn(group ?? "").includes(header));
  if (!recorded && !named.has(header)) return null;

  const matches = anchors.filter(({ group, pin }) =>
    wordsIn([group ?? "", pin.label, ...(pin.aliases ?? [])].join(" ")).includes(header),
  );
  return {
    matches: matches.length ? matches : anchors,
    // A connector that is one header needs no record: every pin is on it.
    unrecorded: !recorded && named.size > 1,
  };
}
