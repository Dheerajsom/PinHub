# Security audit, 2027-01-02

Branch `perf/runtime-and-bundle-wins`, starting from `2dfbb8d`. Three read-only
audits covered the parsers and client boundaries, HTTP headers and the image
optimizer, and the price pipeline. Each finding below was reproduced before it
was fixed. Nothing high was found. Times are from Node 22 on a 24-core desktop.

## Fixed

| # | Severity | Finding | Fix | Regression test |
|---|---|---|---|---|
| 1 | Medium | `src/lib/code-check/scan.ts`: pasted code within the 100,000-character limit could freeze Code check. The scan runs on the main thread, and the draft is saved, so a reload froze again. Most cases took 2.5 to 6 s; constants wrapped in hundreds of parentheses took 24 s, and a list of them 47 s at half the limit. | Each slow pass is linear now: see the table below. | `test/code-check-perf.test.ts` |
| 2 | Medium | `scan.ts`, `picoFunctionUsage[...]` and `idfFields[...]`: a pasted name such as `constructor` found what every object inherits. Code check crashed, and crashed again on reload. It read a prototype and never wrote to one. | `Object.hasOwn` before both lookups. | `test/code-check-regressions.test.ts`, `test/check-ui-app.test.tsx` |
| 3 | Medium | `next.config.ts`, `images`: `/_next/image` resized any domain's favicon and any local file, so anyone could run up the project's image usage. | The allowlist holds the 36 exact URLs the site draws and no local files. | `test/security-config.test.ts` |
| 4 | Medium | `src/lib/server/dispatch-lease.ts` and `price-store.ts`: the 8 and 15 s storage limits did not work. The Blob SDK retries everything but an `AbortError`, and `AbortSignal.timeout()` throws a `TimeoutError`, so a stalled call backed off for 17 to 34 minutes. | `src/lib/server/blob-deadline.ts`, used by every `head`, `put`, and `del`. `get` does not retry. | `test/price-blob-deadline.test.ts`, with the real SDK and a server that never answers |
| 5 | Medium | `scripts/lib/price-refresh.ts`, `parseRetailerHtml`: the JSON-LD regex was cubic on unclosed tags. 64 KB took 30 s, the cap is 4 MB, and nothing can interrupt a regex, so one bad page could stop all publishing. | `jsonLdBlocks` steps through the page tag by tag. `graphNodes` is a loop. | `test/price-refresh.test.ts`, at the 4 MB cap |
| 6 | Medium | `refreshListings`: a store that hung cost 48 s a listing. Adafruit alone used 14.5 of the job's 15 minutes, and Arduino's good checks were lost with it. | After three unanswered listings in a row, about 2.4 minutes, the rest of that store waits for the next run. | same file |
| 7 | Low | `refreshListings` logged V8's JSON error, which quotes the page. A line starting with `::` is a command to GitHub Actions. | The message is "Malformed JSON-LD". | same file |
| 8 | Low | The production CSP allowed three hosts no page contacts, inline event handlers, and resource types the site does not use. | See "Content Security Policy". | `test/security-config.test.ts`, `e2e/security-policy.spec.ts` |
| 9 | Low | `src/lib/personal-library.ts`: a stored collection date could be any length, because `Date.parse` skips text in parentheses. A library could then be written past the size it is read back at. | Dates over 40 characters are replaced. | `test/personal-library.test.ts` |

### The scanner's slow passes

| Input at 100,000 characters | Before | After |
|---|---|---|
| `#define A \` on every line | 5.7 s, about 2 GB of memory | 13 ms |
| `gpio_config(` and spaces | 2.5 s | 8 ms |
| a struct field value padded with spaces | 2.6 s | 9 ms |
| `a, b` and spaces, or a long comment | 2.7 s | 10 ms |
| `from RPi import` and spaces, dialect detected | 2.7 s | 1 ms |
| one constant in 250 parentheses, used everywhere | 2.7 s | 42 ms |
| eight of those in a chain | 23.7 s | 76 ms |
| a list of 60 of those (measured at half the limit) | 47 to 51 s | 27 ms |
| nested `for(` headers, nested `Pin(` calls, one mask applied thousands of times, thousands of structs then `}` | 0.4 to 1.1 s | under 80 ms |

"After" is a first run in a fresh process, which is the slowest case.

Old and new scanners gave identical results on 3.2 million random programs in
six dialects and on the built-in examples. Two results change on purpose: a
`#define` on a line that continues another one is no longer read as its own,
which is what C does, and the inherited names in finding 2.

Vendor marks now all use the 128px source, except Waveshare, whose 128px file is
a wide wordmark. That keeps one URL per vendor: Next.js allows at most 50
patterns, and two sizes would need 72.

## Content Security Policy

`'unsafe-inline'` stays in `script-src`. Next.js writes each page's data into
inline scripts, and every way to drop the keyword costs the static pages or
breaks them:

| Option | Result |
|---|---|
| Nonces | Next.js must render every page per request to put the nonce in. The 253 board pages, `/`, `/check`, `/link`, `/planner`, and `/privacy` are prerendered and come from the CDN today. Rejected. |
| One header with every hash | 260 prerendered pages hold 4,930 different inline scripts, 4,581 of them on one page only: about 266 KB of header. |
| Hashes per page | 7 to 51 scripts a page would fit, but `headers()` is fixed before the HTML exists, and `/find`, `/compare`, `/prices`, `/collections`, and `/updates` render per request. |
| `experimental.sri` | Covers script files, not the inline data scripts. |
| Hashing only PinHub's two scripts | One hash makes browsers ignore `'unsafe-inline'`, which blocks Next.js's scripts. One added hash gave 23 violations on `/privacy`. |

There are no accounts, cookies, or secrets in the page, and no injection point
was found, so static delivery is worth more. Revisit this if PinHub ever shows
text that other people wrote.

What could be tightened for free was: `default-src 'none'`, `script-src-attr
'none'`, and no outside host in production. Vendor marks go through the image
optimizer, and Vercel serves Analytics from the site's own address. Left alone:
`style-src 'unsafe-inline'` (about 44,600 `style` attributes in the build),
`upgrade-insecure-requests` (it would break plain HTTP on a local network, as
with the Docker image), and `require-trusted-types-for` (Next.js sets a script's
`innerHTML` to run the theme script).

## Checked and not a problem

- **`cDeclarationPattern`**: one way to match, and statements are cut at 4,000
  characters. At most 3 ms at the input limit.
- **`link-checklist.ts`, `new RegExp`**: labels are escaped, and the text is the
  site's own catalog. 200,000 characters take under 2 ms.
- **Prototype pollution**: none. Scanned names live in `Map` and `Set`, JSON-LD
  with `__proto__` or `constructor` fails closed, and payloads are checked field
  by field.
- **Board, pin-index, and search loaders**: size, count, and time limits hold,
  failures are not cached, and non-HTTPS links are refused.
- **`url-writer.ts`**: `pushState` cannot leave the origin. `//evil.com` and
  `javascript:` throw, and the throw is caught.
- **Storage keys and limits**: the eight keys in `privacy-storage.ts` are all
  there are, and apart from finding 9 nothing can be written that is too large
  to read back.
- **Inline scripts**: they contain only constants, and stored values are compared
  with fixed ones.
- **API routes**: queries, methods, and ids are checked, errors are `no-store`, and
  the cron route checks its secret before any work.
- **Redirects and SSRF in the retailer fetch**: redirects are never followed, and
  URLs come only from the curated list. Compressed and slow bodies stop at the
  size and time limits.
- **`active()` and clock skew**: storage sets the time. A future time cannot block
  the lease for good, and a second dispatch needs a server clock more than 40
  minutes wrong.
- **`release()` against `claim()`**: the delete is conditional on the ETag of the
  caller's own write, so a late release cannot remove another caller's lease.
- **Public blobs**: the lease holds one time, and the snapshot only what the site
  shows.
- **Google favicons and privacy**: the optimizer fetches them, so a visitor's
  browser never contacts Google. If Google is down, a monogram of the same size
  takes the mark's place.

## Known limits

- **A lease write whose reply is lost** reads as another trigger's. That hour's
  dispatch is skipped and the next one works. It fails safe, so it stays.
- **The 50% price check compares with the last price**, so a store could walk a
  price up in hourly steps. `docs/board-prices.md` describes the rule that way;
  an absolute limit would be a product decision.
- **Two lease writes in the same millisecond have the same body.** If Vercel's
  ETags are hashes of the content, which is not documented, a retried delete could
  remove the wrong one. Not reproduced against the real service.
- **`/api/boards/%72aspberry-pi-5`** is cached apart from the plain URL. An unknown
  id costs the same request, so a check would gain nothing.
- **The pin index is at 9,179 of the 10,000 pins `parsePinIndex` accepts.** Raise
  that limit when boards are next added; `test/pin-lookup.test.ts` fails first.
- Vercel's image quota, and the new policy behind Vercel's own network, can only
  be seen after a deploy.

## Verification

- `audit:ci` (no high or critical advisories), `lint`, `typecheck`, the unit suite
  (137 files, 3,468 tests), and `build` pass. The same routes stay prerendered.
- The browser suite passes against the production build: 364 tests, no retries.
  `e2e/security-policy.spec.ts` opens 12 routes, expects no policy violation, and
  checks that an injected `onerror` does not run.
- Each fix has a test that fails on the old code. Some of the new tests guard
  behavior and pass on both, such as the Raspberry Pi import forms.
- On the production build, the image optimizer returned 200 for two marks the site
  draws and 400 for another domain, another size, and two local images.
- Looked at by hand, with no overflow or console error: `/` at 390 × 844 and desktop
  widths in both themes, `/check` at 390 × 844 in both and at a desktop width in
  light, and a board page at 390 × 844 in light. Code check handled a pasted
  `constructor` and `__proto__`, and again after a reload.
- `mobile-mojo` was not run.
