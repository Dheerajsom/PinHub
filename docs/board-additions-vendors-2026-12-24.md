# Board additions by vendor, 24 December 2026

Branch `feature/december-2026-boards`, on top of
[the first December pass](board-additions-2026-12-24.md). The catalog goes from
222 to 239 boards, and from 216 to 233 with a pin map.

This pass covers the vendors the first one did not examine: ST, Nordic, NXP, TI,
Renesas, WeAct, M5Stack, Waveshare, Heltec, Seeed, PJRC, and Arduino. A board
went in only when a vendor source gave the whole header and a second file or
drawing agreed. Where the second source is the vendor's own, the table says so.

## Boards added (17)

| Board | Vendor source for the header | Checked against |
| --- | --- | --- |
| ST NUCLEO-C562RE | UM3615 connector tables, MB2213 schematic | Zephyr, 22 of 22 signals |
| ST NUCLEO-C542RC | UM3615 connector tables, MB2213 schematic | Zephyr, 22 of 22 |
| ST NUCLEO-C092RC | UM3353 connector tables, MB2046 schematic | Zephyr, 22 of 22 |
| ST NUCLEO-U385RG-Q | UM3062 connector tables, MB1841 schematic | Zephyr, 20 of 22; D14 and D15 conflict |
| ST NUCLEO-WBA65RI | UM3448 connector tables, MB2130 schematic | Zephyr, 22 of 22 |
| NXP FRDM-MCXA346 | UM12348 Figure 13 | Zephyr, 22 of 22 Arduino signals. The motor-control row is in NXP's manual only |
| Seeed XIAO STM32C5 | Seeed wiki pin table | Zephyr, 16 of 16 numbered pads |
| Seeed XIAO nRF52840 Plus | Seeed wiki pin table and back drawing | Zephyr, 20 of 20 |
| Seeed XIAO ESP32-S3 Plus | Seeed wiki pin table and back drawing | arduino-esp32, 20 of 20 |
| WeAct RP2350B Core Board | Schematic and pinout drawing | CircuitPython, all 48 GPIO present; Pico SDK for the default buses |
| WeAct MSPM0G3507 Core Board | Schematic V1.0 | Printed pin names; Zephyr for the LED, key, serial, CAN, and SPI pins |
| WeAct STM32H523 Core Board | Schematic V1.0 | Printed pin names; Zephyr for the LED, key, and buses |
| WeAct STM32C552 Core Board | Schematic V1.0 | Printed pin names. Both are WeAct's; no independent source |
| WeAct ESP32-C5-A | Schematic | Printed pin names, and Espressif's ESP32-C5 datasheet for pin functions |
| Waveshare ESP32-C5-WIFI6-KIT | Pinout drawing | Waveshare schematic, and Espressif's datasheet for pin functions |
| Heltec WiFi LoRa 32 V4 | Datasheet header tables | V4.2 and V4.3 schematics, arduino-esp32 |
| Arduino Nano XL Link | Full pinout sheet | Schematic; ArduinoCore-zephyr, 34 of 36 names; A4 and A5 conflict |

Commits read: `zephyrproject-rtos/zephyr` `b69a664f1e7f`;
`espressif/arduino-esp32` `ceefc481fd87`; `adafruit/circuitpython`
`714a64a27989`; `raspberrypi/pico-sdk` `079c6f390236`;
`arduino/ArduinoCore-zephyr` `0e58ce8cfebb`. WeAct repositories: RP2350B
`5b165b5c0ad4`, MSPM0G3507 `a5ef7d57a147`, STM32H523 `99f46ea193cc`, STM32C5
`149fc7c4183b`, ESP32-C5-A `d5019f798056`. Record links are pinned to these.

## Conflicts between sources

Each of these is a warning in the record.

- **NUCLEO-U385RG-Q, D14 and D15.** ST's manual gives PB14 and PB13 for boards
  MB1841E and F, and PB7 and PB6 for MB1841D. Zephyr's default map has PB14 and
  PB13 the other way round. PinHub follows the manual.
- **Arduino Nano XL Link, A4 and A5.** Arduino's pinout sheet and schematic put
  them on PA12 and PA11. Its Zephyr core swaps the two. PinHub follows the sheet
  and schematic.
- **Arduino Nano XL Link, 5 V pin.** The pinout sheet calls it an input, the
  datasheet an output.
- **FRDM-MCXA346, A2.** Figure 13 and Zephyr say P2_7. Table 15 of the same
  manual says P2_8.
- **NUCLEO-C562RE and C542RC, D14.** UM3615 prints connector pin 8 for D14. It is
  pin 9; pin 8 is AREF.
- **NUCLEO-U385RG-Q, IOREF.** The manual says 3.3 V. The schematic ties it to the
  rail that jumper JP5 switches to 1.8 V.
- **XIAO STM32C5, PB14.** Seeed says D15, Zephyr says D18.
- **XIAO Plus boards.** Seeed marks extra pads as analog that the chips do not
  support as analog.

## Other facts that needed a warning

- **NUCLEO-WBA65RI:** ST warns against feeding 3.3 V or 5 V in from a shield.
- **FRDM-MCXA346:** VIN takes 5 to 9 V, and several MCU pins reach both the
  Arduino row and the motor-control row.
- **Waveshare ESP32-C5-WIFI6-KIT:** the last pin of each row is the battery line.
  The same place on the WeAct ESP32-C5-A is unconnected.
- **WeAct STM32H523 and STM32C552:** two pins differ between them, and neither is
  a drop-in Black Pill.
- **Heltec V4:** the LoRa amplifier control pin is GPIO46 on V4.2 and GPIO5 on
  V4.3. The R8 version is not covered.
- **XIAO nRF52840 Plus:** driving P0.14 high with a battery connected can damage
  P0.31 (D16).

## Other changes

- `src/lib/source-trust.ts` and `src/lib/vendor-domains.ts` register Heltec.
- **Drawings.** All 17 boards have a portrait, placed from the vendor's photos or
  board figures. The NUCLEO-WBA65RI has its own layout because a radio board
  covers the area where other Nucleo-64 boards have their ST-LINK section.
- `test/stm32-portraits.test.ts` used to require exactly one black button on each
  Nucleo-64. The C562RE, C542RC, and C092RC also have a small BOOT switch, so
  those three boards now expect two.

## Considered and left out

- **One source for the header:** XIAO nRF54LM20B (Zephyr only; Seeed's wiki page
  returned 404), Waveshare ESP32-C5-Zero (pinout drawing only, GPIO7
  unconfirmed), and TI LP-MSPM33C321A and LP-MSPM0G3519 (one schematic figure
  each).
- **Conflicting sources:** Renesas FPB-RA8E1. The manual and Zephyr disagree on
  D3 (P415 or P405) and A5 (P015 or P115).
- **No header table found:** Renesas EK-RA8P1, EK-RA8M2, and EK-RA4L1; TI
  LP-AM13E230.
- **Documents not reachable:** Nordic nRF54L15, nRF54LM20, nRF54LV10, nRF9151,
  and nRF93M1 kits, whose pages sit behind a bot check; Waveshare RP2350B-Plus-W,
  Core2350B, RP2350-Tiny, RP2350-One, and RP2350-PiZero, whose wiki returned 503.
- **M5Stack:** Stamp-S3A and Stamp-P4 have pinout images only, and Stamp-S3Bat's
  board connector was not compared. NanoC6, NanoH2, AtomS3R, and Unit C6L expose
  little more than a 4-pin Grove port.
- **Not fully checked:** Arduino VENTUNO Q and Nesso N1; Waveshare ESP32-H2-Zero,
  ESP32-P4-ETH, and ESP32-P4-WIFI6; the Heltec V4 R8.
- **Not examined:** the other 2025 and 2026 NXP FRDM boards, such as MCXA266,
  A366, A577, E247, E31B, L255, W23, and W72.
- **Nothing new:** PJRC, where Teensy 4.1 is still the latest board.

## Verification

- `npm run lint`, `npm run typecheck`, and `npm run build` pass. `npm test`: 119
  files, 3,172 tests. `npm run audit:ci` reports no blocking advisories.
- CLI: `check:boards` verifies 234 boards; lint, 151 tests, and build pass.
- Playwright against the production build, `--retries=0`: 245 of 245 pass.
- `test/december-2026-vendor-boards.test.ts` pins every header row of all 17
  boards and the warnings above.
- A separate script compared 11 of the finished records with the Zephyr,
  Arduino, and CircuitPython files. The only mismatches were the two pin
  conflicts listed above (U385RG-Q and Nano XL Link).
- Every link in the new records answered over HTTPS. The two NXP links were
  checked in a browser.
- Desktop, 1280 px, default colorway: all 17 pages loaded with no overflow or
  console errors, six in the light theme and 11 in the dark. All 17 drawings were
  looked at.
- **Mobile gate: not run.** The user waived the `mobile-mojo` check for this
  change. These pages were not reviewed at phone sizes, in either theme.
- Not checked: the other four colorways.

## Known limits

- No board was tested on a bench. Everything here comes from documents.
- The ST Morpho headers, the FRDM board's mikroBUS, Pmod, camera, and CAN
  connectors, and Heltec's GNSS socket are not mapped.
- Clock speeds are left out for the NUCLEO-C562RE, C542RC, and C092RC because
  they were not confirmed.
- The 17 boards have no auto-assign data in the pin planner and no prices.
- Portraits show the arrangement of the main parts, not exact dimensions.
- NXP's site answers 404 to command-line tools. Both NXP links open in a browser.
