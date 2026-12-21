// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cancelPendingUrl, currentSearch, flushUrl, pushUrl, replaceUrlSoon, urlMinGapMs, urlQuietMs, urlRetryMs } from "@/lib/url-writer";

const here = () => `${location.pathname}${location.search}${location.hash}`;

// The writer remembers its last write, so each case starts well after the one before.
let start = Date.now();

beforeEach(() => {
  vi.useFakeTimers();
  start += 120_000;
  vi.setSystemTime(start);
  history.replaceState(null, "", "/");
});
afterEach(() => {
  cancelPendingUrl();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it("writes once after typing pauses, with the last value", () => {
  const replace = vi.spyOn(history, "replaceState");
  for (const query of ["e", "es", "esp"]) {
    replaceUrlSoon(`/?q=${query}`);
    vi.advanceTimersByTime(urlQuietMs - 1);
  }
  expect(replace).not.toHaveBeenCalled();
  expect(currentSearch()).toBe("?q=esp");
  vi.advanceTimersByTime(1);
  expect(replace).toHaveBeenCalledTimes(1);
  expect(here()).toBe("/?q=esp");
});

it("stays under Safari's limit however long the typing goes on", () => {
  const replace = vi.spyOn(history, "replaceState");
  // Slow enough to pause after every key, for 30 seconds.
  for (let elapsed = 0, key = 0; elapsed < 30_000; elapsed += urlQuietMs + 10, key += 1) {
    replaceUrlSoon(`/?q=${key}`);
    vi.advanceTimersByTime(urlQuietMs + 10);
  }
  // Next follows each call with one of its own; 100 calls is where Safari throws.
  expect(replace.mock.calls.length * 2).toBeLessThan(100);
  expect(replace.mock.calls.length).toBeGreaterThan(10);
  expect(urlMinGapMs).toBeGreaterThan(urlQuietMs);
});

it("survives a refused write and tries again later", () => {
  const replace = vi.spyOn(history, "replaceState").mockImplementationOnce(() => {
    throw new DOMException("Attempt to use history.replaceState() more than 100 times per 10 seconds", "SecurityError");
  });
  replaceUrlSoon("/?q=pico");
  expect(() => vi.advanceTimersByTime(urlQuietMs)).not.toThrow();
  expect(here()).toBe("/");
  expect(currentSearch()).toBe("?q=pico");
  vi.advanceTimersByTime(urlRetryMs);
  expect(here()).toBe("/?q=pico");
  expect(replace).toHaveBeenCalledTimes(2);
});

it("settles the typed search before pushing a new entry", () => {
  const calls: string[] = [];
  vi.spyOn(history, "replaceState").mockImplementation((_state, _title, url) => { calls.push(`replace ${url}`); });
  vi.spyOn(history, "pushState").mockImplementation((_state, _title, url) => { calls.push(`push ${url}`); });
  replaceUrlSoon("/?q=pico");
  pushUrl("/?q=pico&vendor=Acme");
  vi.runAllTimers();
  expect(calls).toEqual(["replace /?q=pico", "push /?q=pico&vendor=Acme"]);
});

it("is up to date by the time a click handler reads the URL", () => {
  replaceUrlSoon("/?q=pico");
  let seen = "";
  const read = () => { seen = here(); };
  document.body.addEventListener("click", read);
  document.body.click();
  document.body.removeEventListener("click", read);
  expect(seen).toBe("/?q=pico");
});

it("drops a waiting write on Back and after leaving the page", () => {
  replaceUrlSoon("/?q=pico");
  dispatchEvent(new PopStateEvent("popstate"));
  vi.runAllTimers();
  expect(here()).toBe("/");

  replaceUrlSoon("/?q=pico");
  history.replaceState(null, "", "/prices");
  expect(currentSearch()).toBe("");
  vi.runAllTimers();
  expect(here()).toBe("/prices");
});

it("is not stalled by a clock that jumps back", () => {
  replaceUrlSoon("/?q=a");
  vi.advanceTimersByTime(urlQuietMs);
  vi.setSystemTime(start - 3_600_000);
  replaceUrlSoon("/?q=ab");
  vi.advanceTimersByTime(urlMinGapMs);
  expect(here()).toBe("/?q=ab");
});

it("ignores a hash it was not given and keeps one it was", () => {
  history.replaceState(null, "", "/?q=a#pins");
  const push = vi.spyOn(history, "pushState");
  pushUrl("/?q=a");
  expect(push).not.toHaveBeenCalled();
  replaceUrlSoon("/?q=b#pins");
  expect(currentSearch()).toBe("?q=b");
  flushUrl();
  expect(here()).toBe("/?q=b#pins");
});
