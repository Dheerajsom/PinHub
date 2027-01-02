import {
  claimsTolerance,
  isDenial,
  matchBoardSearchEntry,
  statesWord,
  tokenizeQuery,
  type BoardSearchEntry,
  type BoardSearchText,
} from "@/lib/board-search";
import { pinBoardQuery } from "@/lib/pin-match";

// Reads a typed search against the boards it will be asked of. What a single
// word means is settled in `board-search.ts`; what needs the whole index is here:
// whether "no X" names something the boards record, and whether a word no board
// matches is a slip for one that they do.

const article = /^(?:an?|any|onboard|built-in)$/;
const joiner = /^(?:or|nor)$/;
// One board tagged "secure boot" does not make "no boot" a feature to leave out.
const minStatingBoards = 2;

function statedByAtLeast(count: number, entries: readonly BoardSearchText[], word: string): boolean {
  let left = count;
  return entries.some((entry) => statesWord(entry, word) && (left -= 1) === 0);
}

/**
 * Turns "no wifi", "without wifi", "non-wifi", and "not wifi" into "-wifi", which
 * leaves out the boards that state it. Only for what boards state: "not
 * recommended" is a phrase to find, and "not 5V tolerant" is a claim of its own.
 */
export function excludeWords(tokens: readonly string[], entries: readonly BoardSearchText[]): string[] {
  const words = tokens.flatMap((token) => {
    const [, glued] = /^(?:no|non)-(.+)$/.exec(token) ?? [];
    return glued && !claimsTolerance(glued) ? ["no", glued] : [token];
  });
  const stated = (word: string | undefined) =>
    word !== undefined && word.length >= 3 && /^[a-z]/.test(word) && !claimsTolerance(word) && statedByAtLeast(minStatingBoards, entries, word);
  const result: string[] = [];
  for (let index = 0; index < words.length; index += 1) {
    if (isDenial(words[index])) {
      let next = index + 1;
      while (next < words.length && article.test(words[next])) next += 1;
      if (stated(words[next])) {
        result.push(`-${words[next]}`);
        // "no wifi or bluetooth" leaves out both.
        while (joiner.test(words[next + 1] ?? "") && stated(words[next + 2])) {
          next += 2;
          result.push(`-${words[next]}`);
        }
        index = next;
        continue;
      }
    }
    result.push(words[index]);
  }
  return result;
}

/** The words a board list matches: the board part of a pin search, read against its index. */
export function searchTokens(query: string, entries: readonly BoardSearchText[]): string[] {
  return excludeWords(tokenizeQuery(pinBoardQuery(query)), entries);
}

export type Respelled = {
  /** The search as it is answered. */
  query: string;
  changes: { typed: string; read: string }[];
};

const minWordLength = 5;
const vocabularies = new WeakMap<object, ReadonlyMap<string, number>>();

/** Words boards go by, with how many boards use each. No prose, no part numbers. */
function vocabulary(entries: readonly BoardSearchEntry[]): ReadonlyMap<string, number> {
  const known = vocabularies.get(entries);
  if (known) return known;
  const counts = new Map<string, number>();
  for (const { board } of entries) {
    const text = [board.name, board.vendor, ...board.interfaces, ...board.discovery.wireless, ...board.discovery.connectorEcosystems];
    for (const word of new Set(text.join(" ").toLowerCase().split(/[^a-z0-9]+/))) {
      if (word.length >= minWordLength && /^[a-z]+$/.test(word)) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  vocabularies.set(entries, counts);
  return counts;
}

/** Edits between two words, with two swapped letters as one, or `limit + 1` when over it. */
function editDistance(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return limit + 1;
  let beforeLast: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const same = a[i - 1] === b[j - 1];
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], beforeLast[j - 2] + 1);
    }
    beforeLast = last;
    last = row;
  }
  return Math.min(last[b.length], limit + 1);
}

/**
 * Corrects a word that no board matches to the nearest one boards go by. Letters
 * only: RP2060 is one key from RP2040, and a different chip is never a slip. The
 * first letter must agree, so "weather" does not become "feather". Callers show
 * `changes`, because the list then answers something the reader did not type.
 */
export function respellQuery(query: string, entries: readonly BoardSearchEntry[]): Respelled {
  const changes = new Map<string, string>();
  const words = query.slice(0, 256).split(/(\s+)/).map((part) => {
    const typed = part.toLowerCase();
    if (typed.length < minWordLength || !/^[a-z]+$/.test(typed) || isDenial(typed) || claimsTolerance(typed)) return part;
    const seen = changes.get(typed);
    if (seen) return seen;
    // Read the way the list will, so a word it understands is never changed.
    const [token] = tokenizeQuery(typed);
    if (entries.some((entry) => matchBoardSearchEntry(entry, [token]))) return part;
    let best: { word: string; distance: number; boards: number } | null = null;
    for (const [word, boards] of vocabulary(entries)) {
      if (word[0] !== typed[0]) continue;
      const limit = word.length >= 7 ? 2 : 1;
      const distance = editDistance(typed, word, limit);
      if (distance > limit) continue;
      if (!best || distance < best.distance || (distance === best.distance && boards > best.boards)) best = { word, distance, boards };
    }
    if (!best) return part;
    changes.set(typed, best.word);
    return best.word;
  });
  if (!changes.size) return { query, changes: [] };
  return { query: words.join("").trim().slice(0, 256), changes: [...changes].map(([typed, read]) => ({ typed, read })) };
}
