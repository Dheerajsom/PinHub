# Performance audit, 2027-01-02

Branch `perf/runtime-and-bundle-wins`. Three read-only audits (client
rendering and assets, bundles, server paths) measured the production build of
`fdaa47e`; the fixes below are the ones that paid. Numbers are from a local
`next start` on a 24-core desktop, so read them as before and after, not as
what a visitor on Vercel sees. KB is 1,000 bytes; gzip is level 9.

## What changed

| # | Finding | Fix | Regression test |
|---|---|---|---|
| 1 | One legal `/find` URL (`?plan=spi1.uart4.pwm3.adc5`) held the server for 1.3 s, and every other request on that instance waited behind it. Two thirds of the time was `localeCompare` with options inside sorts, over lists rebuilt at every search step. | `src/lib/pin-planner.ts`: one shared collator, each ordered pin list built once per search, free pins counted instead of scanned. The planner page runs the same code in the browser. | `test/pin-planner-search.test.ts` |
| 2 | A plain `/find` visit read every board's discovery profile to apply no filters. | `passesFilters` returns early when no filter is set. | same file |
| 3 | At laptop widths every page with the background fetched 35 vendor marks that no part of the window could show. | The marks are hidden below the first width that shows one (1505px; 1905px on the catalog), and the probe's copy is lazy, because an eager image loads even under `display: none`. | `test/background-field.test.ts` ties both widths to the placements; `e2e/loading-cost.spec.ts` |
| 4 | `/`, `/planner`, and `/link` loaded the board drawing code up front for UI that is not on screen yet. | `src/components/lazy-view.ts` fetches it apart: on `/` when the reader reaches for the Dynamic tab, on `/planner` and `/link` once the page is idle or a board is picked. | `test/lazy-view.test.ts`, `test/split-views.test.tsx`, `e2e/loading-cost.spec.ts` |
| 5 | Nothing stopped a client file from importing the full catalog. None does. | No code change. | `test/client-boundary.test.ts` walks the import graph |
| 6 | `createPinIndex` called two helpers twice per pin. | Called once. Output is byte-identical; it saves 2-5 ms, once per server start. | `check:boards` in `cli/` |

### Why not `next/dynamic`

It suspends, so a tab would show a fallback where the Static map was, and a
failed download goes to the error boundary. `createLazyView` leaves the page as
it is until the code arrives. The planner and the link page count a board as
loaded only when its record and the drawing code are both there, so their own
loading, error, and "Try again" states cover the code too. The Dynamic tab shows
a spinner in place of its icon, and a line of text if the download fails.

## Measurements

First-load JavaScript (script tags in the served HTML, without the `nomodule`
polyfill):

| Route | Before raw / gzip KB | After raw / gzip KB |
|---|---|---|
| `/` | 907.2 / 282.0 | 771.4 / 241.5 |
| `/planner` | 777.8 / 241.2 | 657.1 / 206.1 |
| `/link` | 758.6 / 236.0 | 606.8 / 190.5 |
| `/boards/[id]` | 795.4 / 247.1 | 795.5 / 248.4 |
| `/check` | 813.0 / 255.9 | 813.3 / 256.6 |
| `/compare` | 660.1 / 206.9 | 660.2 / 207.4 |
| `/find` | 581.9 / 181.5 | 582.2 / 182.2 |
| `/prices` | 595.5 / 185 | 613.3 / 191 |

`/prices` grew and the unsplit routes moved by up to 1.3 KB gzipped because
Turbopack regrouped its shared chunks; no new feature code reaches them.

Route time (median, whole response, warm):

| Request | Before ms | After ms |
|---|---|---|
| `/find` | 6.4 | 5.2 |
| `/find?plan=i2c1.spi1.uart1.pwm3.adc2` | 53.7 | 18.9 |
| `/find?plan=i2c2.spi2.uart2.pwm6.adc4.gpio6` | 154.3 | 47.2 |
| `/find?plan=spi1.uart4.pwm3.adc5` (slowest known) | 1,307 | 154.9 |
| `/api/boards/raspberry-pi-pico` sent during that last one | 1,276 | 123 |
| `/prices`, `/compare`, `/api/pins` | 5.5, 16.6, 11.4 | 5.6, 16.7, 11.1 |

Requests in a fresh browser, after moving the mouse over the background:

| Page at 1280px | Before | After |
|---|---|---|
| `/` | 83 | 49 |
| `/boards/raspberry-pi-5` | 76 | 42 |
| `/planner` | 77 | 44 |
| `/link` | 69 | 36 |

35 of those were background marks (30 KB of images); now none are. From 1920px
up the marks load as before, and each page makes one or two requests more, for
the split code. DOM size is unchanged.

All JavaScript a page ends up fetching, prefetched links included: `/` on a
phone 283 to 242 KB, `/` on a desktop 327 to 308 KB, `/planner` 310 to 292 KB,
`/link` 305 to 286 KB. The desktop saving on `/` is smaller because links in
view prefetch the board page, which needs the drawing code.

Phone viewport, CPU slowed 4x, 1.6 Mbit/s and 150 ms latency, median of 7: time
until the search box responds went from 3,237 to 3,126 ms on `/`, 2,737 to
2,619 ms on `/planner`, and 2,645 to 2,406 ms on `/link`. Largest Contentful
Paint did not change (about 1.3 s); it is text in the HTML.

## Measured and left alone

- **`isBareBackground`**: the `getComputedStyle` walk runs once per element
  entered. Its worst event took 1.0 ms (2.8 ms with the CPU slowed 4x). A cache
  would need clearing on theme, class, hover, and selection changes.
- **Hex field**: 254 to 444 elements, built in under 1 ms after the first paint,
  with no long task. Removing the whole probe changed load time by less than the
  noise.
- **Server-rendered marks**: 72 images are 42 KB of HTML but about 2.5 KB gzipped.
- **Asking for 64px favicons in the background**: shares no URLs with
  `VendorLogo` (the optimizer widths differ) and is softer on 2x screens.
- **`boards.find` on `/prices`**: 2.3 microseconds for all listings.
- **`similarBoards`**: build time only; board pages are prerendered.
- **Static `/api/pins`**: Next.js refuses `force-static` on a route that exports
  POST and the other methods, and it would stop rejecting query strings.
- **Drawing code on `/check`**: the code checker itself needs the geometry.

## Known limits

- **Caution text in the picker catalogs** is about 27 KB gzipped on `/planner`
  and `/link`. Removing it changes results ("strapping" finds 29 boards today
  and would find none), so that is a product decision.
- At 1920px all 35 marks still load, though the catalog shows two. Hiding the
  outer columns too would save about half, for six more fixed widths.
- The slowest `/find` plan is the worst of about 1,250 tried, not a proven
  maximum.
- Real Vercel cold starts and GPU compositing were not measured.
- Seen, not fixed: in the light theme the caption above the catalog's Dynamic
  map (`.pi-board-orientation`) is too faint. It predates this branch.

## Verification

- Planner: identical JSON, step counts included, for 23 plans on all 126
  plannable boards, with and without claimed pins. A separate audit run compared
  126,000 plans the same way. `/api/pins` hashes the same before and after.
- Looked at `/`, `/planner`, and `/link` at 1280 x 800 and 390 x 844 in both
  themes, with the Dynamic tab waiting, failed, and loaded; `/boards/[id]` at
  1920px in both themes; `/` in the Fab Purple colorway, light. No overflow, and
  no console errors apart from the downloads blocked on purpose.
- The browser suite's "Updates link is traced" test failed about 1 run in 6 on
  `main` as well, hidden by CI's retries. The loading screen has no navbar, so
  the test could leave `/updates` before the page had recorded the visit. It now
  waits for the record, as its neighbour does.
- `npm run audit:ci`, lint, typecheck, 3,426 unit tests, the production build,
  the five `cli/` checks, and all 363 browser tests (no retries) pass.
  mobile-mojo was not run.
