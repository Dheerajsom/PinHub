import type { BoardSummary } from "@/lib/board-summary";

// Free-text search shared by the catalog and the discovery workspace. The
// searchable text for a board never changes, so it is derived once per catalog
// into an index rather than being rebuilt for every board on every keystroke.
//
// Ranking is deliberately layered. A typed board name is almost always someone
// asking for that exact board, so a whole-query name hit outranks any amount of
// incidental token matching: "Raspberry Pi 5" must not be buried under boards
// that merely mention Raspberry Pi in a compatibility note. Below that the
// order follows how specific the field is — name, vendor, spec, interface,
// warning, prose — which is also what the result rows report as the match
// reason.

/** Which field earned a board its place in the results. */
export type BoardMatchField =
  | "name"
  | "vendor"
  | "spec"
  | "interface"
  | "warning"
  | "description";

export const matchFieldLabels: Record<BoardMatchField, string> = {
  name: "name",
  vendor: "vendor",
  spec: "specs",
  interface: "interface",
  warning: "warning",
  description: "description",
};

// A name or spec hit is visible in the row itself (the name, the processor
// line), so a badge saying so is noise. The badge is kept for reasons a reader
// cannot see at a glance: vendor, interface, warning, and description hits.
const selfEvidentMatches: ReadonlySet<BoardMatchField> = new Set(["name", "spec"]);

/** The match reason worth showing on a result row, or null to show none. */
export function shownMatchReason(
  matchedBy: BoardMatchField | null,
): BoardMatchField | null {
  return matchedBy && !selfEvidentMatches.has(matchedBy) ? matchedBy : null;
}

export type BoardSearchMatch = {
  score: number;
  /** Null only for an empty query, where nothing was matched on. */
  matchedBy: BoardMatchField | null;
};

export type BoardSearchEntry<B = BoardSummary> = BoardSearchText & { board: B };

/** What the board's own record states about 5 V on its pins (`statedFiveVoltTolerance`). */
type StatedTolerance = "some" | "not" | null;

/** The searchable text of one board, whatever record it came from. */
export type BoardSearchText = {
  /** Lowercased board name, for substring hits. */
  name: string;
  /** Name reduced to single-spaced words, for whole-query comparisons. */
  normalizedName: string;
  /** Lowercased name split on non-alphanumerics, for word hits. */
  nameWords: string[];
  /** Name with separators removed, plus shorthand spellings ("rpi5"). */
  compactNames: string[];
  /** Per-field haystacks, lowercased, in match-reason order. */
  fields: Record<Exclude<BoardMatchField, "name">, string>;
  /** Everything worth matching, lowercased and joined. */
  text: string;
  fiveVolt: StatedTolerance;
};

// Token scores. A token is scored once, by the strongest field it hits.
const scoreExactNameWord = 140;
const scoreNamePrefix = 100;
const scoreNameSubstring = 60;
const fieldScores: Record<Exclude<BoardMatchField, "name">, number> = {
  vendor: 45,
  spec: 30,
  interface: 25,
  warning: 15,
  description: 10,
};
// A token buried inside a longer word in a supporting field ("pi" inside
// "GPIO") still keeps the board in the results — fuzzy lookups depend on it —
// but it earns almost nothing, so a real word hit anywhere else outranks it.
const looseFieldScore = 4;
// Whole-query bonuses, applied once. They are an order of magnitude above the
// per-token scores so an exact name can never lose to a pile of weak hits.
const bonusExactName = 1000;
const bonusNamePrefix = 500;
const bonusNameSubstring = 200;
// Tie-breaker only: "pi5" matches the Pi 5 and its Plus, Pro, and Ultra
// siblings equally, and the board whose name stops there is the likelier one.
const bonusNameEnding = 1;

const fieldOrder = Object.keys(fieldScores) as Exclude<
  BoardMatchField,
  "name"
>[];

function normalize(value: string): string {
  return canonicalizeUnits(value.toLowerCase())
    .replace(/[^a-z0-9+]+/g, " ")
    .trim();
}

// Board data writes quantities with a space ("5 V tolerant", "3.3 V GPIO") but
// engineers type them glued together ("5V tolerant", "3.3v"). Both the index
// and the query collapse the space so either spelling finds the other.
const spacedUnit = /(\d)\s+(v|mv|ma|mhz|ghz|kb|mb|gb)(?![a-z0-9])/g;

export function canonicalizeUnits(value: string): string {
  return value.replace(spacedUnit, "$1$2");
}

// Part numbers are typed without their separators ("esp32s3", "pi5",
// "picow"), so names are also compared with every separator removed.
function compact(value: string): string {
  return value.replace(/[^a-z0-9]+/g, "");
}

// Shorthand engineers use for a name prefix. Kept to spellings that are
// unambiguous across the whole catalog; this is not a general synonym list.
const namePrefixShorthand: ReadonlyArray<readonly [string, string]> = [
  ["raspberry pi ", "rpi"],
];

function compactNameVariants(name: string): string[] {
  const variants = [compact(name)];
  for (const [prefix, shorthand] of namePrefixShorthand) {
    if (name.startsWith(prefix)) {
      variants.push(shorthand + compact(name.slice(prefix.length)));
    }
  }
  return variants;
}

// Compact comparison needs enough characters to mean something; "a1" would
// otherwise match half the catalog's names by accident.
const minCompactTokenLength = 3;

export function createBoardSearchIndex(
  catalog: readonly BoardSummary[],
): BoardSearchEntry[] {
  return catalog.map((board) => {
    const fields = {
      vendor: vendorText(board.vendor, board.family),
      spec: [
        board.processor,
        board.category,
        board.logicLevel,
        board.formFactor,
        ...board.tags,
      ]
        .join(" ")
        .toLowerCase(),
      interface: [
        ...board.interfaces,
        ...board.discovery.connectorEcosystems,
        ...board.discovery.wireless,
      ]
        .join(" ")
        .toLowerCase(),
      warning: board.warningSearchText.toLowerCase(),
      description: board.description.toLowerCase(),
    };

    const fiveVolt = board.fiveVoltLimits ? "some" : board.discovery.fiveVoltTolerance === "No" ? "not" : null;
    return { board, ...searchText(board.name, fields, fiveVolt) };
  });
}

function searchText(
  boardName: string,
  rawFields: BoardSearchText["fields"],
  fiveVolt: StatedTolerance = null,
): BoardSearchText {
  const name = canonicalizeUnits(boardName.toLowerCase());
  const fields = { ...rawFields };
  for (const field of Object.keys(fields) as (keyof typeof fields)[]) {
    fields[field] = canonicalizeUnits(fields[field]);
  }
  return {
    name,
    normalizedName: normalize(boardName),
    nameWords: name.split(/[^a-z0-9+]+/).filter(Boolean),
    compactNames: compactNameVariants(name),
    fields,
    text: [name, ...Object.values(fields)].join(" "),
    fiveVolt,
  };
}

/** The vendor field, with the shorthand people type for that vendor. */
function vendorText(vendor: string, family = ""): string {
  return [
    vendor,
    family,
    ...namePrefixShorthand
      .filter(([prefix]) => `${vendor.toLowerCase()} `.startsWith(prefix))
      .map(([, shorthand]) => shorthand),
  ]
    .join(" ")
    .toLowerCase();
}

/**
 * The header's index: boards by what they are called, who makes them, and the
 * chip they carry. Interfaces and prose stay out on purpose. Enter opens the
 * first suggestion, and "i2c" must not open whichever board sorts first; a
 * query like that goes to the catalog, which searches everything.
 */
export function createBoardNameIndex<
  B extends { name: string; vendor: string; processor: string },
>(boards: readonly B[]): BoardSearchEntry<B>[] {
  return boards.map((board) => ({
    board,
    ...searchText(board.name, {
      vendor: vendorText(board.vendor),
      spec: board.processor.toLowerCase(),
      interface: "",
      warning: "",
      description: "",
    }),
  }));
}

// Matching cost is linear in tokens × boards, and the query is re-scored on
// every keystroke. A hand-typed lookup is a handful of words; a pasted wall of
// text is not a lookup at all, and left unbounded it turns each keystroke into
// a long task (measured: 2,000 matching tokens took ~14 ms per pass over the
// catalog on a desktop, several times that on a phone). Both limits sit far
// above any real query, so ranking for real input is unchanged.
const maxQueryLength = 256;
const maxQueryTokens = 32;

export function tokenizeQuery(query: string): string[] {
  return canonicalizeUnits(query.slice(0, maxQueryLength).trim().toLowerCase())
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, maxQueryTokens);
}

// "5V tolerant" is a claim about a board, not two words to find: matched apart,
// they also find "not 5 V tolerant". Every spelling is read here, in any order
// and while the last word is still being typed.
const fiveVolts = /^5(?:\.0)?(?:v|volts?)$/;
const tolerantWord = /^tol(?:e(?:r(?:a(?:n(?:t|c(?:e)?)?)?)?)?)?$/;
const denial = /^(?:not|non|no|never|isn['’]?t|without)$/;

/**
 * Takes a 5 V tolerance claim out of a query. `asks` is which stated answer the
 * reader wants, or null when the query makes no such claim; `rest` is the words
 * to match as usual ("esp32 5V tolerant" is still about ESP32 boards).
 */
export function readToleranceQuery(tokens: readonly string[]): { asks: StatedTolerance; rest: readonly string[] } {
  // "5v-tolerant" and "non-5v-tolerant" are one token; "5 volt" is two.
  const words = tokens.flatMap((token) => (/5(?:\.0)?v/.test(token) && /tol/.test(token) ? token.split(/[-/]+|(?<=5v)(?=tol)/) : token));
  for (let index = 0; index < words.length - 1; index += 1) {
    if (words[index] === "5" && /^volts?$/.test(words[index + 1])) words.splice(index, 2, "5v");
  }
  if (!words.some((word) => fiveVolts.test(word)) || !words.some((word) => tolerantWord.test(word))) {
    return { asks: null, rest: tokens };
  }
  return {
    asks: words.some((word) => denial.test(word)) ? "not" : "some",
    rest: words.filter((word) => word && !fiveVolts.test(word) && !tolerantWord.test(word) && !denial.test(word)),
  };
}

/** True when a query asks for boards that tolerate 5 V, whose limits a result must show. */
export function asksForFiveVoltTolerance(query: string): boolean {
  return readToleranceQuery(tokenizeQuery(query)).asks === "some";
}

// True when the token starts a word in the haystack, without allocating a
// regular expression for every token/board pair on every keystroke.
function hasWordPrefix(haystack: string, token: string): boolean {
  for (
    let index = haystack.indexOf(token);
    index !== -1;
    index = haystack.indexOf(token, index + 1)
  ) {
    if (index === 0 || !/[a-z0-9+]/.test(haystack[index - 1])) return true;
  }
  return false;
}

// The strongest field a single token hits, with the score it earns there.
function scoreToken(
  entry: BoardSearchText,
  token: string,
): BoardSearchMatch | null {
  if (entry.nameWords.includes(token)) {
    return { score: scoreExactNameWord, matchedBy: "name" };
  }
  if (entry.nameWords.some((word) => word.startsWith(token))) {
    return { score: scoreNamePrefix, matchedBy: "name" };
  }
  if (entry.name.includes(token)) {
    return { score: scoreNameSubstring, matchedBy: "name" };
  }
  // Part numbers typed without (or with different) separators: "esp32s3",
  // "picow", "esp32-s3", and shorthand such as "rpi5". A compact hit is as
  // strong as a name prefix, since the token spells out part of the name.
  const compactToken = compact(token);
  if (
    compactToken.length >= minCompactTokenLength &&
    entry.compactNames.some((name) => name.includes(compactToken))
  ) {
    return { score: scoreNamePrefix, matchedBy: "name" };
  }
  for (const field of fieldOrder) {
    if (hasWordPrefix(entry.fields[field], token)) {
      return { score: fieldScores[field], matchedBy: field };
    }
  }
  for (const field of fieldOrder) {
    if (entry.fields[field].includes(token)) {
      return { score: looseFieldScore, matchedBy: field };
    }
  }
  return null;
}

// Glued shorthand such as "nano33" names a board as letters then a number.
// When the whole token finds nothing, retry it as its letter and digit runs.
// Every run must hit the board name (or its vendor), and at least one must hit
// the name itself, so this widens recall for model shorthand without letting a
// stray digit match specs or prose. The weakest run sets the score.
function scoreSplitToken(
  entry: BoardSearchText,
  token: string,
): BoardSearchMatch | null {
  // Exactly one letter run and one number run ("nano33", "rpi5"). Longer
  // part numbers such as "esp32s3" are handled by the compact name match;
  // splitting them would let single letters match almost any name.
  const parts = token.match(/^([a-z]{2,})([0-9]+)$/)?.slice(1);
  if (!parts) return null;
  let weakest = Number.POSITIVE_INFINITY;
  let nameHit = false;
  for (const part of parts) {
    const hit = scoreToken(entry, part);
    if (!hit || (hit.matchedBy !== "name" && hit.matchedBy !== "vendor")) {
      return null;
    }
    if (hit.matchedBy === "name") nameHit = true;
    weakest = Math.min(weakest, hit.score);
  }
  return nameHit ? { score: weakest, matchedBy: "name" } : null;
}

/**
 * Ranks one board against pre-tokenized query terms, reporting the field that
 * earned it the most. Every token must appear somewhere or the board is
 * excluded (null); the whole query matching the board name outranks everything
 * else, then name words, vendor, specs, interfaces, warnings, and prose. An
 * empty query matches every board equally so ordering falls to the sort key. A
 * 5 V tolerance claim matches only boards whose record states that answer.
 */
export function matchBoardSearchEntry(
  entry: BoardSearchText,
  queryTokens: readonly string[],
): BoardSearchMatch | null {
  if (!queryTokens.length) return { score: 1, matchedBy: null };

  const { asks, rest: tokens } = readToleranceQuery(queryTokens);
  if (asks && entry.fiveVolt !== asks) return null;

  let total = asks ? fieldScores.spec : 0;
  let best: BoardSearchMatch | null = asks ? { score: fieldScores.spec, matchedBy: "spec" } : null;
  for (const token of tokens) {
    const hit = scoreToken(entry, token) ?? scoreSplitToken(entry, token);
    if (!hit) return null;
    total += hit.score;
    if (!best || hit.score > best.score) best = hit;
  }

  if (!tokens.length) return { score: total, matchedBy: best?.matchedBy ?? null };
  const query = normalize(tokens.join(" "));
  if (
    query === entry.normalizedName ||
    entry.compactNames.includes(compact(query))
  ) {
    total += bonusExactName;
  } else if (entry.normalizedName.startsWith(query)) {
    total += bonusNamePrefix;
  } else if (tokens.length > 1 && entry.normalizedName.includes(query)) {
    total += bonusNameSubstring;
  }
  if (/\d$/.test(query) && compact(entry.normalizedName).endsWith(compact(query))) {
    total += bonusNameEnding;
  }

  return { score: total, matchedBy: best?.matchedBy ?? null };
}

/** Score-only view of {@link matchBoardSearchEntry}; 0 means excluded. */
export function scoreBoardSearchEntry(
  entry: BoardSearchText,
  tokens: readonly string[],
): number {
  return matchBoardSearchEntry(entry, tokens)?.score ?? 0;
}
