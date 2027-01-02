import { readFile, writeFile, rename, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { parseBoardPrices, type BoardPrice } from "../../src/lib/board-price-schema";

type RecordValue = Record<string, unknown>;
export type Observation = Pick<BoardPrice, "amount" | "stock">;
export type RefreshResult = {
  id: string;
  status: "checked" | "failed";
  previousAmount: number;
  amount?: number;
  stock?: BoardPrice["stock"];
  checkedAt?: string;
  error?: string;
};
export type RefreshOptions = {
  dryRun?: boolean;
  acceptedPrices?: ReadonlyMap<string, number>;
  /**
   * Curated, human-reviewed amounts by listing id. A price that returns to
   * within 50% of its reviewed amount is accepted even when it jumped from the
   * last observation, so a temporary sale ending cannot lock a listing out.
   */
  reviewedPrices?: ReadonlyMap<string, number>;
  fetcher?: typeof fetch;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  log?: (message: string) => void;
};

function object(value: unknown, label: string): RecordValue {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`Missing ${label}`);
  return value as RecordValue;
}

function cents(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) <= 0) throw new Error("Price must be positive integer cents");
  return value as number;
}

/** Parse decimal dollars exactly; reject rounding, exponents, and separators. */
export function dollarsToCents(value: unknown): number {
  if (typeof value !== "string" && typeof value !== "number") throw new Error("Missing USD price");
  const match = /^(\d+)(?:\.(\d{1,2})0*)?$/.exec(String(value));
  if (!match) throw new Error("Invalid USD decimal price");
  return cents(Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0")));
}

function schemaType(value: unknown, type: string): boolean {
  return [type, `http://schema.org/${type}`, `https://schema.org/${type}`].some((name) =>
    Array.isArray(value) ? value.includes(name) : value === name);
}

/** Every node, however deep its `@graph`; a loop, so nesting cannot overflow the stack. */
function graphNodes(value: unknown): RecordValue[] {
  const nodes: RecordValue[] = [];
  const pending = [value];
  while (pending.length) {
    const next = pending.pop();
    if (Array.isArray(next)) for (const item of next) pending.push(item);
    else if (next && typeof next === "object") {
      nodes.push(next as RecordValue);
      pending.push((next as RecordValue)["@graph"]);
    }
  }
  return nodes;
}

/**
 * The text of each JSON-LD script. It steps through the page tag by tag: one
 * regex for the whole element backtracked for minutes on a page of unclosed
 * tags, and nothing can interrupt a regex, so the job ran out of time.
 */
function jsonLdBlocks(html: string): string[] {
  const blocks: string[] = [];
  const opener = /<script\b/gi;
  const closer = /<\/script\s*>/gi;
  while (opener.exec(html)) {
    const tagEnd = html.indexOf(">", opener.lastIndex);
    if (tagEnd === -1) break;
    const attributes = html.slice(opener.lastIndex, tagEnd);
    opener.lastIndex = tagEnd + 1;
    if (!/\btype\s*=\s*["']application\/ld\+json["']/i.test(attributes)) continue;
    closer.lastIndex = tagEnd + 1;
    const end = closer.exec(html);
    if (!end) break;
    blocks.push(html.slice(tagEnd + 1, end.index));
    opener.lastIndex = closer.lastIndex;
  }
  return blocks;
}

function parseJsonLd(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // V8's message quotes the page. Logged, a line of it that starts with "::"
    // would be a command to GitHub Actions.
    throw new Error("Malformed JSON-LD");
  }
}

function exactAdafruitUrl(value: unknown, sku: string): boolean {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ["adafruit.com", "www.adafruit.com"].includes(url.hostname)
      && url.pathname === `/product/${sku}` && !url.search && !url.hash && !url.port && !url.username && !url.password;
  } catch { return false; }
}

function parseRetailerHtml(html: string, listing: BoardPrice): Observation {
  // Fail closed on malformed JSON-LD rather than accidentally choosing a related product.
  const nodes = graphNodes(jsonLdBlocks(html).map(parseJsonLd));
  const products = nodes.filter((node) => schemaType(node["@type"], "Product") && String(node.sku) === listing.sku);
  if (products.length !== 1) throw new Error("Expected exactly one Product matching the retailer SKU");
  const product = products[0];
  if (typeof product.name !== "string" || !product.name.trim()) throw new Error("Missing product name");
  const rawOffers = Array.isArray(product.offers) ? product.offers : [product.offers];
  const offers = rawOffers.map((offer) => object(offer, "Offer")).filter((offer) =>
    schemaType(offer["@type"], "Offer") && (listing.retailer === "Adafruit"
      ? exactAdafruitUrl(offer.url, listing.sku) : offer.url === listing.url));
  if (offers.length !== 1) throw new Error("Expected exactly one Offer for the selected retailer variant");
  const offer = offers[0];
  if (offer.priceCurrency !== listing.currency) throw new Error("Retailer currency is not USD");
  if ((listing.retailer === "Adafruit" || offer.itemCondition !== undefined)
    && !schemaType(offer.itemCondition, "NewCondition")) throw new Error("Offer is not a confirmed new board");
  if (offer.eligibleQuantity !== undefined) {
    const quantity = object(offer.eligibleQuantity, "eligible quantity");
    for (const key of ["value", "minValue", "maxValue"]) {
      if (quantity[key] !== undefined && ((typeof quantity[key] !== "number" && typeof quantity[key] !== "string")
        || !Number.isFinite(Number(quantity[key])) || Number(quantity[key]) <= 0)) throw new Error("Invalid eligible quantity");
    }
    if ((quantity.value !== undefined && Number(quantity.value) !== 1)
      || (quantity.minValue !== undefined && Number(quantity.minValue) > 1)
      || (quantity.maxValue !== undefined && Number(quantity.maxValue) < 1)) throw new Error("Offer is not a single-unit price");
  }
  let stock: BoardPrice["stock"];
  if (schemaType(offer.availability, "InStock")) stock = "in-stock";
  else if (["OutOfStock", "SoldOut", "Discontinued"].some((type) => schemaType(offer.availability, type))) stock = "out-of-stock";
  else if (["PreOrder", "PreSale", "BackOrder", "LimitedAvailability", "OnlineOnly", "InStoreOnly"].some((type) => schemaType(offer.availability, type))) stock = "unknown";
  else throw new Error("Missing or unrecognized availability");
  return { amount: dollarsToCents(offer.price), stock };
}

export function parseAdafruit(html: string, listing: BoardPrice): Observation {
  return parseRetailerHtml(html, listing);
}

/** The selected public product page exposes exact SKU, variant URL and currency. */
export function parseArduino(html: string, listing: BoardPrice): Observation {
  return parseRetailerHtml(html, listing);
}

class HttpError extends Error {
  constructor(readonly status: number) { super(`HTTP ${status}`); }
}

/** Network failures (DNS, reset, TLS) after every retry; still transient. */
class RetailerNetworkError extends Error {
  override name = "RetailerNetworkError";
}

/** Where a redirect points, reduced to host and path for logs. */
function redirectTarget(location: string | null, base: string): string {
  if (!location) return "no location";
  try {
    const target = new URL(location, base);
    return `${target.host}${target.pathname}`.slice(0, 200);
  } catch { return "an invalid location"; }
}

export function isTransientRetailerError(error: unknown): boolean {
  if (error instanceof HttpError) return error.status === 429 || error.status >= 500;
  return error instanceof TypeError || error instanceof RetailerNetworkError
    || (error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name));
}

/** A timeout or a network failure. An HTTP error, even a 503, is an answer. */
function isUnanswered(error: unknown): boolean {
  return isTransientRetailerError(error) && !(error instanceof HttpError);
}

/** Undici reports every network failure as "fetch failed"; keep its cause. */
function describeFetchError(error: unknown): unknown {
  if (!(error instanceof TypeError)) return error;
  const cause = error.cause instanceof Error ? error.cause.message : typeof error.cause === "string" ? error.cause : "";
  return new RetailerNetworkError(`Network error${cause ? `: ${cause}` : ""}`.slice(0, 300));
}

export const maxRetailerResponseBytes = 4 * 1024 * 1024;

async function readRetailerText(response: Response): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxRetailerResponseBytes) throw new Error("Retailer response exceeds size limit");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(bytes);
}

/**
 * Three total attempts, 15s including body per attempt; no redirects to another
 * SKU/store. A redirect is never followed: it fails at once, naming where it
 * points, because stores redirect retired products (Arduino sends them to
 * docs.arduino.cc). Retrying it only delayed the run and logged "fetch failed".
 */
export async function fetchRetailerText(url: string, options: RefreshOptions = {}): Promise<string> {
  const fetcher = options.fetcher ?? fetch;
  const sleep = options.sleep ?? ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetcher(url, {
        signal: AbortSignal.timeout(15_000), redirect: "manual", cache: "no-store",
        headers: { "User-Agent": "PinHub-PriceCheck/1.0 (+https://pinhub.dev/prices)", "Accept": "text/html,application/json", "Accept-Language": "en-US,en;q=0.9" },
      });
      if (response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400)) {
        await response.body?.cancel();
        throw new Error(`Retailer redirects this listing to ${redirectTarget(response.headers.get("location"), url)} (HTTP ${response.status}); the product may be retired`);
      }
      if (response.status !== 200) {
        await response.body?.cancel();
        throw new HttpError(response.status);
      }
      if (response.url && response.url !== url) throw new Error("Retailer response URL changed");
      return await readRetailerText(response);
    } catch (error) {
      if (!isTransientRetailerError(error) || attempt >= 2) throw describeFetchError(error);
      await sleep(1000 * 2 ** attempt);
    }
  }
}

/**
 * After this many listings in a row get no answer, the rest of that store is
 * left for the next run. Each one costs 48 seconds of retries, so a store that
 * hangs would otherwise use up the job's 15 minutes before anything is
 * published, the other store's good checks included.
 */
export const maxUnansweredListings = 3;

export async function refreshListings(listings: BoardPrice[], options: RefreshOptions = {}) {
  parseBoardPrices(listings);
  for (const [id, amount] of options.acceptedPrices ?? []) {
    if (!listings.some((listing) => listing.id === id)) throw new Error(`Unknown accepted listing: ${id}`);
    cents(amount);
  }
  const updated: BoardPrice[] = [];
  const results: RefreshResult[] = [];
  const unansweredInARow = new Map<BoardPrice["retailer"], number>();
  // Keep retailer traffic sequential and bounded, independently of visitor traffic.
  for (const listing of listings) {
    const unanswered = unansweredInARow.get(listing.retailer) ?? 0;
    try {
      if (unanswered >= maxUnansweredListings) throw new Error(`${listing.retailer} stopped answering; not checked this run`);
      const html = await fetchRetailerText(listing.url, options);
      unansweredInARow.set(listing.retailer, 0);
      const observation = listing.retailer === "Adafruit" ? parseAdafruit(html, listing) : parseArduino(html, listing);
      const accepted = options.acceptedPrices?.get(listing.id);
      if (accepted !== undefined && accepted !== observation.amount) throw new Error(`Price no longer matches the manually accepted ${accepted} cents`);
      const reviewed = options.reviewedPrices?.get(listing.id);
      const beyondHalf = (from: number) => Math.abs(observation.amount - from) / from > 0.5;
      if (accepted !== observation.amount && beyondHalf(listing.amount) && (reviewed === undefined || beyondHalf(reviewed))) {
        throw new Error(`Price changed over 50% (${listing.amount} -> ${observation.amount} cents); manual review required`);
      }
      const checked = (options.now ?? Date.now)();
      if (!Number.isFinite(checked) || checked < Date.parse(listing.checkedAt)) throw new Error("Check clock predates the existing snapshot");
      const next = { ...listing, ...observation, checkedAt: new Date(checked).toISOString() };
      updated.push(next);
      results.push({ id: listing.id, status: "checked", previousAmount: listing.amount, ...observation, checkedAt: next.checkedAt });
      options.log?.(`${listing.id}: ${listing.amount} -> ${next.amount} cents, ${next.stock}, checked ${next.checkedAt}`);
    } catch (error) {
      if (unanswered < maxUnansweredListings) unansweredInARow.set(listing.retailer, isUnanswered(error) ? unanswered + 1 : 0);
      const message = error instanceof Error ? error.message : "Unknown retailer error";
      updated.push({ ...listing });
      results.push({ id: listing.id, status: "failed", previousAmount: listing.amount, error: message });
      options.log?.(`WARNING ${listing.id}: ${message}; snapshot unchanged`);
    }
  }
  parseBoardPrices(updated);
  return { updated, results, failed: results.filter((result) => result.status === "failed").length };
}

export async function refreshPriceFile(path: string, options: RefreshOptions = {}) {
  const original = await readFile(path, "utf8");
  const result = await refreshListings(parseBoardPrices(JSON.parse(original)), options);
  const output = `${JSON.stringify(result.updated, null, 2)}\n`;
  const changed = output !== original && result.results.some((entry) => entry.status === "checked");
  if (!options.dryRun && changed) {
    if (await readFile(path, "utf8") !== original) throw new Error("Price file changed during refresh; refusing to overwrite it");
    const temporary = `${path}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, output, { encoding: "utf8", flag: "wx" });
      await rename(temporary, path);
    } finally {
      await unlink(temporary).catch((error: NodeJS.ErrnoException) => { if (error.code !== "ENOENT") throw error; });
    }
  }
  return { ...result, changed, written: !options.dryRun && changed };
}
