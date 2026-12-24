# Board portraits · 16 December 2026

## Angled portraits · 23 December 2026

The 20 illustrations from before the December 16 change provided the angle
reference. The catalog now projects all 196 SVG models from the same direction.
The shortcuts, inspector and board heading show the component side or closed
case. A side facing away from the viewer hides its socket openings. Heights
are stylized. Use vendor mechanical drawings for clearances.

I matched all 196 catalog names to the reference rows below, checked the
rendered set in Chrome and compared the component lists with the documented
landmarks. The changes below supersede the earlier rows. The review covered
recognizable features and framing. Some references are family guides or
partial drawings, and some links required alternate copies. Exact part
placement and every revision could not be independently verified.

| Model | Evidence and changes |
| --- | --- |
| Arduino UNO Rev3 | [A000066 datasheet, component overview](https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf). Show both six-pin ICSP blocks as exposed posts. Keep the four female shield headers. |
| ESP32 DevKit V1 | [LAFVIN kit guide, p. 8](https://digizone.com.ve/wp-content/uploads/2023/03/ESP32-Basic-Starter-Kit-lafvin.pdf#page=8), a third-party example of the 30-pin carrier. Show the two switches flanking micro-USB and an unmarked bridge. Other carriers may differ. |
| ODROID-C4 | [Hardkernel C4](https://www.hardkernel.com/shop/odroid-c4/) and [connector photo](https://cdn.hardkernel.com/wp-content/uploads/2020/04/C4_board_h1.jpeg). Show the stock cooler, 40 posts, two USB 3 pairs above Ethernet, DC, OTG and HDMI. |
| ODROID-M1 | [Hardkernel M1](https://www.hardkernel.com/shop/odroid-m1-with-8gbyte-ram/) and [both faces](https://cdn.hardkernel.com/wp-content/uploads/2022/03/M1BoardAB-1.jpg). Use the 90 × 122 mm connector face, turned 180° with GPIO at right. Show the battery holder, ribbon sockets, USB 3 and USB 2 pairs. The processor and micro-USB are on the reverse. |
| ODROID-N2+ | [Hardkernel N2+](https://www.hardkernel.com/shop/odroid-n2-with-4gbyte-ram-2/) and [both faces](https://cdn.hardkernel.com/wp-content/uploads/2020/07/N2plusboarddetailha-1.jpg). Use the 90 × 90 mm PCB, turned 180° with GPIO at right. Show the RTC holder, two visible memory packages and four USB 3 sockets. The processor faces the underside heatsink. |

The pin maps keep their own coordinates. No pin assignments changed. The
SparkFun ESP32 Thing count discrepancy in the original review remains open.

### Compact catalog check

On phones, a shortcut can point beyond the first 16 rows. The inspector now
loads the page containing that row and jumps directly to distant results.
Smooth scrolling across rows with estimated heights could miss the inspector.
Tapping the shortcut of a board that is already open returns to its inspector.

On the production build, Chrome phone emulation covered 360 × 800, 390 × 844,
412 × 915 and 844 × 390 in both themes. All four shortcuts placed the detail
panel 16 px below the sticky header after scrolling settled. The review also
covered keyboard focus, returning to results, direct board links, the three
ODROIDs, the Teensy 4.1 header and zoom, and Pi 5 pin selection. No horizontal
overflow or runtime errors appeared. Pin pads can still be small in the
fit-to-screen view. Zoom brought the tested Teensy targets to at least 44 px.
Physical devices and safe areas were not tested.

## What changed

All 196 catalog identities now use the same inline SVG. The 20 WebPs are
gone. Shortcuts, the first inspector view and the board page paint the drawing
with their markup. No image fetch, lazy-loading threshold or theme-specific
asset is involved. The board has a shallow edge, a shaded mask, highlighted
metal connectors and gold contacts. Shadows follow the same light in both
themes. The drawing no longer invents nearby passives, vias, traces or a
contact count from the available space. Vendor marks have been removed from
the art. The separate vendor icon beside the name is unchanged.

The board page centres a cell sized from the framed SVG, including on narrow
screens where it used to be hidden. The inspector uses its own inline size.
The catalog still loads detail on demand. Identification SVGs are decorative
and contain no pin controls. Pi map geometry keeps its existing dimensions
and dedicated artwork. The sourced pin assignments and CLI data are unchanged.

## Replacements for the 20 renders

The links in the first column identify the reference used for each model.
Also checked Raspberry Pi's [processor revision guide](https://www.raspberrypi.com/documentation/computers/processors.html),
[computer hardware guide](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html),
[Pico layout comparison](https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html)
and [keyboard comparison](https://www.raspberrypi.com/documentation/computers/keyboard-computers.html).
Package text identifies the part, without reproducing printed markings.

On all eight full-size and compact Pi boards the 2 × 20 GPIO header runs
along the top. The six Pi 1–3 drawings have **micro-USB** at lower left, a
full-size HDMI socket, audio jack, display ribbon on the left and camera
ribbon by the lower edge. Each USB-A stack shows both openings. USB 3 inserts
are blue. Radio cans are separate from processor heat spreaders. Fine antenna
geometry, underside components and revision-dependent silkscreen are omitted.

| Board and source | Visible identification details and limits |
| --- | --- |
| [Raspberry Pi 1 Model A+](https://www.raspberrypi.com/products/raspberry-pi-1-model-a-plus/) | Micro-USB. Short 65 mm board, BCM2835, one USB-A 2.0, no Ethernet or radio can. |
| [Raspberry Pi 1 Model B+](https://www.raspberrypi.com/products/raspberry-pi-1-model-b-plus/) | Micro-USB. BCM2835, four USB-A 2.0 above lower-right Ethernet, no radio can. |
| [Raspberry Pi 2 Model B](https://www.raspberrypi.com/products/raspberry-pi-2-model-b/) | Micro-USB. Two USB 2.0 stacks above Ethernet. Left the processor unmarked because BCM2836 and BCM2837 variants exist. |
| [Raspberry Pi 3 Model A+](https://pip.raspberrypi.com/documents/RP-008331-DS-raspberry-pi-3-a-plus-product-brief.pdf) | Micro-USB. Short PCB, one USB-A 2.0, no Ethernet. BCM2837B0 heat spreader and separate RF shield. |
| [Raspberry Pi 3 Model B](https://www.raspberrypi.com/products/raspberry-pi-3-model-b/) | Micro-USB. Four USB-A 2.0 above Ethernet. No B+ shield or PoE posts. Left the CPU unmarked because early and late packages differ. |
| [Raspberry Pi 3 Model B+](https://datasheets.raspberrypi.com/rpi3/raspberry-pi-3-b-plus-product-brief.pdf) | Micro-USB. Four USB-A 2.0 above Ethernet, BCM2837B0 heat spreader, radio shield and separate 2 × 2 PoE header. |
| [Raspberry Pi 4 Model B](https://datasheets.raspberrypi.com/rpi4/raspberry-pi-4-datasheet.pdf) | USB-C and two micro-HDMI. Ethernet above USB 3 and USB 2 pairs. Audio, left DSI and lower CSI, BCM2711, radio shield and PoE posts. See mechanical figure 1. |
| [Raspberry Pi 5](https://datasheets.raspberrypi.com/rpi5/raspberry-pi-5-product-brief.pdf) | USB-C and two micro-HDMI. USB 2 then USB 3 pairs above Ethernet. Two lower camera/display sockets and a separate left PCIe ribbon. No audio jack. BCM2712, RP1, radio shield, fan socket, power button and PoE posts. |
| [Raspberry Pi Zero](https://www.raspberrypi.com/products/raspberry-pi-zero/) | v1.3 top view with CSI on the right, mini-HDMI, two micro-USB ports, microSD at left, BCM2835 and two rows of 20 bare holes. Earlier Zero boards can lack CSI. |
| [Raspberry Pi Zero W](https://www.raspberrypi.com/products/raspberry-pi-zero-w/) | Zero W with the same edge ports and 40 holes. BCM2835 and separate wireless IC. No Zero 2 W metal can. |
| [Raspberry Pi Zero 2 W](https://datasheets.raspberrypi.com/rpizero2/raspberry-pi-zero-2-w-product-brief.pdf) | RP3A0 and shield beside it, 40 bare holes, mini-HDMI, two micro-USB ports, left microSD and right CSI. |
| [Raspberry Pi Pico](https://pip-assets.raspberrypi.com/categories/610-raspberry-pi-pico/documents/RP-008309-DS-1-Pico-R3-A4-Pinout.pdf) | RP2040, micro-USB at left, two rows of 20 castellated pads, BOOTSEL below centre and three debug pads at the far end. No RF shield. |
| [Raspberry Pi Pico W](https://pip-assets.raspberrypi.com/categories/686-raspberry-pi-pico-w/documents/RP-008315-DS-1-PicoW-A4-Pinout.pdf) | RP2040 and radio can, micro-USB, two rows of 20, BOOTSEL and three debug pads inboard beside the can. Antenna area left clear. |
| [Raspberry Pi Pico 2](https://pip-assets.raspberrypi.com/categories/1005-raspberry-pi-pico-2/documents/RP-008301-DS-1-Pico-2-Pinout.pdf) | RP2350 on the shared non-wireless layout. Micro-USB, two rows of 20, BOOTSEL and three end debug pads. |
| [Raspberry Pi Pico 2 W](https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html) | RP2350 on the shared wireless layout. Micro-USB, two rows of 20, BOOTSEL, inboard debug pads and radio can. No guessed antenna trace. |
| [Raspberry Pi 400](https://datasheets.raspberrypi.com/rpi400/raspberry-pi-400-product-brief.pdf) | White top and red lower case, 286 × 122 mm proportions. The closed case hides BCM2711 and rear GPIO. |
| [Raspberry Pi 500](https://datasheets.raspberrypi.com/pi500/raspberry-pi-500-product-brief.pdf) | White case and key deck, 286 × 122 mm proportions. Rear port order differs from the 400. BCM2712 and rear GPIO hidden. |
| [Raspberry Pi 500+](https://pip.raspberrypi.com/documents/RP-009158-MM-raspberry-pi-500-plus-product-brief.pdf) | Wider 312 × 123.06 mm case with the larger mechanical key deck. No invented RGB pattern, exposed processor or rear header. |
| [Arduino UNO Rev3](https://content.arduino.cc/assets/A000066-full-pinout.pdf) | USB-B and barrel jack on the left, stepped outline, four holes, 10 + 8 and 8 + 6 sockets, two differently oriented 2 × 3 ICSP blocks, reset, capacitors and indicators. ATmega328P DIP and ATmega16U2. See also the [A000066 datasheet](https://docs.arduino.cc/resources/datasheets/A000066-datasheet.pdf). |
| [DOIT ESP32 DevKit V1 (30-pin)](https://www.espressif.com/sites/default/files/documentation/esp32-wroom-32_datasheet_en.pdf) | ESP32-WROOM-32 shield and PCB antenna per figure 7. The PinHub entry specifies micro-USB and two rows of 15. No official DOIT carrier drawing found. Omitted bridge, LEDs and switches. The [catalog layout reference](https://lastminuteengineers.com/esp32-pinout-reference/) is third-party. |

All three keyboard briefs show a rear 40-pin GPIO connector, USB-C power,
two micro-HDMI, two USB 3 Type-A, one USB 2 Type-A and Ethernet. They stay
out of the closed top view. Keycaps represent compact regional variants
without legends. Rear I/O and keyboard layouts should be checked on the
actual unit.

## Existing SVGs

These 176 entries use the same new material and framing rules. The linked
reference is the basis for the listed features. Checks varied by board.
For shared designs the hardware guide, documented connector count or family
drawing supports the listed landmarks. A row does not certify every component
or indicate that a photograph of every revision was available. Where counts
are shown for edge pads, they now come from explicit footprint data. The
renderer previously estimated them from pitch. Groups with no reliable count
use an unnumbered strip. Unchanged positions are approximate.

| Board and reference | Landmark reviewed, correction or source limitation |
| --- | --- |
| [Adafruit ESP32 Feather V2](https://learn.adafruit.com/adafruit-esp32-feather-v2/pinouts) | Feather rows, battery, USB-C, shield and antenna end. |
| [Adafruit ESP32-S2 Feather](https://learn.adafruit.com/adafruit-esp32-s2-feather/pinouts) | Feather rows, battery, USB-C, shield and antenna end. |
| [Adafruit ESP32-S3 Feather](https://learn.adafruit.com/adafruit-esp32-s3-feather/pinouts) | Feather rows, battery, USB-C, shield and antenna end. |
| [Adafruit Feather M0 Express](https://learn.adafruit.com/adafruit-feather-m0-express-designed-for-circuit-python-circuitpython) | Feather rows, micro-USB and prototyping area. |
| [Adafruit Feather M4 Express](https://learn.adafruit.com/adafruit-feather-m4-express-atsamd51/pinouts) | Feather rows, micro-USB and prototyping area. |
| [Adafruit Feather nRF52840 Express](https://learn.adafruit.com/introducing-the-adafruit-nrf52840-feather/pinouts) | Feather rows, micro-USB and radio can. |
| [Adafruit Feather RP2040](https://learn.adafruit.com/adafruit-feather-rp2040-pico/pinouts) | Asymmetric 16/12 Feather rows, battery socket, USB-C and RP package. |
| [Adafruit Feather RP2350](https://learn.adafruit.com/adafruit-feather-rp2350/pinouts) | Asymmetric 16/12 Feather rows, battery socket, USB-C and RP package. |
| [Adafruit Grand Central M4 Express](https://learn.adafruit.com/adafruit-grand-central/pinouts) | Shield outline, micro-USB and barrel jack. |
| [Adafruit ItsyBitsy M4 Express](https://learn.adafruit.com/introducing-adafruit-itsybitsy-m4) | 14 outer positions per edge and micro-USB. Extra end contacts omitted. |
| [Adafruit ItsyBitsy RP2040](https://learn.adafruit.com/adafruit-itsybitsy-rp2040/pinouts) | 14 outer positions per edge and micro-USB. Extra end contacts omitted. |
| [Adafruit KB2040](https://learn.adafruit.com/adafruit-kb2040/pinouts) | Purple board, 13 per edge, USB-C and small JST-SH. |
| [Adafruit Metro ESP32-S3](https://learn.adafruit.com/adafruit-metro-esp32-s3/pinouts) | USB-C, barrel jack, repositioned module and microSD in place of the generic socket. |
| [Adafruit Metro M4 Express](https://learn.adafruit.com/adafruit-metro-m4-express-featuring-atsamd51/pinouts) | Shield outline, micro-USB and barrel jack. |
| [Adafruit QT Py ESP32-C3](https://learn.adafruit.com/adafruit-qt-py-esp32-c3-wifi-dev-board/pinouts) | Seven per edge, USB-C and small JST-SH socket. Control positions depend on model. |
| [Adafruit QT Py ESP32-S2](https://learn.adafruit.com/adafruit-qt-py-esp32-s2/pinouts) | Seven per edge, USB-C and small JST-SH socket. Control positions depend on model. |
| [Adafruit QT Py ESP32-S3](https://learn.adafruit.com/adafruit-qt-py-esp32-s3/pinouts) | Seven per edge, USB-C and small JST-SH socket. Control positions depend on model. |
| [Adafruit QT Py RP2040](https://learn.adafruit.com/adafruit-qt-py-2040/pinouts) | Seven per edge, USB-C and small JST-SH socket. Control positions depend on model. |
| [Arduino Due](https://docs.arduino.cc/hardware/due) | Micro-USB shell and barrel. One USB on Leonardo, two on Zero and Due. |
| [Arduino GIGA R1 WiFi](https://docs.arduino.cc/resources/pinouts/ABX00063-full-pinout.pdf) | Mega format, USB-C, host and barrel sockets. Internal headers simplified. |
| [Arduino Leonardo](https://docs.arduino.cc/resources/pinouts/A000057-full-pinout.pdf) | Micro-USB shell and barrel. One USB on Leonardo, two on Zero and Due. |
| [Arduino Mega 2560 Rev3](https://docs.arduino.cc/resources/pinouts/A000067-full-pinout.pdf) | USB-B shell and stepped outline. Retained 2 × 18 end header and ATmega2560. |
| [Arduino Micro](https://docs.arduino.cc/resources/pinouts/A000053-full-pinout.pdf) | 17 positions per edge, micro-USB and far-end reset. |
| [Arduino MKR 1000 WiFi](https://docs.arduino.cc/hardware/mkr-1000-wifi/) | MKR footprint with 14 per edge and micro-USB. Shared radio silhouette. |
| [Arduino MKR WAN 1310](https://docs.arduino.cc/hardware/mkr-wan-1310) | 14 per edge, micro-USB and storage or radio landmark. |
| [Arduino MKR WiFi 1010](https://docs.arduino.cc/hardware/mkr-wifi-1010) | MKR footprint with 14 per edge and micro-USB. Shared radio silhouette. |
| [Arduino MKR Zero](https://docs.arduino.cc/hardware/mkr-zero) | 14 per edge, micro-USB and storage or radio landmark. |
| [Arduino Nano](https://docs.arduino.cc/resources/pinouts/A000005-full-pinout.pdf) | 15 per side, mini-USB shell, reset and end ICSP block. No radio. |
| [Arduino Nano 33 BLE](https://docs.arduino.cc/hardware/nano-33-ble/) | 15 per side, micro-USB, reset moved toward USB, shield at far end. Sensor population varies. |
| [Arduino Nano 33 BLE Sense](https://docs.arduino.cc/hardware/nano-33-ble-sense) | 15 per side, micro-USB, reset moved toward USB, shield at far end. Sensor population varies. |
| [Arduino Nano 33 BLE Sense Rev2](https://docs.arduino.cc/hardware/nano-33-ble-sense-rev2/) | 15 per side, micro-USB, reset moved toward USB, shield at far end. Sensor population varies. |
| [Arduino Nano 33 IoT](https://docs.arduino.cc/hardware/nano-33-iot) | 15 positions per edge, micro-USB and radio module. |
| [Arduino Nano ESP32](https://docs.arduino.cc/hardware/nano-esp32) | 15 pads per side, USB-C and end radio module. |
| [Arduino Nano Every](https://docs.arduino.cc/resources/pinouts/ABX00028-full-pinout.pdf) | 15 positions per edge, micro-USB, reset and ATmega4809. |
| [Arduino Nano Matter](https://docs.arduino.cc/resources/pinouts/ABX00112-full-pinout.pdf) | USB-C and two 15-position strips. R4 and Matter have distinct end components. |
| [Arduino Nano R4](https://docs.arduino.cc/resources/pinouts/ABX00142-full-pinout.pdf) | USB-C and two 15-position strips. R4 and Matter have distinct end components. |
| [Arduino Nano RP2040 Connect](https://docs.arduino.cc/hardware/nano-rp2040-connect) | 15 positions per edge, micro-USB and radio module. |
| [Arduino Nicla Sense ME](https://docs.arduino.cc/resources/pinouts/ABX00050-full-pinout.pdf) | Micro-USB and compact edge lands. Secondary pads omitted. |
| [Arduino Portenta H7](https://content.arduino.cc/assets/Pinout-PortentaH7_latest.pdf) | USB-C and MKR-format 14-position strips. Rear connectors hidden. |
| [Arduino Pro Mini](https://www.sparkfun.com/arduino-pro-mini-328-5v-16mhz.html) | Pro Mini format, 12 along each edge and no USB socket. SparkFun 328 variant. |
| [Arduino UNO Q](https://docs.arduino.cc/resources/pinouts/ABX00162-full-pinout.pdf) | UNO outline and USB-C, matrix and radio area. Secondary sockets simplified. |
| [Arduino UNO R4 Minima](https://docs.arduino.cc/hardware/uno-r4-minima) | USB-C, barrel and shield sockets on the revised outline. |
| [Arduino UNO R4 WiFi](https://docs.arduino.cc/hardware/uno-r4-wifi) | Moved radio can below USB and matrix below the target. Retained USB-C and barrel jack. |
| [Arduino Zero](https://docs.arduino.cc/resources/pinouts/ABX00003-full-pinout.pdf) | Micro-USB shell and barrel. One USB on Leonardo, two on Zero and Due. |
| [Banana Pi BPI-M2 Zero](https://docs.banana-pi.org/en/BPI-M2_Zero/BananaPi_BPI-M2_Zero) | Wider 2 × 20 strip, left microSD, radio can, mini-HDMI, two micro-USB and CSI. H3/H2+ package unmarked. |
| [Banana Pi BPI-M5](https://docs.banana-pi.org/en/BPI-M5/BananaPi_BPI-M5) | USB-C, full HDMI, audio, paired USB 3 stacks and lower-right Ethernet. |
| [BBC micro:bit V2](https://tech.microbit.org/hardware/edgeconnector/) | 5 × 5 matrix, two front buttons and five large edge contacts. |
| [BeagleBone AI-64](https://docs.beagleboard.org/boards/beaglebone/ai-64/01-introduction.html) | White connector face, two 2 × 23 headers with P9 moved inward, USB-C, DC, display, USB and Ethernet below. Removed the cooler on the other face. |
| [BeagleBone Black](https://docs.beagleboard.org/boards/beaglebone/black/index.html) | P8 and P9, each 2 × 23. Ethernet and power at one end, host socket opposite. |
| [BeagleY-AI](https://docs.beagleboard.org/boards/beagley/ai/01-introduction.html) | AM67A and radio, lower USB-C, micro-HDMI, two MIPI sockets and right host stacks above LAN. |
| [Coral Dev Board](https://coral.ai/docs/dev-board/datasheet/) | Fan and connector banks. Top view only. |
| [Digilent Arty A7](https://digilent.com/reference/_media/programmable-logic/arty-a7/arty-a7-e2-sch.pdf) | Four 2 × 6 Pmods, switches and buttons. Ethernet only on A7. |
| [Digilent Arty S7-50](https://digilent.com/reference/_media/reference/programmable-logic/arty-s7/arty-s7_rm.pdf) | Four 2 × 6 Pmods, switches and buttons. Ethernet only on A7. |
| [Digilent Basys 3](https://www.amd.com/content/dam/amd/en/documents/university/aup-boards/XUPBasys3/documentation/Basys3_rm_8_22_2014.pdf) | Four double-row Pmods, switches and seven-segment display. Basys manual hosted by AMD. |
| [Digilent Cmod A7-35T](https://digilent.com/reference/_media/reference/programmable-logic/cmod-a7/cmod_a7_rm.pdf) | 24 positions per side, micro-USB and 2 × 6 Pmod. |
| [Digilent Nexys A7-100T](https://digilent.com/reference/_media/reference/programmable-logic/nexys-a7/nexys-a7_rm.pdf) | Four double-row Pmods, switches and seven-segment display. Basys manual hosted by AMD. |
| [Digilent Zybo Z7-20](https://digilent.com/reference/_media/reference/programmable-logic/zybo-z7/zybo-z7_rm.pdf) | Double-row Pmods, switch bank and heat sink. |
| [ESP32-C3-DevKitC-02](https://docs.espressif.com/projects/esp-idf/en/v5.2/esp32c3/hw-reference/esp32c3/user-guide-devkitc-02.html) | Single micro-USB and 15 positions per side. Module can without branding. |
| [ESP32-C3-DevKitM-1](https://docs.espressif.com/projects/esp-idf/en/v5.2/esp32c3/hw-reference/esp32c3/user-guide-devkitm-1.html) | Single micro-USB and 15 positions per side. Module can without branding. |
| [ESP32-C5-DevKitC-1 v1.2](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c5/esp32-c5-devkitc-1/user_guide.html) | Dual USB-C housings and 16 positions per side. Removed module branding. |
| [ESP32-C6-DevKitC-1](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c6/esp32-c6-devkitc-1/user_guide.html) | Dual USB-C housings and 16 positions per side. Removed module branding. |
| [ESP32-C6-DevKitM-1](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c6/esp32-c6-devkitm-1/user_guide.html) | Dual USB-C and 15 positions per side. Removed module branding. |
| [ESP32-C61-DevKitC-1](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c61/esp32-c61-devkitc-1/user_guide.html) | Dual USB-C housings and 16 positions per side. Removed module branding. |
| [ESP32-DevKitC V4](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32/esp32-devkitc/user_guide.html) | 19 pads per side and micro-USB on the WROOM version. Module variants differ. |
| [ESP32-H2-DevKitM-1](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32h2/esp32-h2-devkitm-1/user_guide.html) | Dual USB-C and 15 positions per side. Removed module branding. |
| [ESP32-P4-Function-EV-Board](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32p4/esp32-p4-function-ev-board/user_guide.html) | Separated three Type-C sockets, Type-A and Ethernet on the I/O edge. J1 at top. |
| [ESP32-S2-DevKitM-1](https://docs.espressif.com/projects/esp-idf/en/v5.3/esp32s2/hw-reference/esp32s2/user-guide-devkitm-1-v1.html) | Micro-USB and 21 positions per side. Radio at the opposite end. |
| [ESP32-S2-Saola-1](https://docs.espressif.com/projects/esp-idf/en/v5.1/esp32s2/hw-reference/esp32s2/user-guide-saola-1-v1.2.html) | Micro-USB and 21 positions per side. Radio at the opposite end. |
| [ESP32-S3-DevKitC-1](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitc-1/user_guide_v1.1.html) | Two micro-USB ports and 22 pads per side. Removed module branding. |
| [ESP32-S3-DevKitM-1](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32s3/esp32-s3-devkitm-1/user_guide.html) | Two micro-USB ports and 22 pads per side. Removed module branding. |
| [ESP8684-DevKitM-1](https://docs.espressif.com/projects/esp-dev-kits/en/latest/esp32c2/esp8684-devkitm-1/user_guide.html) | Single micro-USB and 15 positions per side. Module can without branding. |
| [Flipper Zero](https://docs.flipper.net/zero/gpio-and-modules) | Case, display and physical controls. Concealed electronics omitted. |
| [Jetson Orin Nano Developer Kit](https://developer.nvidia.com/downloads/assets/embedded/secure/jetson/orin_nano/docs/jetson_orin_nano_devkit_carrier_board_specification_sp.pdf) | Figure 1-4. Header at right, two CSI sockets left, DC, DisplayPort, four USB 3 Type-A, Ethernet and USB-C along the bottom. Removed HDMI. [Kit layout](https://developer.nvidia.com/embedded/learn/jetson-orin-nano-devkit-user-guide/hardware_spec.html). |
| [Khadas VIM4](https://khadas.github.io/linux/vim4/hardware.html) | Moved 40-pin header to the bottom and USB-A, LAN, HDMI and Type-C to the top. Added lower micro-HDMI input and A311D2. |
| [Lattice CrossLink-NX Evaluation Board](https://www.latticesemi.com/products/developmentboardsandkits/crosslink-nxevaluationboard) | FPGA package and connector banks. Continuous strips where counts are unconfirmed. |
| [Lattice iCEstick Evaluation Kit](https://www.latticesemi.com/products/developmentboardsandkits/icestick) | USB stick outline, expansion banks and Pmod end. |
| [Lattice MachXO2 Breakout Board](https://www.latticesemi.com/products/developmentboardsandkits/machxo2breakoutboard) | Breakout field and main device. Prototyping pattern schematic. MachXO3L vendor manual via DigiKey. |
| [Lattice MachXO3 Starter Kit](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/1268/MachXO3L_StarterKit_UG.pdf) | Breakout field and main device. Prototyping pattern schematic. MachXO3L vendor manual via DigiKey. |
| [Lattice MachXO3D Breakout Board](https://www.latticesemi.com/products/developmentboardsandkits/machxo3d_breakout_board) | Breakout field and main device. Prototyping pattern schematic. MachXO3L vendor manual via DigiKey. |
| [Le Potato (AML-S905X-CC)](https://libre.computer/products/aml-s905x-cc/) | Two pairs of USB 2 sockets, micro-USB power, HDMI and Ethernet. |
| [Libre Computer Alta](https://libre.computer/products/aml-a311d-cc/) | USB-C and two USB 3 pairs. Uncovered SoC on Alta, heat sink on Solitude. |
| [Libre Computer Solitude](https://libre.computer/products/aml-s905d3-cc/) | USB-C and two USB 3 pairs. Uncovered SoC on Alta, heat sink on Solitude. |
| [Libre Computer Tritium H5](https://libre.computer/products/all-h3-cc/) | Two pairs of USB 2 sockets, micro-USB power, HDMI and Ethernet. |
| [LilyGO T-Display-S3](https://github.com/Xinyuan-LilyGO/T-Display-S3) | Screen face and USB-C. No interpretation of the concealed PCB. |
| [LOLIN D1 Mini](https://www.wemos.cc/en/latest/d1/d1_mini.html) | V4 layout with eight lands per side, USB-C and I²C socket. |
| [LOLIN S2 Mini](https://www.wemos.cc/en/latest/s2/s2_mini.html) | USB-C and eight outer positions per side. Additional inner pads omitted. |
| [Milk-V Duo](https://milkv.io/docs/duo/getting-started/duo) | 20 per edge, USB-C and ribbon connector in place of the extra IC. |
| [Milk-V Duo S (hardware V1.2+)](https://milkv.io/docs/duo/getting-started/duos) | J3/J4 as two 2 × 13 banks, Ethernet and USB-C. Vendor image labelled V1.1, used only for shared features. |
| [MSP430 LaunchPad (MSP-EXP430G2ET)](https://www.ti.com/lit/ug/slau772a/slau772a.pdf) | 20-pin LaunchPad headers and socketed target. |
| [NodeMCU DevKit v1.0 (ESP-12E)](https://github.com/nodemcu/nodemcu-devkit-v1.0) | Separated from the 38-pin DevKitC. Two 15-position rows and micro-USB. |
| [Nordic nRF52 DK](https://www.nordicsemi.com/Products/Development-hardware/nRF52-DK) | Development kit header banks and radio area. Shared silhouette only, no inferred header counts. |
| [Nordic nRF5340 DK](https://www.nordicsemi.com/Products/Development-hardware/nRF5340-DK) | Development kit header banks and radio area. Shared silhouette only, no inferred header counts. |
| [Nordic nRF9160 DK](https://www.nordicsemi.com/Products/Development-hardware/nRF9160-DK) | Development kit header banks and radio area. Shared silhouette only, no inferred header counts. |
| [nRF52840 DK](https://www.nordicsemi.com/Products/Development-hardware/nRF52840-DK) | Development kit header banks and radio area. Shared silhouette only, no inferred header counts. |
| [NVIDIA Jetson AGX Orin Developer Kit](https://developer.nvidia.com/assets/embedded/secure/jetson/agx_orin/jetson_agx_orin_devkit_carrier_board_specification_sp) | Closed thermal assembly. Carrier sockets hidden. |
| [NVIDIA Jetson Nano Developer Kit](https://developer.nvidia.com/embedded/dlc/jetson_nano_developer_kit_user_guide) | Right-hand 40-pin header, CSI pair, stacked HDMI/DP, four USB-A 3, Ethernet, micro-USB and barrel. Nano B01 has two camera connectors, A02 has one. |
| [NVIDIA Jetson Xavier NX Developer Kit](https://developer.nvidia.com/embedded/learn/get-started-jetson-xavier-nx-devkit) | Right-hand 40-pin header, CSI pair, stacked HDMI/DP, four USB-A 3, Ethernet, micro-USB and barrel. Nano B01 has two camera connectors, A02 has one. |
| [NXP FRDM-KL25Z Rev. E](https://www.nxp.com/docs/en/supporting-information/FRDM-KL25Z-Quick-Reference-Card.pdf) | Two USB housings and touch slider. No edge-ring controls. |
| [ODROID-C4](https://www.hardkernel.com/shop/odroid-c4/) | Heat sink and 40-pin header. Port housings simplified. |
| [ODROID-M1](https://www.hardkernel.com/shop/odroid-m1-with-8gbyte-ram/) | Expansion header and external ports. Simplified top-side layout. |
| [ODROID-N2+](https://www.hardkernel.com/shop/odroid-n2-with-4gbyte-ram-2/) | Expansion header and external ports. Simplified top-side layout. |
| [Orange Pi 3B](https://manuals.plus/m/711af093936e390e92d3899b2b13975b8ded4ba756c514921057a861d3e35e4e.pdf#page=13) | Added standalone 40-position strip from the registered header geometry. Vendor manual via mirror. |
| [Orange Pi 5](https://orangepi.vn/wp-content/uploads/2023/03/OrangePi_5_RK3588S_User-Manual_v0.7.pdf#page=16) | 26-position top strip added to the standalone view. Removed board name and silkscreen. RK3588S and V1.3.2 layout. Vendor manual via mirror. |
| [Orange Pi 5 Plus](https://orangepi.net/wp-content/uploads/2023/07/OrangePi_5_Plus_RK3588_user-manual_v1.5.1.pdf#page=15) | Added standalone 40-position strip from the registered header geometry. Vendor manual via mirror. |
| [Orange Pi Zero 2W](https://cdn.promelec.ru/upload/items/2026/11/10/ORANGE%20PI%20Zero%202W_.pdf) | Added standalone 40-position strip and mini-HDMI. Two USB-C sockets. Vendor drawing via mirror. |
| [Particle Argon](https://docs.particle.io/reference/datasheets/wi-fi/argon-datasheet/) | Feather rows, battery and micro-USB. Simplified shield without printed identifiers. |
| [Particle Boron](https://docs.particle.io/reference/datasheets/b-series/boron-datasheet/) | Feather rows, battery and micro-USB. Simplified shield without printed identifiers. |
| [Particle Photon 2](https://docs.particle.io/reference/datasheets/wi-fi/photon-2-datasheet/) | Feather footprint, battery and micro-USB. Replaced generic antenna trace with RF socket. |
| [Quartz64 Model B](https://wiki.pine64.org/wiki/Quartz64) | Added USB-C and retained generic host housings. Individual connector revisions unresolved. |
| [Radxa ROCK 3A (hardware V1.3/V1.31)](https://docs.radxa.com/en/rock3/rock3a/hardware-design/hardware-interface) | RK3568, left ribbon, lower USB-C, HDMI and audio, right-side host and LAN. |
| [Radxa ROCK 5B](https://docs.radxa.com/en/rock5/rock5b/hardware-design/hardware-interface) | Moved the USB pairs and Ethernet to the bottom edge. Added USB-C, audio, an HDMI housing and RK3588 spreader. Based on v1.45. |
| [Radxa ZERO 3E](https://docs.radxa.com/en/zero/zero3/hardware-design/hardware-interface) | Corrected 40-position header span, two USB-C and micro-HDMI. Distinguished the 3E Ethernet jack from the 3W radio. |
| [Radxa ZERO 3W](https://docs.radxa.com/en/zero/zero3/hardware-design/hardware-interface) | Corrected 40-position header span, two USB-C and micro-HDMI. Distinguished the 3E Ethernet jack from the 3W radio. |
| [ROCKPro64](https://wiki.pine64.org/wiki/ROCKPro64) | Moved Ethernet, DC and HDMI to the left and USB housings to the right. Added ribbon sockets and RK3399 spreader. |
| [Seeed Studio BeagleBone Green](https://wiki.seeedstudio.com/BeagleBone_Green/) | Cape header pair, Ethernet, USB-A and two Grove sockets. |
| [Seeed Studio reTerminal](https://wiki.seeedstudio.com/reTerminal/) | Case, display and physical controls. Concealed electronics omitted. |
| [Seeed Studio XIAO ESP32-C5](https://wiki.seeedstudio.com/xiao_esp32c5_getting_started/) | Seven per edge, USB-C, end buttons and RF socket. |
| [Seeed Studio XIAO ESP32C3](https://wiki.seeedstudio.com/XIAO_ESP32C3_Getting_Started/) | Seven per edge, USB-C, end buttons and RF socket. |
| [Seeed Studio XIAO ESP32C6](https://wiki.seeedstudio.com/xiao_esp32c6_getting_started/) | Seven per edge, USB-C, ceramic antenna and RF connector. |
| [Seeed Studio XIAO ESP32S3](https://wiki.seeedstudio.com/xiao_esp32s3_getting_started/) | Seven per edge, USB-C, mezzanine and RF socket. No camera fitted. |
| [Seeed Studio XIAO MG24](https://wiki.seeedstudio.com/xiao_mg24_getting_started/) | Seven per edge, USB-C, ceramic antenna and RF connector. |
| [Seeed Studio XIAO nRF52840](https://wiki.seeedstudio.com/XIAO_BLE/) | Seven per edge, USB-C and ceramic antenna. Shared front view. |
| [Seeed Studio XIAO nRF54L15](https://wiki.seeedstudio.com/xiao_nrf54l15_sense_getting_started/) | Seven per edge, two controls and RF socket. Reviewed front only. |
| [Seeed Studio XIAO nRF54LM20A](https://wiki.seeedstudio.com/xiao_nrf54lm20a_getting_started/) | Seven per edge, two controls and RF socket. Reviewed front only. |
| [Seeed Studio XIAO RA4M1](https://wiki.seeedstudio.com/getting_started_xiao_ra4m1/) | Seven pads per edge, USB-C, shield and end controls. Removed vendor and board text. |
| [Seeed Studio XIAO RP2040](https://wiki.seeedstudio.com/XIAO-RP2040/) | Seven pads per edge, USB-C, shield and end controls. Removed vendor and board text. |
| [Seeed Studio XIAO RP2350](https://wiki.seeedstudio.com/xiao_rp2350_arduino/) | Seven pads per edge, USB-C, shield and end controls. Removed vendor and board text. |
| [Seeed Studio XIAO SAMD21](https://wiki.seeedstudio.com/Seeeduino-XIAO/) | Seven per edge, USB-C and reset pads. No vendor text. |
| [Seeed XIAO ESP32S3 Sense](https://wiki.seeedstudio.com/xiao_esp32s3_getting_started/) | Seven per edge and stacked camera board. Camera intentionally above base components. |
| [Seeed XIAO nRF52840 Sense](https://wiki.seeedstudio.com/XIAO_BLE/) | Seven per edge, USB-C and ceramic antenna. Shared front view. |
| [Silicon Labs xG24 Explorer Kit](https://www.silabs.com/documents/public/user-guides/ug533-xg24-ek2703a.pdf) | UG533, corrected Type-C debug port. Removed assumed edge pads. |
| [SparkFun ESP32 Thing](https://learn.sparkfun.com/tutorials/esp32-thing-hookup-guide) | Micro-USB and battery. Guide says 20 per edge, PinHub maps 14 per edge. Omitted individual portrait contacts pending reconciliation. |
| [SparkFun Pro Micro](https://www.sparkfun.com/products/12640) | Classic micro-USB version with 12 lands per edge and ATmega32U4. |
| [SparkFun Pro Micro RP2040](https://learn.sparkfun.com/tutorials/pro-micro-rp2040-hookup-guide) | 12 per side, USB-C, Qwiic, RP2040 and two controls. |
| [SparkFun RedBoard Artemis ATP](https://learn.sparkfun.com/tutorials/hookup-guide-for-the-sparkfun-redboard-artemis-atp/all) | Changed USB shell to Type-C and restored barrel jack. Mega-format outline. |
| [SparkFun RedBoard Qwiic](https://www.sparkfun.com/products/15123) | Shield footprint, barrel and micro-USB. Connector details simplified. |
| [SparkFun RedBoard Turbo](https://learn.sparkfun.com/tutorials/redboard-turbo-hookup-guide) | Shield footprint, barrel and micro-USB. Connector details simplified. |
| [SparkFun Thing Plus ESP32 WROOM USB-C](https://learn.sparkfun.com/tutorials/esp32-thing-plus-usb-c-hookup-guide/all) | Feather-format rows, battery and USB-C. RP2040 storage or ESP32 radio per guide. |
| [SparkFun Thing Plus RP2040](https://learn.sparkfun.com/tutorials/rp2040-thing-plus-hookup-guide/all) | Feather-format rows, battery and USB-C. RP2040 storage or ESP32 radio per guide. |
| [StarFive VisionFive 2](https://doc-en.rvspace.org/VisionFive2/Quick_Start_Guide/VisionFive2_QSG/board_apperance.html) | 40-pin header and USB-C at the top, two Ethernet jacks and host housings along the bottom, side ribbons and JH7110. |
| [STM32 Nucleo-C031C6](https://www.st.com/en/evaluation-tools/nucleo-c031c6.html) | Nucleo-64 morpho and shield frame, debugger and switch locations. Generic debugger branding removed. |
| [STM32 Nucleo-F072RB](https://www.st.com/en/evaluation-tools/nucleo-f072rb.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-F091RC](https://www.st.com/en/evaluation-tools/nucleo-f091rc.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-F103RB](https://www.st.com/en/evaluation-tools/nucleo-f103rb.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-F303K8](https://www.st.com/en/evaluation-tools/nucleo-f303k8.html) | Nucleo-32 footprint with 15 per side and end reset. Shared package outline. |
| [STM32 Nucleo-F303RE](https://www.st.com/en/evaluation-tools/nucleo-f303re.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-F334R8](https://www.st.com/en/evaluation-tools/nucleo-f334r8.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-F401RE](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-F411RE](https://www.st.com/en/evaluation-tools/nucleo-f411re.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-F446RE](https://www.st.com/en/evaluation-tools/nucleo-f446re.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-G071RB](https://www.st.com/en/evaluation-tools/nucleo-g071rb.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-G0B1RE](https://www.st.com/en/evaluation-tools/nucleo-g0b1re.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-G431KB](https://www.st.com/en/evaluation-tools/nucleo-g431kb.html) | Nucleo-32 footprint with 15 per side and end reset. Shared package outline. |
| [STM32 Nucleo-G431RB](https://www.st.com/en/evaluation-tools/nucleo-g431rb.html) | Nucleo-64 morpho and shield frame, debugger and switch locations. Generic debugger branding removed. |
| [STM32 Nucleo-G474RE](https://www.st.com/en/evaluation-tools/nucleo-g474re.html) | Nucleo-64 morpho and shield frame, debugger and switch locations. Generic debugger branding removed. |
| [STM32 Nucleo-H503RB](https://www.st.com/en/evaluation-tools/nucleo-h503rb.html) | Nucleo-64 morpho and shield frame, debugger and switch locations. Generic debugger branding removed. |
| [STM32 Nucleo-H753ZI](https://www.st.com/resource/en/user_manual/um2407-stm32h7-nucleo144-boards-mb1364-stmicroelectronics.pdf) | UM2407, Zio and morpho rows, bottom USER, USB, Ethernet and RESET. Removed debugger branding. |
| [STM32 Nucleo-L053R8](https://www.st.com/en/evaluation-tools/nucleo-l053r8.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-L073RZ](https://www.st.com/en/evaluation-tools/nucleo-l073rz.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-L152RE](https://www.st.com/en/evaluation-tools/nucleo-l152re.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32 Nucleo-L432KC](https://www.st.com/en/evaluation-tools/nucleo-l432kc.html) | Nucleo-32 footprint with 15 per side and end reset. Shared package outline. |
| [STM32 Nucleo-L476RG](https://www.st.com/en/evaluation-tools/nucleo-l476rg.html) | Nucleo-64 shield sockets, 2 × 19 morpho strips, switches and debugger section. Shared [UM1724 drawing](https://www.st.com/resource/en/user_manual/um1724-stm32-nucleo64-boards-mb1136-stmicroelectronics.pdf), with G0 placement based on the product family. Removed debugger branding. |
| [STM32F103C8T6 "Blue Pill"](https://www.st.com/resource/en/datasheet/stm32f103c8.pdf) | ST confirms the MCU only. No canonical Blue Pill manufacturer layout. PinHub records two 20-position rows and micro-USB. [STM32-base layout](https://stm32-base.org/boards/STM32F103C8T6-Blue-Pill.html) is third-party. |
| [STM32F4 Discovery](https://www.st.com/resource/en/user_manual/um1472-discovery-kit-with-stm32f407vg-mcu-stmicroelectronics.pdf) | UM1472, two 2 × 25 headers, switches and audio/OTG end. |
| [Teensy 3.2](https://www.pjrc.com/store/teensy32.html) | 14 lands per edge, micro-USB and program button. |
| [Teensy 4.0](https://www.pjrc.com/store/teensy40.html) | 14 lands per edge, micro-USB and program button. |
| [Teensy 4.1](https://www.pjrc.com/store/teensy41.html) | 24 lands per side, micro-USB, RT1062, host and Ethernet footprints, program button and microSD repositioned from the top photo. |
| [Teensy LC](https://www.pjrc.com/store/teensylc.html) | 14 lands per edge, micro-USB and program button. |
| [Terasic DE10-Lite](https://www.terasic.com.tw/cgi-bin/page/archive.pl?CategoryNo=234&Language=English&No=1021&PartNo=4) | Six digits, ten switches and expansion header. |
| [TI LP-MSPM0G3507](https://www.ti.com/tool/LP-MSPM0G3507) | LaunchPad debugger end and target headers. Small jumpers omitted. |
| [Tiva C TM4C123G LaunchPad](https://www.ti.com/lit/pdf/spmu296) | LaunchPad debugger end and target headers. Small jumpers omitted. |
| [Waveshare RP2040-Zero](https://www.waveshare.com/wiki/RP2040-Zero) | USB-C, two buttons and nine long-edge lands per side. End and rear pads omitted. |
| [Waveshare RP2350-Plus](https://www.waveshare.com/wiki/RP2350-Plus) | USB-C and two 20-position rows. |
| [Waveshare RP2350-Zero](https://www.waveshare.com/wiki/RP2350-Zero) | USB-C, two buttons and nine long-edge lands per side. End and rear pads omitted. |
| [WeAct Black Pill (STM32F411CE)](https://github.com/WeActStudio/WeActStudio.MiniSTM32F4x1) | Two 20-position rows, USB-C and SWD edge. Board variants differ. |
| [Wio Terminal](https://wiki.seeedstudio.com/Wio-Terminal-Getting-Started/) | Case, display and physical controls. Concealed electronics omitted. |

## What remains uncertain

These drawings identify boards at catalog size. They omit underside parts,
legends, connector internals and much of the secondary circuitry. Positions,
shell profiles and antenna shapes are simplified. For mechanical clearances,
use the vendor drawing for the exact revision. Use the sourced pin map for
electrical connections.

- The DOIT carrier and generic Blue Pill lack a confirmed manufacturer
  drawing for the particular board. The module or MCU has a manufacturer
  reference. The carrier layout references in their rows are third-party.
- Some rows rely on a family guide, a mirrored manual or a different
  revision's shared features. In particular, the Milk-V Duo S photo shows
  v1.1 and the catalog targets v1.2+. I could not independently verify every
  component or connector position on every revision.
- [SparkFun's ESP32 Thing guide](https://learn.sparkfun.com/tutorials/esp32-thing-hookup-guide)
  shows 20 positions on each edge. PinHub maps 14 per edge. The portrait
  leaves the rows uncounted. The catalog discrepancy needs separate review
  before relying on that entry for wiring.

## Verification

The comparison uses the production build of `ae6f62d` as the baseline.
Chrome screenshots at 1440 × 930 covered Common boards, the detail panel
and board headings in both themes. I selected Pi 3 B, Pi 5, Pico W, UNO
Rev3, DOIT DevKit V1, Nucleo-F401RE, Teensy 4.1, Jetson Orin Nano Developer
Kit and XIAO RP2040 in the catalog and checked their individual pages.

The Teensy cell changed from 317 × 253 to 333 × 111 CSS pixels at that
width. The drawing occupied 82% of the new cell width. Pi 5 occupied 88%,
XIAO RP2040 83% and Pico W 84%. Measurements use the painted SVG group
inside the cell. The outer SVG always spans the cell.

| Chrome viewport | Teensy width as a share of its cell, both themes |
| --- | ---: |
| 1024 × 800 | 77.2% |
| 1440 × 900 | 82.0% |
| 360 × 800 | 80.3% |
| 390 × 844 | 81.4% |
| 412 × 915 | 82.1% |
| 844 × 390 | 84.0% |

The Teensy portrait was fully visible on first view at all six sizes with
no horizontal page overflow. These were browser viewport checks. No physical
device testing was performed. The user waived the separate mobile-mojo review
because the skill and sweep script were unavailable.

- `npm run lint`, `npm run typecheck` and `npm run build` passed.
- `npm test` passed all 2,885 tests in 113 files. Coverage includes all 196
  inline portraits, absence of controls and pin keys, the six micro-USB
  corrections, port counts, header counts and separate Pi map geometry.
  There are no raster assets left to size-check.
- `npm --prefix cli run check:boards` verified 191 generated records.
- With port 3100 clear, `CI=1 npx playwright test --retries=0` passed all
  214 tests in 2.2 minutes, including the first-view and long-board checks.

## Follow-up · 17 December 2026

A review found that removing the WebPs left one reference behind. From
72rem up, the planner's board picker used
`/portraits/raspberry-pi-pico.webp` as a CSS background, so the request
returned 404 and the art vanished without an error.

- The picker now draws the same inline Pico through `PortraitArt`, which
  shares the framing of `BoardPortrait`. It stays hidden, without pointer
  input, and out of print. Below 72rem it is not displayed, as before.
- New Vitest cases fail without the fix. One checks that every root-relative
  `url()` in `src/**/*.css` exists in `public/`. The other checks that the
  picker renders the hidden inline drawing with no portrait request.
- At 1440 × 900 in both themes the drawing measured 300 × 131 px. It sits
  157 px clear of the 42rem text column and ends above the quick picks. No
  `/portraits/` request and no console errors. At 1024 px it is not displayed.
- `npm run lint`, `npm run typecheck`, `npm test` (2,887 tests),
  `npm run build` and `CI=1 npx playwright test --retries=0` (214 tests)
  passed.
- The mobile-mojo gate ran on the production build at 360 × 800,
  390 × 844, 412 × 915 and 844 × 390, in both themes, and found no new
  defects. The planner art was not displayed at any phone size. Planner
  search, picking a result and picking a quick pick all reached the
  workspace. The Pico portrait rendered unclipped in the catalog inspector
  and on its board page. No page overflowed, no console errors appeared and
  nothing requested `/portraits/`. Emulation cannot check real-device safe
  areas.
- Not fixed, because this change didn't touch them: pin pads on the board
  page's pin map measure 18 × 18 px, and the planner's inline "Board finder"
  link is 43 px tall, 1 px under the 44 px target.
