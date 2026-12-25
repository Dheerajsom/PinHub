# Board additions, 24 December 2026

Branch `feature/december-2026-boards`, from `main` at `fdb0094`. The catalog
goes from 196 to 222 boards, and from 190 to 216 with a pin map.

A board went in only when a vendor source gave its whole header and a second
file, table, or drawing agreed. Where that second source is not independent of
the vendor, the record says so.

## Boards added

### Single-board computers (13)

| Board | Vendor source for the header | Checked against |
| --- | --- | --- |
| Orange Pi Zero 3W | `wiringOP` `readall.c` | Orange Pi manual v1.0 and pin figure. No independent source |
| Orange Pi Zero 4 | `wiringOP` | Orange Pi manual and pin figure. No independent source |
| Orange Pi 4 Pro | `wiringOP` | Orange Pi manual and pin figure. No independent source; pins 15 and 18 conflict and follow the manual |
| Orange Pi 5 Pro | `wiringOP` | Adafruit Blinka 10.6.0, 28 of 28 signal pins |
| Orange Pi 5 Ultra | `wiringOP` | Orange Pi manual, and Blinka 10.6.0 on 28 of 28 pins (some Blinka names are swapped) |
| Orange Pi RV2 | `wiringOP` | Orange Pi manual; pin 3's GPIO number conflicts |
| Radxa Cubie A5E | Radxa GPIO table | Radxa's Allwinner device tree, 27 of 28; pin 37 is analog |
| Radxa Cubie A7A | Radxa GPIO table | Radxa's Allwinner device tree, 28 of 28 |
| Radxa Cubie A7Z | Radxa GPIO table | Device tree, and the V2.00 schematic's header sheet |
| Radxa ROCK 4D | Radxa GPIO table | Armbian Rockchip kernel device tree, 28 of 28 |
| Radxa ROCK 5T | Radxa V1.2 table | Armbian Rockchip kernel device tree, 27 of 28; pin 22 is analog |
| Radxa Dragon Q6A | Radxa GPIO table | Mainline Linux device tree, 28 of 28 |
| Banana Pi BPI-F3 | Banana Pi header table | Adafruit Blinka 10.6.0, 17 of 17 |

Commits: `wiringOP` `0bb861127a77`; `radxa/allwinner-device` `8b70700afdca`
(A5E) and `79d54f44e141` (A7A, A7Z); `armbian/linux-rockchip` `0717bb9334f3`;
`torvalds/linux` `a79543c10b20`.

### Microcontroller boards (13)

Pad order comes from the vendor's Eagle or KiCad PCB file, except on the S31.
A separate parser read all 12 files again and gave the same order.

| Board | GPIO numbers checked against |
| --- | --- |
| Adafruit Feather ESP32-C6 | CircuitPython, arduino-esp32 |
| Adafruit ItsyBitsy ESP32 | CircuitPython |
| Adafruit QT Py CH32V203 | WCH Arduino variant |
| Adafruit Metro RP2350 | CircuitPython, Pico SDK |
| Adafruit Metro ESP32-P4 Hydra | CircuitPython |
| Adafruit Fruit Jam | CircuitPython, Pico SDK |
| SparkFun Thing Plus ESP32-C5 | arduino-esp32; GPIO0, 7, 26, and 28 are in the PCB file only |
| SparkFun Thing Plus ESP32-C6 | arduino-esp32; GPIO8 to 11, 15, 18, and 22 are in the PCB file and schematic only |
| SparkFun Thing Plus RP2350 | CircuitPython, Pico SDK |
| SparkFun Pro Micro RP2350 | CircuitPython, Pico SDK |
| SparkFun IoT RedBoard RP2350 | Pico SDK for the default buses; D2 to D9 and A0 to A5 are in the PCB file and silkscreen only |
| SparkFun IoT RedBoard ESP32-P4 | arduino-esp32 |
| ESP32-S31-Function-CoreBoard-1 | Espressif's table, schematic, and silkscreen agree on all 40 pins. No outside source covers every pin |

## Facts that needed a warning

- **Both SparkFun IoT RedBoards** run the analog row A5 to A0 from the VIN end,
  the reverse of an Arduino Uno. The warning is first in each record, and the
  form factor keeps them out of the Arduino shield filter.
- **ROCK 5T pin 22** is an analog input with a 1.98 V maximum. Its V2.01 board
  moves pins 27 and 28.
- **Cubie A7A and A7Z** look alike but differ on 11 header pins.
- **Orange Pi RV2 and BPI-F3** share a processor family and a 26-pin header but
  swap pins 7 and 12.
- **Orange Pi Zero 4** has a second, 13-pin header that is not mapped.
- **Thing Plus RP2350** hardware v10 has a reversed LiPo connector.
- **Metro RP2350** has a switch that swaps TX and RX.
- **Metro ESP32-P4 Hydra** puts 3.7 to 4.2 V on its VCC pin on battery power.
- **ItsyBitsy ESP32** D5 is output only, at up to 6 V.
- **ESP32-S31** GPIO36 picks the flash voltage at reset and is on the header.
- The Radxa Cubie A7Z product brief gives no GPIO voltage. Its V2.00 and V1.11
  schematics show 3.3 V rails on every header bank.

## Other changes

- `src/lib/source-trust.ts` registers Orange Pi's GitHub organization
  (`orangepi-xunlong`). `orangepi.org` does not answer over HTTPS, so PinHub
  cannot link it for these boards.
- **Search.** "pi5" matched the Orange Pi 5, 5 Plus, 5 Pro, and 5 Ultra as well
  as the Raspberry Pi 5, all with the same score, so the alphabet put four
  Orange Pis first. A one-point tie-breaker now favors a name that ends with
  the typed model number. `test/board-search.test.ts` covers it.
- **Drawings.** All 26 boards have a portrait. The 15 boards with a two-row
  header along one edge are drawn to scale with their numbered contacts, from
  vendor photos and, for the Fruit Jam, its PCB file. Ports that stick out past
  the frame are cut short.

## Orange Pi source links (follow-up, same day)

- `https://www.orangepi.org/` still refused connections on port 443 when
  rechecked. The site answers over plain HTTP only, which PinHub does not link.
- `orangepi.net` calls itself an "Official Distributor" and part of T&T Trading
  Company Ltd, so it is no longer registered as an official Orange Pi domain.
  The Orange Pi 5 manual PinHub linked there now returns 404.
- The Orange Pi 5, 5 Plus, 3B, and Zero 2W records now link their own user
  manual (v2.4, v2.0, v1.9, and v1.3). Each file sits in the Google Drive folder
  that the board's support page on orangepi.org links as "User Manual". Drive
  links keep the third-party badge, because anyone can publish there.
- The official source on all ten Orange Pi records is the `wiringOP` table in
  Orange Pi's own GitHub account. The Orange Pi 5 did not link it before.
- All 16 distinct links on Orange Pi records answered with HTTP 200 over HTTPS.
  The manuals were matched by file name and folder; their pages were not read.
- `test/source-trust.test.ts` covers the hosts, manuals, and trust labels.
- That change left every pin map alone; the next section corrects one.
- Checks: lint, typecheck, 3,083 unit tests, audit, build, the CLI checks (217
  boards, 151 tests), and 245 of 245 browser tests against the production build.

## Orange Pi 5 pin map correction (follow-up, same day)

PinHub's older Orange Pi 5 map had wrong GPIO names on three pins. Orange Pi's
`wiringOP` (`physToGpio_5`) and Adafruit Blinka 8.70.0 (`orangepi5.py`) agree on
the corrected names. The Linux RK3588 pin-control file gives the functions; it
also showed that the PWM channels on pins 16 and 24 were swapped.

| Pin | Was | Now |
| --- | --- | --- |
| 16 | GPIO1_D4, PWM11 | GPIO1_D3, PWM1 |
| 24 | GPIO1_A3, PWM1 | GPIO1_C4, PWM11 |
| 26 | GPIO1_A2, PWM1 | GPIO1_A3, PWM1 |

`test/pin-reference.test.tsx` now holds all 17 GPIO lines to the `wiringOP`
table. The other 14 already matched. The change was not tested on a board.

## Considered and left out

- **Conflicting sources:** Banana Pi BPI-M4 Zero (header pins 15, 22, and 36
  disagree in a way that could cause miswiring).
- **One source or none for the header:** Orange Pi 6, 6 Plus, 5 Max, O1, and
  AIFLY; Radxa Orion O6 and O6N.
- **No vendor pad order read:** LOLIN C3 Mini and S3 Mini, Pimoroni Pico Plus 2
  and Tiny 2350, Unexpected Maker's FeatherS3 and S31 boards.
- **Same header as a listed board:** ESP32-P4X-Function-EV-Board.
- **Separate PCB, not checked:** the PoE version of the SparkFun ESP32-P4
  RedBoard.
- **No reachable page:** ESP32-H4, H21, and E22 kits.
- **Not examined:** 2026 boards from ST, Nordic, NXP, TI, Renesas, WeAct,
  M5Stack, Waveshare, Heltec, Seeed, PJRC, and Arduino.

## Verification

- `npm run lint`, `npm run typecheck`, and `npm run build` pass. `npm test`: 118
  files, 3,071 tests. `npm run audit:ci` reports no blocking advisories.
- CLI: `check:boards` verifies 217 boards; lint, 151 tests, and build pass.
- Playwright against the production build, `--retries=0`: 245 of 245 pass.
- `test/december-2026-boards.test.ts` pins every header row of all 26 boards,
  the supply pins, and the warnings above.
- All 92 distinct links in the new records answered with HTTP 200.
- Desktop, 1280 px: all 26 pages in the dark theme with no overflow or console
  errors; six in the light theme and one in the light fab-purple colorway.
- Mobile gate (`mobile-mojo`, Chrome emulation): pass, no new defects. A
  48-run sweep covered six pages at 360 x 800, 390 x 844, 412 x 915, and
  844 x 390 in both themes. All 26 pages also loaded at 390 (dark), 360
  (light), and 844 (dark). Search, pin selection, zoom, compare, favorites,
  planner, and link journeys ran on a sample of boards.
- Seen by the gate in shared, unchanged code: numbered contacts on the
  whole-board drawings are 6 to 11 px in portrait and 3.4 px on the BPI-F3 at
  844 x 390 (6 px and 8 px on the older Orange Pi 5). The connector chart below
  each drawing zooms to 45 px. Long names are cut short on Compare at 360 px.
- Not checked: real phones, on-screen keyboards, and colorways on mobile.

## Known limits

- No board was tested on a bench. Everything here comes from documents.
- The 26 boards have no auto-assign data in the pin planner and no prices.
- Portraits show the arrangement of the main parts, not exact dimensions.
- Alternate functions on Linux boards depend on the overlay in use.
- On the Orange Pi 5, `readall.c` labels pins 8 and 10 as RXD and TXD, the
  reverse of PinHub, Adafruit Blinka, and the Linux RK3588 pin-control file.
