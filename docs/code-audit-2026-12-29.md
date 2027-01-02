# Code audit, 2026-12-29: the bench, shared notes, and the pin map's top row

Branch `feature/whats-new`, reviewed before its long-map and live-count work was committed.

## Findings and changes

| # | Finding | Change |
| --- | --- | --- |
| 1 | On a board page, text typed in the pin search before the page's code loaded was lost. The prerendered search is a Suspense fallback, so React replaces the field instead of adopting it, and `useEarlyTyping` had nothing to read. | `useReplacedFieldTyping` reads the old field while the new one renders, then puts back focus and the caret. |
| 2 | Pressing a pad on a board's picture sometimes selected nothing. The hover ring lies over the pad and took the press. If another pad had focus, the press removed the ring, and a browser drops a click whose target is gone. | The rings ignore the pointer, so the press lands on the pad. |
| 3 | "Strapping pin, note D" sent people looking for a letter elsewhere on the page. | The pointer is a button that writes the note out under its pin. |
| 4 | A pin whose own note named the caution said it twice ("Boot strap", then "Strapping pin, note D"). | The pin's own note carries the letter. It is always kept whole. |
| 5 | A source list with a row to itself stayed one narrow column wide. | It takes the full width, with sources side by side. |
| 6 | Tabs and filters with no results were dimmed by opacity, to about 2.3:1 in the light theme. | They are dimmed by ink and weight. The lowest is 4.64:1 across the five colorways in both themes, and it is always fainter than the same control with results. |
| 7 | The shared notes stood above the pins and pushed them down. | They stand under *Before you wire*, beside the pins. |
| 8 | "Pin map" was a title over something that needs none, and the map's controls took three rows. | One row holds the connector, Copy table, CSV, and the view switch (`docs/DESIGN.md`, section 30). |
| 9 | The README said only the catalog and the compare picker filter with the header search. `docs/DESIGN.md` said blank runs were under 400 px. | Prices is named too, and the measured figure is given. |
| 10 | The browser suite only found Chrome where its own installer puts it. | `PLAYWRIGHT_CHROME_PATH` names another one. CI is unchanged. |

`AGENTS.md` and `CLAUDE.md` now say never to run the `mobile-mojo` agent unless
the user asks. It was not run for this work.

## Measurements

All 253 boards in the catalog at 1440 × 900, Static map, before and after:

- Boards with a blank run over 400 px in either column: 75, now 15.
- Panel height: 79 px shorter at the median; 247 boards are shorter and 6 taller,
  by at most 84 px.
- No sideways overflow, console errors, or page errors.

## Verification

Run after merging `main` into the branch:

- Lint, typecheck, `audit:ci`, and the production build pass; 3,306 unit tests pass.
- All 314 browser tests pass against the production build with no retries.
- The `cli/` checks pass: `check:boards`, lint, 151 tests, and the build.
- Finding 2 was reproduced first: its test failed without the fix, and that test
  and the one that exposed it passed 120 of 120 runs with 20 browsers at once.

Looked at by eye: the catalog at 1440, 1100, and 390 px and the board page at 1440
and 390 px, across all five colorways, mixing themes and the Static and Dynamic views.

## Known limits

- 15 boards still have a blank run over 400 px, up to about 700 px, mostly small
  boards with a long list of facts.
- Not every page was seen in every colorway and theme, and no real phone was used.
- Live prices were over two hours old about half the time in the two weeks before
  this. The hourly trigger is a separate problem and is not changed here.
