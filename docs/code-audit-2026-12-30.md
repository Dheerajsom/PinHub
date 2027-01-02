# Search audit, 2026-12-30

Branch `feature/whats-new`. Ordinary searches were tried against the catalog's 253
boards, and the ones that failed were fixed.

## Findings and changes

| # | Finding | Change |
| --- | --- | --- |
| 1 | "raspberry pi pinout" listed six boards by other makers and no Raspberry Pi, because "pinout" had to appear in the record. | "pinout", "pin map", "pin diagram", and the like are dropped unless they are the whole search. |
| 2 | "5V tolerant no wifi" listed eight Wi-Fi boards that are not 5 V tolerant: any "no" in the search denied the tolerance. | A denial belongs to the word after it. "no wifi" leaves out boards that state Wi-Fi. |
| 3 | "arduino no wifi" listed only boards with Wi-Fi. | Same change. |
| 4 | "wifi" found 10 boards and "Wi-Fi" 100; "riscv" 2 and "RISC-V" 32; "canbus" none and "can bus" 17, four of them on the English word "can". | Each has one spelling inside the search. CAN bus finds the 52 boards that record CAN. |
| 5 | "ardiuno" and "raspbery pi" found nothing. | A word no board matches is corrected to the nearest name, maker, or interface, and the list says so. Never a word with a digit. |

The rules are in `docs/DESIGN.md`, section 7, and the code in `src/lib/search-words.ts`
and `src/lib/board-search.ts`. The list, its counts, the header, and the board pickers
read a search the same way, except that only the catalog and Compare correct spelling.

## Before and after

556 searches were compared: every board name, maker, and processor, plus common
words. 543 give the same boards in the same order. The other 13 are the spellings and
phrases above, or a processor name containing "RISC-V".

The comparison caught three faults in the first version, now tested: "Pi-compatible"
matched "Pico", "no boot" listed nearly every board, and "sipeed", a maker, was
corrected to "speed".

## Verification

- Lint, typecheck, `audit:ci`, `check:boards`, and the production build pass; 3,381 unit
  tests pass, 38 of them new. The tests for findings 1 to 5 failed before the change.
- All 343 browser tests pass against the production build with no retries, 5 of them new
  (`e2e/search-words.spec.ts`).
- Looked at by eye: the catalog dark at 1440 px and light at 390 px, Compare light at
  390 px, and Fab Purple at 1366 px (the catalog light, Compare dark). No sideways
  overflow and no console errors from these pages. No real phone was used, and
  `mobile-mojo` was not run.

## Known limits

- "no wifi" means the record does not list Wi-Fi. It does not prove a board has none.
- "gpio 27", with a space, is still read as two words. "gpio27" is a pin search.
- A short name matches inside other words, so "pi 5" lists many boards after the right ones.
- Boards that match equally well are listed by name, so "raspberry pi" opens on the Pi 1
  Model A+ and not the Pi 5.
- The `ph` command has its own search and is not changed.
