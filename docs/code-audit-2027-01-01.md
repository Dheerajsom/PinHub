# Outside review, checked, 2027-01-01

Branch `feature/whats-new`. Another assistant's ten-point review of PinHub was checked
against the code and the production build. Five points led to fixes.

## Findings and changes

| # | Finding | Change |
| --- | --- | --- |
| 1 | The pin table on five boards ran two headers together, each numbered from 1, with no name on either: ESP32-DevKitC V4, ESP32-C61-DevKitC-1, ESP8684-DevKitM-1, ESP32-S3-DevKitM-1, and ESP32-C6-DevKitM-1. The review called the dividers small; on these boards there were none. | The header name is on every pad, so the table, pin details, search, planner, and board link show it. The Milk-V Duo's two edges are named too. The divider text is larger. |
| 2 | Picking a pin within about a frame of picking a "Show pins" filter switched the filter off. Two quick filters lost the first. | Each change starts from the URL as it is now, not from the last render. |
| 3 | At 1280 px, 119 of 253 catalog rows were cut off, and 16 of them lost part of "not 5 V tolerant". | The logic level comes first and is never cut. The category is shortened instead. |
| 4 | Some buttons had a hover fill that never showed in the dark theme, and Compare's cards turned neutral grey in every colorway. | One hover color, `--panel-hover`, mixed from the current panel. |
| 5 | `ESP32-C3-DevKitC-02` left "02" alone on a second line at 1440 px. | Board names wrap evenly. |

The rules are in `docs/DESIGN.md`, section 32. The `ph` command's pin index was
regenerated, so it has the header names as well.

## Checked and left alone

- **Fixed dark backgrounds.** The resting ones already have light and colorway rules, and
  none rendered wrong on the seven pages measured in Workbench and Fab Purple, both themes.
- **The Static/Dynamic tab is remembered everywhere.** Intended (section 23).
- **Prices "dated December".** That is the bundled fallback. The live site had checked all
  29 listings that day.
- **Large files.** Not split; nothing is slowed by them today.
- **Paint lag and logos that flash in.** Neither was tested.

## Not done

- Six boards have no pin map: STM32F4 Discovery, TM4C123G LaunchPad, Arty A7, Basys 3,
  Portenta H7, and nRF9160 DK.
- 126 of 253 boards have pin function data.

## Verification

- Lint, typecheck, `audit:ci`, the production build, and the `cli/` checks pass, as do all
  3,386 unit tests, 5 of them new. The new unit tests failed before the change.
- All 351 browser tests pass against the production build with no retries, 8 of them new
  (`e2e/pin-table-and-rows.spec.ts`).
- The first full run had one failure, in an older test: "Compare gives its results the
  width beside the filters" measured the page while its prerendered list was being
  replaced. It failed 26 times in 200 on the code before this change. It now measures
  again, and passed 200 in 200.
- Looked at by eye at 1440 or 1280 px: the DevKitC pin table and the catalog in both
  themes, Compare in Fab Purple in both themes, and the DevKitC-02 page and board link in
  light. At 390 × 844: the pin table and the catalog in both themes, and the DevKitC-02
  page in dark. No sideways overflow and no console errors. No real phone was used, and
  `mobile-mojo` was not run.

## Follow-up the same day: searching a header's name

A second review made seven points. One was a bug.

- **Finding.** The pin search on a board's page read the connector's text as if it belonged
  to every pin. "ESP32-DevKitC V4 J2/J3 headers" names both headers, so searching `J3`
  listed all 38 pins instead of 19. BeagleBone Black did the same with `P8` and `P9`.
  Searching "gpio" on a Raspberry Pi 5 also listed its power and ground pins.
- **Change.** A header's name now finds the pins recorded on that header, by whole word
  (`src/components/board-visual/pin-header-search.ts`). Some boards name several headers
  but do not record which pins are on each, such as the ESP32-S3-DevKitC-1. There, every
  pin stays listed and the page says the header is not recorded. Simply dropping the
  connector from the search would have shown those boards as having no such header.
- **Not reproduced.** "Show 32 more" kept the open board at 1440, 1280, and 1024 px and
  below. The phone's Try row already fades at its cut edge. The Settings dialog is opaque.
- **True, left alone.** The six boards with no pin map, the 126 of 253 with pin function
  data, and the fixed dark backgrounds, as above.
- **Limit.** Adding the missing header names needs each maker's pinout. They were not
  guessed from the pin order.

Verification: lint, typecheck, `audit:ci`, the production build, and the CLI's
`check:boards` pass, as do all 3,402 unit tests (16 new; 10 of them fail on the old code)
and all 352 browser tests with no retries (1 new). Both cases were looked at by eye at
1440 × 900 and 390 × 844 in both themes, with no sideways overflow or console errors. No
real phone was used, and `mobile-mojo` was not run.

## Release check: a tap on the pin search was lost

- **Finding.** With `main` merged in, one browser test failed in the full run: "pinout
  search, pin selection" at 844 × 390. Repeated under load, it failed 11 times in 200. A
  trace showed why. The prerendered search field is replaced when the page's code arrives.
  If it was focused but still empty, the new field did not get the focus, so everything
  typed next went nowhere. A person on a slow phone would have met the same thing.
- **Change.** `useReplacedFieldTyping` hands over focus from an empty field too. It also
  keeps text typed in the moment between the new field's render and the swap.
- **Result.** 200 passes in 200. `test/early-typing.test.tsx` covers both cases.
- Lint, typecheck, `audit:ci`, the build, the `cli/` checks, all 3,407 unit tests, and all
  352 browser tests pass with no retries, with `main` and its dependency updates merged in.
  `audit:ci` and the `cli/` checks ran before this last fix, which changes neither.
