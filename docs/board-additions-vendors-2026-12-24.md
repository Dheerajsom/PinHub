# Board additions by vendor, 24 December 2026

Branch `feature/december-2026-boards`, on top of
[the first December pass](board-additions-2026-12-24.md). The catalog goes from
222 to 239 boards, and from 216 to 233 with a pin map. A
[follow-up pass on 25 December](#follow-up-pass-25-december-2026) rechecked the
boards this pass left out and added 14 of them, taking the catalog to 253
boards, 247 with a pin map.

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
  V4.3. The R8 version has its own record, added in the follow-up pass.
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

This list is the state after the follow-up pass. Boards that pass added are
marked as such; the rest are still out, with the reason found on 25 December.

- **Added in the follow-up pass:** Waveshare RP2350-One, RP2350-Tiny,
  RP2350B-Plus-W, ESP32-H2-Zero, ESP32-C5-Zero, ESP32-P4-ETH, and
  ESP32-P4-WIFI6; NXP FRDM-MCXA266 and FRDM-MCXA366; Arduino VENTUNO Q; Heltec
  WiFi LoRa 32 V4 R8; M5Stack Stamp-S3Bat and Stamp-S3A; Renesas EK-RA4L1.
- **One source for the header:** Waveshare RP2350-PiZero (only the schematic
  maps the 40-pin header, and its GPIOs do not follow the Raspberry Pi
  numbering, so a second source matters); TI LP-MSPM0G3519 and LP-MSPM33C321A
  (the user guides have no pinout figure or table, only the schematic); Renesas
  EK-RA8P1 (manual table only; Zephyr has no Arduino map for it and the design
  package needs a MyRenesas login); Renesas EK-RA8M2 (manual table; Zephyr maps
  only its mikroBUS socket); NXP FRDM-MCXL255 (quick-start guide only; Zephyr
  has no header map and the manual needs an NXP login).
- **Conflicting sources:** Renesas FPB-RA8E1. The manual and Zephyr still
  disagree on D3 (P415 or P405) and A5 (P015 or P115), and the schematic that
  could settle it needs a MyRenesas login. NXP FRDM-MCXW72: the quick-start
  guide puts D8 on PTC0, Zephyr on PTC4, and no third source opens. Arduino
  Nesso N1: the pinout sheet puts GPIO2 (D2) on HAT pin 4 and GPIO6 (D3) on pin
  5; the datasheet swaps them. TI LP-AM13E230: revisions E1 and E2 route
  different MCU pins to the BoosterPack header, and the user guide's S4 and S6
  switch tables still describe E1 (PA24, PA25, PB0) while the E2 schematic and
  pinout card use PA11, PA12, and PA24.
- **Positions not confirmed:** Waveshare Core2350B. The wiki moved to
  `wiki/Core2350B0`; its drawing lists pads by GPIO number with leader lines
  too fine to trace, so only the schematic fixes each pad. M5Stack Stamp-P4:
  the pin map shows six pads on the USB edge, the schematic lists seven there
  (pad 42 is GND), and the dimension drawing shows more castellations.
- **Documents need a login:** NXP FRDM-MCXA577, FRDM-MCXE247, FRDM-MCXE31B, and
  FRDM-MCXW23. Their user manuals download only after an NXP sign-in, and no
  public quick-start guide with a header map was found.
- **No vendor page:** Seeed XIAO nRF54LM20B. Seeed's wiki documents only the
  XIAO nRF54LM20A; the B exists only as a Zephyr board.
- **Not checked:** the Nordic nRF54L15, nRF54LM20, nRF54LV10, nRF9151, and
  nRF93M1 kits. Their user guides now open in a browser, but they give pin
  functions, not header positions. The schematics are in hardware-file zips on
  nordicsemi.com, which answers command-line tools with a bot check and would
  need a browser download. Neither was attempted.
- **Too few pins to map (earlier pass):** M5Stack NanoC6, NanoH2, AtomS3R, and Unit
  C6L expose little more than a 4-pin Grove port.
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

## Follow-up pass, 25 December 2026

Same branch. This pass rechecked every board listed as left out above, under
the same rule: a vendor document that opens and maps the whole header, and a
second file or drawing that agrees pin by pin. Minor conflicts became warnings;
any conflict that could cause miswiring, or anything unconfirmed, kept a board
out. The catalog goes from 239 to 253 boards, and from 233 to 247 with a pin
map.

### Boards added (14)

| Board | Vendor source for the header | Checked against |
| --- | --- | --- |
| Waveshare RP2350-One | Wiki pinout drawing | Schematic, 36 of 36 pads; Pico SDK board file for the default buses |
| Waveshare RP2350-Tiny | Wiki pinout drawing | Schematic, 36 of 36 pads; Pico SDK board file |
| Waveshare RP2350B-Plus-W | Wiki pinout drawing | Schematic, 40 of 40 pins and 15 of 15 back pads; Zephyr for the ADC, LED, and PSRAM pins |
| Waveshare ESP32-H2-Zero | Wiki pinout drawing | Schematic, 18 of 18 pads and 4 of 4 test points |
| Waveshare ESP32-C5-Zero | Pinout drawing on docs.waveshare.com | Schematic (Waveshare's GitHub), 18 of 18 pads and 4 test points; arduino-esp32 variant |
| Waveshare ESP32-P4-ETH | Wiki pinout drawing | Schematic, 40 of 40 pins plus the USB and PoE headers; Zephyr for I2C and Ethernet pins |
| Waveshare ESP32-P4-WIFI6 | Wiki pinout drawing | Schematic, 40 of 40 pins plus the USB header and C6 pads; Zephyr for I2C |
| NXP FRDM-MCXA266 | Quick-start guide J1-J4 tables | Zephyr, 22 of 22 Arduino signals. The FRDM row is in NXP's guide only |
| NXP FRDM-MCXA366 | Quick-start guide J1-J4 tables | Zephyr, 22 of 22 Arduino signals. The FRDM row is in NXP's guide only |
| Arduino VENTUNO Q | Full pinout sheet | Schematic, 38 of 38 pins; ArduinoCore-zephyr has the same MCU pins but numbers D20 and D21 the other way round |
| Heltec WiFi LoRa 32 V4 R8 | Datasheet J2 and J3 tables | V4.3.2 schematic, 36 of 36 pins; arduino-esp32 variant |
| M5Stack Stamp-S3Bat | Docs page connector table and pin map | Schematic, 42 of 42 pins |
| M5Stack Stamp-S3A | Pin map | Schematic v0.3.3, 28 of 28 pads |
| Renesas EK-RA4L1 | User's manual Table 21 | Zephyr, 22 of 22 Arduino signals |

Commits read: `zephyrproject-rtos/zephyr` `f285ae545bc1`;
`espressif/arduino-esp32` `ceefc481fd87`; `raspberrypi/pico-sdk`
`079c6f390236`; `arduino/ArduinoCore-zephyr` `0e58ce8cfebb`;
`waveshareteam/ESP32-C5-Zero` `0dc2567a8774`. Record links are pinned to these.

How the documents were read: schematic PDFs were rendered and read page by
page, and connector nets were traced to MCU pins where the header symbol names
nets rather than ports (VENTUNO Q, LP-AM13E230). NXP's site refuses
command-line tools, so its quick-start guides were read in Chrome's PDF viewer;
nothing was downloaded through the browser.

### Conflicts between sources

Each of these is a warning in the record.

- **Arduino VENTUNO Q, D20 and D21.** Arduino's pinout and schematic put SDA
  (PH12) on JDIGITAL pin 17 as D20 and SCL (PH11) on pin 18 as D21. The
  Arduino Zephyr core numbers PH11 as D20. PinHub follows the sheet and
  schematic.
- **Waveshare ESP32-C5-Zero, RGB LED.** The pinout drawing says GP29, which the
  ESP32-C5 does not have. The schematic and the Arduino core say GPIO27.
- **Heltec V4 R8, GPIO40.** The datasheet says to drive it high to turn on Ve.
  The schematic's P-channel switch and the Arduino core make it active low.
- **Heltec V4 R8, GPIO37.** The datasheet says to drive it high before reading
  the battery. On the ESP32-S3R8 that pin belongs to the octal PSRAM, and the
  schematic wires the divider straight to GPIO1.
- **Waveshare RP2350B-Plus-W, PSRAM select.** Zephyr's board notes say GPIO0;
  Zephyr's own pin setup and Waveshare's schematic say GPIO47.
- **Waveshare RP2350-One and RP2350-Tiny, GPIO23.** The Pico SDK board files
  name it a power-supply mode pin, copied from the Pico. Both boards use an
  LDO and route GPIO23 to a pad.

### Other facts that needed a warning

- **Heltec V4 R8:** GPIO26 and GPIO33 to GPIO37 reach the headers but belong to
  the octal PSRAM (Espressif's ESP32-S3 datasheet). The LED, Ve, and GNSS power
  pins differ from the plain V4, though the header layout is the same.
- **RP2350B-Plus-W:** the Pico's GP26-GP28 places carry GPIO40-GPIO42.
- **FRDM-MCXA266 and A366:** VIN takes 5 to 9 V, and several MCU pins reach both
  socket rows.
- **ESP32-P4-ETH:** the PoE header's RJ pins come from the Ethernet jack.
- **VENTUNO Q:** A0 and A1 are not 5 V tolerant; A4 and A5 have no I2C; the
  header power outputs are limited to 2.8 A.
- **EK-RA4L1:** D0-D13 are unusable while the segment LCD is in use, VIN is not
  connected, and RESET is switched by S4-7, which is off by default.
- **Stamp-S3Bat:** G47 and G48 are shared with the M5PM1 power chip's I2C bus.
- **Stamp-S3A:** the RGB LED stays dark until G38 turns on its supply.

### Other changes

- `src/lib/source-trust.ts` registers Renesas and M5Stack; `vendor-domains.ts`
  registers Renesas.
- All 14 boards have a portrait, placed from the vendor's photo, pinout drawing,
  or board figure. FRDM-MCXA266 and A366 reuse the FRDM-MCXA346 socket layout,
  which Zephyr shares across the three boards.
- The plain Heltec V4 record now points to the R8 entry instead of saying the R8
  is not covered.
- `test/board-family-art.test.tsx` counts one more dual-edge module and 13 more
  separate connector diagrams.
- `test/december-2026-follow-up-boards.test.ts` pins every header row of the 14
  boards, the Zephyr Arduino maps for the NXP boards, and the warnings above.

### Verification

- `npm run lint`, `npm run typecheck`, and `npm run build` pass. `npm test`: 120
  files, 3,237 tests. `npm run audit:ci` reports no blocking advisories.
- CLI: `check:boards` verifies 248 boards; lint, 151 tests, and build pass.
- Playwright against the production build, `--retries=0`: 245 of 245 pass.
- Every non-NXP link in the 14 records answered 200 over HTTPS (41 links). The
  NXP product pages and quick-start guides were opened in Chrome.
- Desktop, 1280 px: all 14 pages loaded with no overflow or console errors in
  both themes, and the VENTUNO Q, Stamp-S3A, and EK-RA4L1 pages also in the
  fab-purple colorway in both themes. The drawings were looked at.
- Mobile gate (`mobile-mojo`, audit only), at 360 x 800, 390 x 844, and 412 x 915
  in both themes, plus 844 x 390 for the VENTUNO Q, ESP32-P4-ETH, and
  FRDM-MCXA266 pages and the fab-purple colorway for the VENTUNO Q and EK-RA4L1:
  0 overflow, 0 console errors, chips and pin rows at least 44 px, and catalog
  search reaches every new board. One new defect was found and fixed: "D4 / CAN
  TX" and "D5 / CAN RX" were cut off in the 80 px Signal column at 360 px. They
  are now "D4" and "D5", with the CAN names as aliases, and a test keeps the
  JDIGITAL labels short. The recheck passed. Older issues it noted on every
  board (ellipsised source-link names, the chip row scrolling sideways, the
  readout shifting the table on first tap) are not caused by this change. Not
  checked: real devices, safe-area insets, and focus rings.

### Known limits

- No board was tested on a bench. Everything here comes from documents.
- Not mapped: the RP2350-Tiny's FPC socket and user-mode pads; the Stamp-S3A's
  back LCD connectors; the Heltec R8's four extra pins (listed in the notes);
  the FRDM boards' mikroBUS, Pmod, camera, and FlexIO LCD headers; the EK-RA4L1's
  Pmod, mikroBUS, Grove, Qwiic, and breakout headers; the VENTUNO Q's 40-pin MPU
  header, JMISC, JOMEGA, Qwiic, and camera connectors.
- For the Waveshare boards and the M5Stack Stamps, both sources are the
  vendor's own (drawing and schematic). The Pico SDK, Zephyr, and arduino-esp32
  files cover only some pins of those boards.
- The FRDM row on the NXP boards rests on NXP's quick-start guides alone; their
  user manuals need an NXP sign-in.
- The 14 boards have no auto-assign data in the pin planner and no prices.
- Portraits show the arrangement of the main parts, not exact dimensions.

## Verification pass, 25 December 2026

All 57 boards on this branch were checked again against vendor documents and
board support files. No pin assignment was wrong. These records changed:

- **ESP32-H2-Zero, GPIO25** and **Stamp-S3Bat, G3** are now marked as strapping
  pins. Each can select the JTAG source at reset, but only once an eFuse has
  been burned (Espressif's ESP32-H2 datasheet section 3 and ESP32-S3-PICO-1
  datasheet section 2.3).
- **RP2350-One, RP2350-Tiny, and RP2350B-Plus-W** no longer say "not 5 V
  tolerant". Raspberry Pi's RP2350 datasheet calls the GPIOs 5 V tolerant while
  powered and 3.3 V failsafe when not, and Waveshare states no limit. The pages
  still say to treat them as not 5 V tolerant.
- **RP2350 erratum E9** (A2 stepping) is now a warning on all nine new RP2350
  boards. Seven lacked it: those three, the three SparkFun boards, and the WeAct
  RP2350B.

Tests in `test/december-2026-follow-up-boards.test.ts` cover each change. Lint,
typecheck, 3,240 unit tests, the dependency audit, the build, and the CLI checks
pass. The nine changed pages loaded without overflow or console errors at
1440 x 900, 360 x 800, 390 x 844, 412 x 915, and 844 x 390 in both themes. The
full `mobile-mojo` gate was not rerun.

### Older boards with the same gaps

Seven boards already in the catalog were corrected the same way:

- **Pico 2, Pico 2 W, Feather RP2350, RP2350-Plus, and RP2350-Zero** no longer
  say "not 5 V tolerant".
- **Pico 2, Pico 2 W, RP2350-Plus, RP2350-Zero, and XIAO RP2350** now warn about
  erratum E9.
- **ESP32-H2-DevKitM-1** marks GPIO25 as a strapping pin.

This also turned up wrong text. Pico 2, Pico 2 W, RP2350-Plus, and RP2350-Zero
reused the notes of the RP2040 board whose pads they share, so their pages
called the chip an RP2040. The RP2350-Zero page also said GP23 to GP25 are used
internally; Waveshare's drawing puts GP17 to GP25 on back pads. These boards now
have their own notes and still share the pin data. Pad names on the RP2350-Plus
and RP2350-Zero were compared with Waveshare's drawings and match.

`test/catalog-integrity.test.ts` checks all four rules across the whole catalog.
After this change 3,244 unit tests and 245 browser tests pass, and the seven
pages, plus the Pico and RP2040-Zero, loaded cleanly in the same five sizes and
both themes.

### Waveshare Zero power pads

The RP2040-Zero and RP2350-Zero records numbered the power pads 21 = 5V,
22 = GND, 23 = 3V3. Waveshare's schematics give P1 pin 21 as 3V3, 22 as GND, and
23 as the 5 V supply on both boards, and its pinout drawings show the same
order. The pad names were right, but anyone counting pads would have swapped the
supplies. Both records now follow P1, name the edges correctly, and say that
GP17 to GP25 are on back pads. The RP2040-Zero schematic link was dead and now
points to the file Waveshare's wiki links.

### Checks before release

With `main` merged in: lint, typecheck, 3,248 unit tests, the dependency audit,
the build, the CLI checks (248 boards, 151 tests), and 245 of 245 browser tests
with no retries.

The `mobile-mojo` gate ran on 28 board pages: the 17 vendor-pass boards that had
skipped it, seven corrected boards, and four from the first pass. At 360 x 800,
390 x 844, 412 x 915, and 844 x 390 in both themes there was no overflow and no
console error, and three other colorways were clean. Search, filters, zoom, pin
taps, Compare, and the planner worked. It found nothing that blocks release. One
existing limit shows more often now: at 360 px the 80 px Signal column cuts off
long names, such as `RSHUNT_CURB_N` on the FRDM-MCXA346. Source links were not
opened, and no real phone was used.
