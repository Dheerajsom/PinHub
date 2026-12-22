# Code audit, 2026-12-21: history limit, shared links, and Compare

Branch `fix/review-bugs`, from `main` at `46ef0f9`.

## Findings and changes

| # | Finding | Change |
| --- | --- | --- |
| 1 | Catalog, Compare and price search wrote the URL on every keystroke. Safari throws a `SecurityError` after about 100 history calls in a short window (10 seconds in current releases, 30 in older ones), and Next.js follows each `replaceState` with its own inside React, where it cannot be caught. Typing about 85 characters and holding Backspace replaced the page with the error screen. | `src/lib/url-writer.ts` is the one writer for typed state. It waits for a 300 ms pause, leaves at least 750 ms between delayed writes (at most 40 in 30 seconds), and survives a refused write by trying again later. Any click, and any filter that adds a history entry, settles the typed text first, so links, Share and Back see the right URL. The lists still update on every keystroke. |
| 2 | `/?vendor=Espressif` painted the unfiltered catalog, then swapped every row (layout shift 0.39 at 4× CPU slowdown on desktop). The pages are prerendered, so the filters are only known in the browser. | An inline script in the layout marks the document before first paint when the URL carries catalog state, and CSS hides the workspace until `useCatalogUrlState` has applied it (`src/lib/catalog-restore.ts`). The CSS shows the workspace by itself after five seconds if the page's JavaScript never runs. A link without catalog state is never hidden. |
| 3 | Compare listed Flash, RAM and GPIO count, which no board record has, so the rows could only say "Not documented in PinHub". | The three rows and their unused types are gone. |
| 4 | Removing a compared board or clearing the comparison reloaded the whole page and reset "Show identical". | Both go through the Next router. The board leaves the table at once, scroll position and the view setting hold, focus moves to the table summary, and Back restores the board. With two boards left, removing one opens the picker from its top. |
| 5 | A comparison link silently dropped boards PinHub does not have. | A notice says how many were left out and names those shaped like a board id. Anything else in the URL is counted, never repeated on the page. |
| 6 | Compare cards said "1 wiring cautions". | Singular for one. |
| 7 | `/api/cron/prices` logged only GitHub failures, so an hour with no price run looked the same whether the call was rejected, skipped or never made. | Every call without a query string logs one line with its outcome. |
| 8 | `docs/board-prices.md` said the price workflow runs a build. It deliberately does not. | Corrected. |
| 9 | On December 22 Web CI began failing on a new high advisory, GHSA-wp8c-jm64-5g84 in `parse5`, which only the test-only `jsdom` brings in. | `jsdom` 26.1.0 → 27.4.0, the first line that accepts the patched `parse5` 8.1.1. No production dependency changed. Three pin-lookup tests now allow a missing space in a button name that Chrome computes correctly. |

## Not fixed by this branch

- **Hourly price checks mostly do not run.** From November 24 to December 21
  the workflow ran about 7 times a day instead of 24, and at 21:00 UTC on
  December 21 every price was about 6 hours old. No run started at 21:00 and
  Vercel logged no trigger failure, which points at the outside scheduler
  (cron-job.org). Its execution history needs the account owner's sign-in.
  Change 7 makes the next silent hour conclusive.
- The `PRICE_WORKFLOW_TOKEN` GitHub token has to be renewed before it expires.
- Picking a pin on a board page still adds a history entry per pin. That is
  documented as intentional in `docs/pin-lookup-2026-09-29.md`.

## Regression tests

- `test/url-writer.test.ts`, `test/catalog-restore.test.tsx`, and new cases in
  `test/compare-table.test.tsx`, `test/price-dispatch.test.ts`,
  `test/price-controls.test.tsx` and `test/pinhub-app.test.tsx`.
- `e2e/review-fixes.spec.ts` emulates Safari's limit underneath Next's own
  history wrapper for `/`, `/compare` and `/prices`, checks that a shared link
  paints only the filtered boards, and covers removal, Back and the notice.
  Seven of its first eight tests fail against a build of `main`; the eighth
  guards the delay that change 1 introduces. The three for leaving a two-board
  comparison fail against the build the mobile gate rejected.

## Verification

- `npm run lint`, `npm run typecheck`, `npm test` (117 files, 2,920 tests),
  `npm run build`, and `npm --prefix cli run check:boards` pass.
- `CI=1 npx playwright test --retries=0` against the production build: 242
  passed.
- Desktop at 1440 × 900 in both themes: no console errors.
- Mobile gate (`mobile-mojo` subagent, audit only) at 360 × 800, 390 × 844,
  412 × 915 and 844 × 390, both themes: six routes swept (48 runs, no overflow
  or console errors) and every journey above scripted. It found one defect,
  since fixed: going from two compared boards to one could land a phone near
  the bottom of the picker, because a one-board table shown in between brought
  the footer on screen and scroll anchoring followed it. That step now opens
  the picker directly, from its top. The recheck passed by tap and keyboard.

## Limits

- Safari's limit is emulated in Chrome. Nothing here ran in Safari itself.
- A URL copied straight from the address bar within about 0.75 seconds of the
  last keystroke can miss the last characters, and pressing Back that soon
  drops the typed text from the entry being left.
- The mobile gate used Chrome with touch emulation, not real phones.
