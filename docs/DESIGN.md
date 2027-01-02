# PinHub Design Overhaul Proposal

A complete UI/UX direction for PinHub: a searchable, source-backed pinout
catalog for dev boards, SBCs, and microcontrollers. This document is the
reference for implementing the redesign; the "Roadmap" section at the end
orders the work. Phase 1 items are implemented in this repository.

---

## 1. Product Direction

PinHub should feel like a bench instrument, not a website: a dense,
always-ready lookup surface where an engineer lands mid-task ("which pin is
SDA on the Pico?"), gets the answer in under ten seconds, and trusts it enough
to wire against. The redesign keeps the catalog as the first screen and makes
three things unmistakable at every level of the UI: **where the data came
from** (official vs third-party provenance on every link and pin map),
**what can damage hardware** (warnings surfaced at scan time, not buried in a
detail tab), and **that the pin map is the product** (the interactive
connector map is the visual and interactive center of the board view, with
static and dynamic presentations of the same source-backed data). Everything
decorative is subordinate to lookup speed: the vendor-mark backdrop stays behind
opaque panels, motion is enhancement-only, and every chip, badge, and color
encodes a real electrical or provenance fact.

## 2. Information Architecture

```
┌ Header ──────────────────────────────────────────────────────┐
│ Logo · Pin Maps Tools Prices · Search · Updates · theme gear GH│
├ Platforms ──────────────────── Filters · Favorites · sort ───┤
│ (Filters)  │ Boards      │ Selected board                    │
│ docked     │ · name      │ name · actions                    │
│ only while │ · platform  │ pin map         │ portrait, specs │
│ open       │ · voltage   │ (tabs)          │ cautions, price │
└────────────┴─────────────┴───────────────────────────────────┘
  Footer: disclaimer + catalog stats
```

- **Header** — the one bar every page wears, pinned, with the board search
  (§26). Below `lg` it also holds the Filters button and its count. Active
  filters never change its height.
- **The bench** (§27): the controls, the list, and the selected board in one
  frame from `lg` up. Filters open beside the list with per-option counts; see
  §7 for the menu and token controls.
- **Board page** (`/boards/[id]`) — one page per board: identity and specs
  beside the "Before you wire" cautions (always before the map), then the
  full-width pin workbench for deep inspection, then why it matters, sources,
  price, and similar boards (§28, §29). The workbench has one filter row,
  **Show pins** (recorded functions, alternates included), which narrows the
  table and dims the drawing's other pads together; the role colours appear
  as a passive key under the drawing. `/pinout/[id]` permanently redirects
  here (see section 21).
- **Favorites** — localStorage-backed, star on every row + global filter.
- **Mobile** — same DOM, single column: the header stays pinned, filters
  collapse behind the toggle, detail panel stacks below results with a
  "Back to results" escape hatch and reduced-motion-aware scroll on select.
  `scroll-padding-top` follows the header's height (`--header-h`), so identity
  and return navigation stay visible.

## 3. Homepage Layout

The first screen **is** the catalog. No hero, no marketing copy.

- **Search**: in the header (§26). Its placeholder says what it understands.
  Token-scored ranking: word-boundary name hits > name substring > vendor/
  family/processor > category/tags/interfaces > description/warnings, so
  "pi" ranks Raspberry Pi above boards that merely list SPI. `Enter` selects
  the top result; `↑/↓` walk the selection without leaving the field;
  `Esc` clears.
- **Result rows**: compact cards; the selected one is filled (§27). Row anatomy: vendor logo · board name · compact wiring-caution count ·
  "No in-app map" only when a map is absent · mono `vendor · category · logic level` ·
  two-line description · up to 7 interface chips + overflow count · star.
  Warnings are therefore visible **at scan time**, before selection.
- **Selected board panel**: identity block (vendor mark, name, family),
  4-row spec sheet (Processor / Logic / Power / Format), then the
  **Before you wire** panel — the board's cautions with, as its footer, a
  link to the highest-authority source (Pinout > Schematic > Datasheet >
  Manual > Docs); all recorded cautions stay visible — then the pin map
  tabs, highlights, and the source list with per-link provenance badges.
- **Trust communication**: green = data present and vendor-official
  (Official badge); orange = caution (warning counts, the
  "Before you wire" panel); neutral zinc = third-party or metadata. The footer repeats the disclaimer on every screen.

## 4. Visual Design System

**Palette** (roles, not decoration — dark and light themes with a system default):

The table gives the dark foundations of Workbench, the default colorway; the
other colorways (section 23) replace the surfaces and the accent. "Cyan" in
this document means the accent, which the `cyan-*` utilities carry in every
colorway. Light mode
uses opaque white and cool-gray surfaces, dark text, and the same semantic
color families. Every interface tone, including neutral fallback labels such as CSI/PCIe, must have
readable text against its actual surface in both themes.

| Token | Value | Role |
| --- | --- | --- |
| `--background` | `#101622` | page base |
| `--panel` | `#192232` | raised opaque card (`.surface-panel`) |
| `--well` | `#121a29` | recessed nested surface (`.surface-well`) |
| header/bar | `#142039` / `--panel` | chrome strips |
| accent (`--signal`) | `cyan-300`, remapped to `#8ab2ff` (light: `#254fce`) | interaction: selection fills, links, the line under the current tab; never an outline (§27) |
| trust | emerald-400 | data present / official provenance |
| caution | orange-300 | warnings, verify affordances |
| favorite | amber-300 | the one deliberately loud control |
| price | green-300 `#86efac` | board cost (`.ph-price-*`), kept apart from emerald |
| text | white / zinc-200 / zinc-400 / zinc-500 | 4-step hierarchy |

Pin-role colors are a separate 13-hue scale (power red, ground zinc, GPIO
emerald, I2C blue, SPI amber, UART sky, ADC violet, DAC rose, PWM fuchsia,
debug lime, system orange, alt teal, reserved stone) defined once in
`board-visual/roles.ts` and reused by chips, SVG pads, legend, and table so
every rendering of a pin agrees.

- **Background**: the catalog's vendor marks (`CircuitBackground`, layout in
  `background-field.ts`) scattered through the desktop gutters in quiet
  monochrome, plus a cursor probe. Where a mouse rests on bare background (no
  panel under it), a soft cyan light follows it. Inside it the nearby marks
  return to color and a field of bus bytes shows through: I2C writes to common
  parts, address bytes in the I2C role ink, and a hidden ASCII message. Marks
  load from Google's favicon service like `VendorLogo`, so no logo files ship.
  Both are hidden below 1024px, and the probe needs a fine hovering pointer. The
  marks also stay hidden, and so are never requested, below the first width
  that shows one: 1505px, or 1905px on the catalog, whose marks sit 200px
  further out. All widgets are opaque — no glass/blur.
- **Typography**: Geist (UI), Geist Mono (pin labels, numbers, metrics —
  anything an engineer might transcribe), Space Grotesk (wordmark and main
  headings), Chivo Mono (static pin-map annotations only).
  Scale: 24/18/16/14/12/11/10px; uppercase + `tracking-[0.14–0.18em]` for
  section labels.
- **Spacing**: Tailwind 4px base; rows `p-4`, panels `p-4`–`p-5`, chip gaps
  `1.5`, column gap `5`.
- **Radius**: `rounded` (chips) → `rounded-md` (inputs, wells) →
  `rounded-lg` (panels). Nothing pill-shaped except pin pads (circles).
- **Buttons**: quiet borders (`border-white/10`) that firm up on hover
  (`--edge-hover`) and fill when pressed; the Favorites control is the single high-emphasis button.
- **Chips**: 11px, bordered, tinted at ~10–15% alpha; every color maps to a
  meaning listed above.
- **Icons**: lucide, 12–16px, functional only (search, filter, star, shield,
  copy, external-link, cpu). No decorative filler.
- **States**: empty = dashed-border panel + reset action; queued pin map =
  dashed panel explaining the source-backed import policy; loading = static
  SSG (no spinners on the catalog); errors surface inline in the panel that
  failed.

## 5. Pin Map UX

Two presentations of one dataset, behind a persisted segmented control:

- **Static** — the dense scannable map, and the view boards open in unless
  the reader chooses otherwise. Dual-row connectors render as a dark header
  strip in the middle of the map: numbered role-colored pads, pin 1 square, and
  a line in the role color from each pad to its label, with aliases outside it.
  Grouped connectors render as labeled auto-fill grids.
  Legend shows only roles present. Connector notes (strap pins, tolerances)
  sit under the map. A **Copy table** action exports the connector as a
  Markdown table including aliases and notes.
- **Dynamic** — the interactive board diagram (`board-visual/`): SVG board
  artwork with pads anchored from the same pinout data (build-time
  validation keeps anchors and data in sync). Hover/focus raises the pad,
  draws a leader line, and shows the label; click/Enter pins the selection
  and fills the inspector with role, aliases, and note. Pads are real
  buttons: `Tab`/arrow navigable with visible focus rings.
- **Dynamic maps.** The catalog panel, inspector and full board page open with
  the complete board fitted to the available space. **Zoom to touch size**
  reveals the selected pin, or the first pin when none is selected. The
  enlarged drawing keeps its full height and pans sideways inside its own
  viewport, so a vertical swipe on it always scrolls the page; there is never
  a second vertical scroller to get trapped in. **Fit whole board**
  restores the overview and preserves the selection. The pin picker and
  Raspberry Pi connector list also support selection from the overview.
- **A tap on a small pad zooms to it.** Fitted pads are often under 20 px on a
  phone and cannot grow without overlapping, so a touch takes the nearest pad
  within 22 px and opens the drawing on it at touch size (`padAtTouch`). A
  wrong pick is then plain to see and its neighbours are 44 px. At touch size
  a tap only selects, and a mouse click never zooms.
- **Each pad is one control.** Where a level connector diagram repeats the pads
  of the board picture, the diagram's pads are the buttons. The picture is a
  single labelled image to keyboards and screen readers, and its pads remain a
  mouse and touch shortcut (`pointerOnly`).
- **Connector diagrams pan and zoom.** A board whose pins are drawn on a
  separate connector diagram keeps its product illustration above, and the
  diagram sits on its own canvas (`ConnectorDiagramCanvas`). The mouse wheel
  zooms about the pointer; a drag with the left, middle or right button pans,
  as in a PCB editor. A drag never selects a pad; a click still does. At the
  whole-diagram view, zooming out with the wheel scrolls the page instead,
  and a finger scrolls the page. Once zoomed in, one finger pans and two
  fingers pinch. **−**, **+**, **Zoom to touch size** and **Fit diagram**
  cover the same moves, and the focused canvas takes `+`, `−`, `0` and the
  arrow keys. A pad picked from the list or focused by keyboard is brought
  into view.
- **Every zoomable label reads left to right.** Nothing a reader zooms into
  turns its text on its side. A board drawing that can only fit its labels
  sideways (a 2×N header along the top edge, shield headers along the long
  edges, edge fingers) hands zooming to a level connector chart
  (`readableDiagramFor`): 40-pin headers become the familiar odd/even pin
  chart, and shield headers and edge fingers become one titled column per
  connector, wrapped at 18 pins so a Mega's 54-pin header is three short
  columns. Raspberry Pi and Orange Pi boards keep their clickable picture
  above the chart. `test/readable-pin-diagram.test.ts` checks every board.
- **November 24 fit and zoom review.** The Chrome review checked every illustration
  at 390 × 844. After zooming, all 7,075 interactive pin targets across 190
  boards measured at least 44 CSS pixels in both dimensions. Eighty journeys
  covered the catalog, inspector and full board pages at 360 × 800, 390 × 844,
  412 × 915 and 844 × 390 in both themes. All 16 swipe checks and eight XIAO
  board-switch checks passed. The reviewer used Chrome touch emulation and
  the criteria in `AGENTS.md` because the mobile-mojo skill file was unavailable.
- **Board renders.** All 253 catalog models have an identification drawing.
  Selectable pins appear on 18 Raspberry Pi models, 83 dual-edge modules and
  19 boards with a measured top header (10 Orange Pi, six Radxa, the BPI-F3,
  the Fruit Jam and the ESP32-S31 core board). On the Orange Pi 5 the drawing
  locates all 26 contacts on the V1.3.2 component side. For 127
  boards with rear headers or signals listed in catalog or function order, a
  separate selectable connector diagram follows the product illustration.
  Six boards awaiting pin maps show the product and its reference links.
  `renderCoverage` checks these counts. [Orange Pi 5 user manual, §§1.5 and 3.16](https://orangepi.vn/wp-content/uploads/2023/03/OrangePi_5_RK3588S_User-Manual_v0.7.pdf).
- **STM32 boards follow ST's drawings.** The NUCLEO-H753ZI (MB1364) is
  measured from the UM2407 mechanical drawing: two-row Zio sockets at their
  own heights (CN7 above CN8), 2 × 35 morpho headers, and along the bottom
  edge the blue USER switch, user USB, RJ45 jack and black RESET switch. Its
  Zio connector diagram uses the same measured row heights
  (`firstRowMm` in `board-visuals.ts`). Nucleo-64 boards share the UM1724
  header frame, with per-board ST-LINK sections. The NUCLEO-WBA65RI has its
  own drawing, because a radio board covers that area. A dashed perforation is
  drawn only where the ST-LINK section breaks off.
- **Hardware landmarks.** Each model has an explicit entry in
  `src/lib/board-portraits.ts`. Shared footprints use the same drawing when
  their visible landmarks coincide. Port shells, radio cans, screens, buttons
  and heat sinks are simplified. The linked model documentation remains the
  reference for physical revisions and wiring. The illustration carries no nets.
  References for distinctive landmarks include the Pi 4/5 port order, the
  Feather's asymmetric headers, the Basys 3 controls, and the Wio Terminal's
  screen and case. [Raspberry Pi 5 introduction](https://www.raspberrypi.com/news/introducing-raspberry-pi-5/),
  [Feather RP2040 pinouts](https://learn.adafruit.com/adafruit-feather-rp2040-pico/pinouts),
  [Basys 3 reference manual](https://digilent.com/reference/programmable-logic/basys-3/reference-manual),
  [Wio Terminal hardware overview](https://wiki.seeedstudio.com/Wio-Terminal-Getting-Started/).
- **November 2026 illustration review.** The independent reviewer opened all
  196 boards at 390 × 844 and compared the pin picker and diagram counts on
  every mapped board. Forty journeys covered five representative boards in both
  themes at 360 × 800, 390 × 844, 412 × 915 and 844 × 390. After correcting
  the Freedom KL25Z touch slider, 16 additional journeys checked the Freedom
  and micro:bit at those sizes. Keyboard, touch, full-view selection, overflow
  and browser-error checks passed in Chrome touch emulation. The reviewer used
  the mobile criteria in AGENTS.md because the standalone mobile-mojo skill
  file was unavailable. Physical-device and mechanical validation were outside
  this browser review.
- **Distinguishing roles**: color + on-pad number + text role label +
  legend — never color alone. Reserved and strap pins additionally carry
  notes explaining *why* they're risky.
- **Alternate functions**: aliases render under the primary label
  (`GPIO2 · SDA1`); the inspector and copy export include them.
- **Multiple connectors**: grouped layout today; planned: connector
  selector tabs when a board gains >1 mapped header.
- **Planned interactions**: pin search/filter box (highlight matching pads,
  dim the rest), role-legend click-to-highlight, zoom/pan on the full
  `/pinout/[id]` page for high-density boards, and a per-pinout source
  reference ("mapped from <source>") displayed under the map.

## 6. Board Detail UX

Ordered by decision priority — identity → safety → pin map → context:

1. **Identity**: vendor mark, name, vendor/family, category.
2. **Spec sheet**: Processor, Logic level, Power, Format — four rows, no
   more; everything else lives in description/tags.
3. **Before you wire**: the warnings and the one source to verify them
   against, as a single orange-ruled panel. This is the panel's only
   imperative, and it comes before the map it applies to.
4. **Pin map tabs** (the centerpiece, above the fold on desktop).
5. **Why it matters** (highlights).
6. **Source references**: every link typed (Docs/Pinout/Datasheet/
   Schematic/Manual) and badged **Official** (host or GitHub org belongs to
   the board vendor) or **3rd-party** (anything else — including
   authoritative-but-external sources like CircuitPython `pins.c`).
7. Planned: revision-notes block for boards whose warnings are
   revision-specific; "Similar boards" (same category + shared interfaces);
   copy-summary action; last-verified date once data carries it.

Overwhelm control: fixed section order, one screen-width of content per
section, warnings capped to genuinely hardware-critical items (everything
else is a note on the specific pin).

## 7. Search and Filter UX

- **Fields searched**: name, vendor, family, processor, category, tags,
  interfaces, description, warnings — so "strap", "5V tolerant", or
  "RP2040" all work today.
- **"5V tolerant" is a claim, not two words.** In any spelling it finds only boards
  whose record states that some pins tolerate 5 V, and "not 5V tolerant" finds the
  boards that say they do not (§31). A search ending in a pin or a bus finds the
  boards that have it (§31).
- **"pinout" is not a word to find.** Every board here has one or lacks one, so
  "raspberry pi pinout" is answered as "raspberry pi". "Pin map", "pin diagram", and
  "pinout diagram" too. Alone, the word is searched for as usual.
- **"no", "not", and "without" belong to the word after them** (`excludeWords`). "no
  wifi" leaves out boards whose name, maker, specs, or interfaces state Wi-Fi, and only
  "not 5V tolerant" denies tolerance. A result means the record does not list the thing.
  When fewer than two boards state it ("not recommended"), the words are searched for.
- **One thing, any spelling.** wifi, Wi-Fi, and wi fi find the same boards, as do riscv
  and RISC-V, and canbus and CAN bus.
- **A misspelling is corrected only when no board matches it, and the page says so**
  (`respellQuery`, `RespelledNote`): "No board matches “ardiuno”. Showing arduino." Words
  with a digit are never corrected, because RP2060 is not a slip for RP2040. The field
  and the URL keep what was typed. The header's suggestions and the board pickers do not
  correct, since Enter there opens a board at once.
- **Ranking**: per-token scoring, all tokens must match, word-boundary name
  matches dominate.
- **Filters**: the rail carries Category, Manufacturer, Processor family,
  Interface, Logic level, Power input, Form factor, Wireless, Documentation,
  and Has-pin-map. Every option shows how many boards choosing it would list,
  given the search and the other filters (`src/lib/catalog-facets.ts`, §29). Active filters render as
  removable chips below a count and Reset button at the foot of the Platform panel
  (`ActiveFilters`): small pills inside 44 px buttons, below the options so
  choosing a platform never moves the options under the pointer.
  - Long facets (Manufacturer, Processor family) use `FacetMenu`
    (`src/components/catalog/FacetMenu.tsx`): a themed list that opens in
    place inside its panel (the rail scrolls, so a floating popup would be
    clipped), with a type-to-narrow field, counts in Geist Mono, a cyan check
    on the chosen value, and vendor marks beside manufacturers. No native
    `<select>` in the rail.
  - Short machine-name facets (Interface, Logic level) are a wrapping grid of
    mono tokens (`.ph-token`); prose-label facets stay as stacked lists.
  - Option hover fills are CSS classes (`.ph-token`, `.ph-filter-option`), not
    `hover:bg-white/…` utilities, which the light theme would paint at rest.
- **Match reason badge**: a result row names the field that matched only when
  the reader cannot see it already. Name and spec hits get no badge; vendor,
  interface, warning, and description hits do (`shownMatchReason`).
- **Clear behavior**: chips remove one filter; Reset clears query + all
  filters + favorites-only in one tap.
- **Sorting**: relevance when a query exists, curated catalog order
  otherwise. The shared `SortMenu` (`src/components/catalog/SortMenu.tsx`)
  offers name, vendor, recently added, and most interfaces in both the
  catalog and discovery toolbars: an opaque raised list, a neutral fill for
  the highlighted row, cyan for the chosen sort. No native `<select>` here.
- **Card text**: one-sentence description (at most 100 characters), processor
  at most 36, logic level at most 32 (enforced in
  `test/catalog-integrity.test.ts`). Lead with what the board is and the one
  or two things that set it apart; details go in highlights and warnings.
- **No results**: dashed panel, plain-language suggestion, single Reset
  action. Never an empty void.
- **Planned**: query suggestions (top vendors/interfaces as one-tap tokens
  under a focused empty search), `voltage:3.3` style field prefixes.

## 8. Trust and Safety UX

Pinout data can destroy hardware; provenance is a first-class UI concern.

- **Provenance badges**: derived in `src/lib/source-trust.ts` from the
  link's host (and GitHub org) against a per-vendor domain registry — no
  hand-annotation to drift out of date. Official = emerald + BadgeCheck;
  3rd-party = neutral chip whose tooltip says to cross-check.
- **Typed source links**: every board carries ≥1 typed link (content rule);
  the type chip tells users what they'll open before they click.
- **Warning taxonomy** (data lives in `warnings[]` + per-pin `note`s):
  voltage tolerance ("GPIO is 3.3V, not 5V tolerant"), boot-strap pins,
  reserved pins (HAT EEPROM, flash lines), alternate-function caveats,
  revision risk ("Rev 1.x swaps I2C pins — check your silkscreen").
- **Surfacing tiers**: count chip on the result row → orange "Before you
  wire" panel in detail → per-pin notes in the map/inspector → connector
  notes under the map.
- **Verify affordance**: the "Before you wire" panel ends in the verify
  link, so opening the vendor doc is part of reading the cautions rather
  than a separate strip.
- **Disclaimer**: one calm footer line on every screen; not repeated
  per-component.
- **Planned**: `lastVerified` date on boards and per-pinout `source` refs
  ("mapped from Raspberry Pi datasheet §5.2"), rendered as small mono
  captions under the map.

## 9. Responsive Design

- **Desktop (≥1024px)**: the bench (§27). Max content width 1560px.
- **Tablet / narrow (<1024px)**: single column. Filters collapse behind the
  header toggle (badge shows active count, choosing a filter closes
  the sheet; opening it from partway down the list scrolls to it); detail stacks below results; selecting a board smooth-scrolls
  to it; "Back to results" returns.
- **Mobile**: two header rows (§26), safe-area insets respected, hit targets ≥44px. Pin maps stay
  usable because both presentations are **container-query** driven: pads
  shrink (`size-9`→`size-11` by container), grouped grids re-flow by
  auto-fill, and the dual-row map keeps labels adjacent to pads at any
  panel width. The board page's pin workbench (`/boards/[id]#pins`) is the
  escape hatch for deep inspection on small screens.
- Planned refinement: bottom-sheet detail on phones (drag to expand map).

## 10. Interaction Details

- `/` focuses search from anywhere (unless typing in a field); `Esc`
  clears+blurs; `Enter` selects top result; `↑/↓` walk results.
- Row hover: border lightens, background lifts one step. Selection: a
  tinted fill, with no edge or glow.
- Favorite: star toggles instantly (optimistic localStorage write), syncs
  across tabs via the storage event; the filter button breathes amber and
  the star does a spin-pop on hover (removed under reduced motion).
- Pin pads: hover ring + leader-line draw (transform/opacity only);
  focus-visible gets a white glow ring; selection persists in the inspector.
- Copy table: button flips to a green "Copied" check for 2s; clipboard
  failure degrades silently to idle.
- Filter chips animate nothing — they appear/disappear instantly; speed is
  the microinteraction.
- Source links open in new tabs (`noopener noreferrer`), arrow icon
  signals external navigation, hover brightens it.
- Planned: toast on favorite add ("Saved — filter with ★"), copyable pin
  inspector rows, resizable detail column.

## 11. Accessibility

- Full keyboard operability: search shortcuts, arrow-key result walking,
  tabbable pin pads, real `<button>`/`<a>` semantics everywhere.
- Visible focus: global 2px neutral `:focus-visible` outline (`--focus`); SVG
  pads get a white drop-shadow ring.
- Screen readers: `aria-pressed` on toggles/rows, `aria-live` result count
  and copy confirmation, `role=tablist/tab/tabpanel` on pin-map tabs,
  `pinAccessibleLabel()` speaks position, label, role, aliases, and note
  for every pad; decorative art is `aria-hidden` + `pointer-events:none`.
- Pin classification is never color-only: number + text label + legend +
  spoken label accompany every hue.
- Contrast: body text zinc-200/400 on near-black passes AA; chip text is
  the 100-weight tint on a 10–15% alpha fill — verify AA per role hue.
- Reduced motion: every animation (background drift, star pop, pad rings)
  is removed under `prefers-reduced-motion`, composition unchanged.
- Hit targets ≥44px on touch (pads, stars, chips-as-buttons).
- The static pin map is the accessible table equivalent of the SVG diagram;
  keep both presentations data-identical (build-time validation enforces).

## 12. Frontend Implementation Guidance

Next.js App Router, TypeScript, Tailwind v4. Current structure is sound;
extend rather than replace:

```
src/app/page.tsx                 → renders <PinHubApp/> (client)
src/app/boards/[id]/page.tsx     → SSG board page with the pin workbench
src/components/PinHubApp.tsx     → shell: header, command bar, 3 columns
src/components/PinoutTabs.tsx    → static/dynamic segmented control
src/components/PinoutDiagram.tsx → static map (dual-row + grouped)
src/components/CopyPinTable.tsx  → clipboard export (client)
src/components/board-visual/*    → SVG diagram, inspector, legend, table
src/lib/boards.ts                → typed static catalog (source of truth)
src/lib/source-trust.ts          → provenance classification
src/lib/board-visuals*.ts        → geometry + build-time validation
```

- **Data model**: keep the static typed array until user submissions demand
  a DB. Next additions: `lastVerified?: string`, `revisionNotes?: string[]`,
  `Pinout.source?: SourceLink`, optional `Pin.voltageNote`.
- **State**: local component state + `useSyncExternalStore` for
  localStorage-backed prefs (favorites, tab choice) — no state library.
  Search entries and counts precomputed at module scope.
- **Responsive strategy**: viewport breakpoints for the page grid only;
  **container queries** (`@container`) for anything inside the detail
  panel, per the panel's 22–30rem clamp.
- **Performance**: catalog is fully static (SSG); memoized filtering is
  O(n) over precomputed lowercase search entries — fine to ~1k boards.
  Beyond that: virtualize the result list (`content-visibility:auto`
  first, then a windowing lib) and move scoring to a worker only if
  profiling demands. Keep `boards.ts` tree-shakeable per-page if bundle
  size grows (split pinouts into per-board modules loaded on selection).
- **Icons**: lucide-react, named imports only.
- **Validation gate**: the board-visual build-time validation must stay
  green; any new pinout data must pass anchor/data sync checks.

## 13. Deliverables & Roadmap

**Concept summary**: bench-instrument catalog; pin map as centerpiece;
provenance and hardware safety encoded in a strict color language; density
and keyboard speed over decoration. Sections 2–4 are the layout spec,
5–8 the interaction spec, 12 the component inventory.

**Roadmap**:

- **Phase 1 — trust & scan speed (implemented in this change)**:
  warning-count chips on result rows; Official/3rd-party provenance badges
  on source links (derived, host-based); Verify-before-wiring strip;
  arrow-key result navigation; Copy-table export of pin maps.
- **Phase 2 — data depth**: `lastVerified` + per-pinout source refs;
  revision-notes block; voltage + has-pin-map filter facets; pin search
  within the map.
- **Phase 3 — pin map power**: legend click-to-highlight; zoom/pan on the
  full pinout page; connector selector for multi-header boards; similar
  boards.
- **Phase 4 — scale**: result virtualization past ~200 boards; per-board
  pinout code-splitting; query field prefixes (`voltage:`, `vendor:`);
  mobile bottom-sheet detail.

## 14. Board page and shared header (2026-09-24)

- **Shared header**: board, pinout, comparison, collection, privacy, and 404
  pages share `SiteHeader`: the wordmark (home), the three section links, and
  the theme toggle. Below 640 px the section links take their own row.
- **Board page** (`/boards/[id]`): a title block (identity, description,
  protocol-tinted interface chips, actions) beside a ruled key/value spec
  table like a datasheet's front page. The pin map then leads the page, with
  the "Before you wire" panel beside it (before it on phones, by DOM order).
  Price and sources follow it (§28).
- **Home first screen**: the latest-update line, the list controls (§26), then
  the full list. The owner removed the "Common boards" cards on 2026-12-25.
- **Logic caption**: under a 3.3 V logic level the UI quotes an explicit
  "Not 5 V tolerant" from the record (logic level, warnings, or connector
  notes), says "Treat as not 5 V tolerant" when the record is silent, and
  shows nothing only when the record states that some pins tolerate 5 V
  (`fiveVoltCaution`).

## 15. Pin readout (2026-09-26)

- One card for the pin under the probe (`PinDetails`, shared by every
  readout): a "Pin" eyebrow and the role chip, the physical position in large
  light mono beside the signal label and aliases, then the net line and any
  orange pin note. The card's left rule uses the role hue.
- Actions (Copy, Report, Clear) appear only for a pinned pin, in one ruled
  row. Narrow cards (below 280 px, such as the Pi workbench sidebar) show a
  three-up icon-over-label tray instead.
- The Raspberry Pi workbench's logic line quotes `fiveVoltCaution`, like the
  board page, rather than fixed copy.

## 16. Pin planner (2026-09-26)

- A full-width "Plan pins" section on the board page and under the full
  pinout sheet, never in the catalog detail panel: the panel is too narrow
  for a stepper grid, results table, and export preview without pushing the
  pin map out of view.
- Planned pads get a dashed ring in the function's role hue, drawn with the
  role's lighter `ink` step, and the rest of the board recedes. The probe
  has a solid white ring around a lit pad, so "planned" and "probed" never look
  alike. It was cyan until 2026-12-25; every hue on the map names a role, so
  white is the one ink left. A pad claimed by hand has a white ring but no
  light. `test/role-colors.test.ts` keeps every role step away from the probe.
- Results are a Geist Mono table. "default" (the source's default pin) and
  "routed" (placed through a GPIO matrix) are neutral zinc chips. Every
  caution is an orange row quoting the source.
- A board without source-backed pin functions shows one neutral line and the
  data-error report link, never a guessed plan.

## 17. Cautions, prices, and finish (2026-09-30)

- **Before you wire** drops its orange leading-edge rule. The panel is a
  neutral opaque surface with zinc-200 body text at 14 px; orange marks only
  the hazard parts: a warm header band, a diamond bullet per caution, the
  count chip, and the border.
- **Board price** is green, the colour of what a board costs, distinct from
  the bluer emerald of official sources. The card reads like a shelf tag: a
  "Board price" eyebrow and the retailer on one line, the amount in large
  Geist Mono beside the variant, and a perforated (dashed) rule above a single
  "Last checked" line (USD and tax terms live on the Prices page). The Prices nav link, price amounts, and "View store"
  buttons use the same green.
- **Stock before click-out** (2026-10-04): the price card footer and the
  compare price cell carry the same stock line as the Prices page, from one
  helper (`stockStatus`). A flat 6 px indicator LED leads the label: filled
  emerald "In stock at check", solid ring "Out of stock at check", dashed ring
  "Check with seller" when the check is over two hours old, unknown, or the
  clock is not yet known. The label always carries the meaning; the LED never
  glows.
- **Finish**: no gradient-filled wordmarks, no glowing dots or coloured
  bloom shadows, no hover lifts on rows and chips, and an opaque command bar
  (no backdrop blur). Selection is a flat tint plus the cyan border.

## 18. Planner page (2026-10-02)

Supersedes the placement in section 16: the planner is its own section,
`/planner`, in the header nav beside Pin Maps. Board pages, the full pinout
view, and the catalog panel link to it ("Plan pins on this board") instead of
embedding it.

- **Two steps.** Pick a board (search, with a tag per result: emerald
  "Auto-assign" where pin functions are source-backed, neutral "Manual" for a
  pin map only, a disabled "No pin map" row otherwise), then plan it.
- **The sheet, not the board.** The planner draws a connector chart: a 2×N
  header's two rows side by side, a module's two edges apart, large pads,
  labels out to either side, and no illustrated components, copper, or
  Raspberry Pi artwork. It claims nothing about the board around the pins.
  Other layouts use their usual pad positions on a flat outline.
- **Touch scale.** Planner and link sheets use a 44 × 44 CSS px hit region
  on touch devices. Targets stay within the connector pitch and the sheet
  scrolls inside its panel. Dynamic board views open fitted and provide
  this scale through **Zoom to touch size**. The inspector also offers
  **Zoom labels** and **Working size** while zoomed. Scroll instructions
  and keyboard access accompany drawings that overflow their viewport.
- **Link sheets show the linked connector.** On `/link` each sheet is framed
  on the connectors (pin groups) its wires use, whole, with their labels, and
  a **Whole board** toggle opens it out. A two-row header is one connector and
  is never cut in half. A sheet still wider than its panel opens scrolled to
  the linked pins. With only a precise pointer (`(hover: hover) and (pointer:
  fine)`, and no `any-pointer: coarse`) a link sheet may shrink to its legible
  minimum (0.7 px per unit) instead of touch scale, and when a sheet cannot
  legibly fit half the row the pair stacks so both ends of each wire stay on
  screen. Touch devices keep the 44 px rule above.
- **Three marks, never alike.** Solid neutral ring = claimed by hand. Dashed
  ring in the role's `ink` = auto-assigned. Solid cyan = the probe, and
  nothing else. Free pads recede to half strength once a plan exists; they
  must stay readable, because they are what gets claimed next.
- **Claiming.** Selecting a pad opens the pin editor, which rides the bottom
  of the window so it is on screen whichever pad was picked. A claim's name is
  the user's text: it appears in the readout, the "Your pins" table, and the
  exports, never as a label on the drawing, where it could be mistaken for
  catalog data.
- **Nothing moves under a finger.** The readout above the sheet reserves its
  full height: a line that collapsed on touch would shift the pads between
  touch-down and touch-up.
- **Cautions** for a claimed pin come only from the record (the pin's flags
  with the board's notes, and the reserved role), in the same orange rows as
  auto-assigned pins. Board-level cautions appear before the planner drawing;
  every caution is listed, none folded behind a button, and a single-source
  map's unverified disclosure stays first in that list.
- **Section nav** holds four links on one row down to 360 px: below 400 px
  the icons give way to the labels. Links are 44 px tall at every width.

## 19. Board link (2026-10-04)

`/link`, in the header nav between Planner and Compare. Two boards and a bus
in, the wire list out, with each board's cautions in the notes. Updates the section-nav note in section 18: five links
now share the row, so the icons give way to the labels below 480 px and the
padding tightens below 400 px.

- **The harness is the signature.** Each wire is a row: a ferrule for the pin
  on board A (position cell and Geist Mono label, outlined in the wire's hue),
  the run, and the ferrule on board B. The run's arrowhead says which way the
  signal travels (none on ground). Wire hues are the role `ink` steps for UART
  and I2C and the ground grey; never the probe's cyan.
- **The shifter is drawn where it goes.** When the records call for a level
  shifter, an orange "LS" block is spliced into every signal run, and the
  verdict strip above turns orange. Orange stays hardware caution only.
- **Verdict before wires.** Matching levels get a neutral strip; a mismatch,
  an unsettled level, or a blocked link gets the orange one, worded from the
  records (`logicLevel`, `fiveVoltCaution`).
- **Cautions once.** A ferrule with a recorded caution carries an orange
  mark; the notes themselves are quoted once under the harness, with every
  pin that shares a note listed together.
- **Sheets, not boards.** Both boards are drawn as the planner's connector
  sheet with the linked pads ringed (dashed, role ink). Tapping a row or a
  ringed pad selects that wire on both. A sheet much wider than tall takes
  the full row so its labels stay readable.
- **Scope.** UART and I2C only. SPI is named as absent, with the reason, next
  to the bus switch.

## 20. Pin check (2026-11-10)

`/check`, in the header nav between Planner and Link. Code and a board in; each
pin the code uses, checked against the record, out. Six sections now share the
nav row: below 560 px the icons give way to the labels, and the padding
tightens below 440 px and again below 380 px (measured to fit from 360 px).

- **The editor is the signature.** A plain textarea over a mirrored `<pre>`:
  the textarea keeps caret, selection, IME and undo with its text made
  transparent; the mirror draws the same text with each pin reference
  underlined in its status color and, after each line, a hint naming the pins
  it touches (`IO34 · pin 5 · Input-only pin`). Hints are set in Geist Mono
  (they carry pin names an engineer transcribes) and top-aligned inside a
  mirror line that is exactly one `--check-line` tall, so hints can never
  push the mirror or gutter out of step with the textarea. Lines never wrap,
  so the layers share geometry and only scroll is synced. Comments are
  dimmed and strings tinted (`.ph-check-tok-comment`, `.ph-check-tok-string`);
  nothing else is syntax-colored. The gutter carries an orange rule on lines
  with a finding. Touch screens get a 16 px code face so iOS does not zoom.
  While a scan of new text is pending, the last scan's marks stay drawn,
  moved past the edit, so underlines never blink out while typing.
- **Editing keeps undo.** Tab indents every line the selection touches (two
  spaces at a bare caret), Shift+Tab outdents, and Clear empties the editor;
  all three go through the browser's own editing command, so Ctrl+Z undoes
  them. Escape, then Tab, moves focus out of the editor; the footer says so.
  A paste past 100,000 characters keeps the first 100,000, says so under the
  editor, and the verdict cannot read as clear while that notice shows. Code
  with more than 400 pin references gets the same treatment: a notice in the
  same style ("Only the first 400 pin references were checked. The rest of
  the code was not.") and a verdict that cannot read as clear.
- **Status shapes.** Each status has its own shape and glyph, used alike in
  the summary strip, the tally, the editor hints and the card badges, so none
  is told by color alone (the light theme draws fix and check in the same
  orange): fix = a filled orange square with `✕`, check = an orange ring with
  `!`, clear = emerald with `✓`, not matched to the board's record = a grey
  `?` (and a grey wavy underline in the editor). Cyan is interaction and selection: the
  caret, links, line chips, and the selected pin's marks, card and strip pad.
- **The summary is a header.** A one-line verdict (`2 pins to fix`), the
  tally, and the code's pins as pads on a rail in report order. The verdict
  reads as all clear only when every reference was matched to a clear pin and
  the whole input was checked; references not matched to the board's record
  and values the scanner could not follow (including any past the 100 it
  lists) count in the tally and keep the verdict at "check". Each pad is a
  44 px button that selects its pin.
- **Cards, worst first.** Pad in the pin's role colors with its position,
  silkscreen name, SDK name, place on the connector, the code's uses, and
  line links that scroll the editor without focusing it (no keyboard on a
  phone). Findings quote the source note under a quiet rule.
- **Nothing inferred.** Findings come from the pin's flags with the board's
  notes, its role, and the presence of a recorded function. Values the
  scanner cannot follow are listed for a hand check rather than guessed, and
  how bare numbers were matched (Arduino numbers, GPIO numbers, or physical
  pins) is stated under the report.
- **Layout.** One column (board, editor, report, sheet) below a 60 rem
  container; above it, the editor and sheet on the left and the board and
  report on the right.

## 21. One board page, one filter row, a Tools menu (2026-11-23)

PinHub had grown three views of a board (the catalog panel, `/boards/[id]`,
and `/pinout/[id]`) and, on the pin map, two near-identical rows of chips
("Show pins by capability" and "Highlight by primary role") with different
meanings. The header held six equal links whose names ("Check", "Link") did
not say what they did. This pass makes PinHub easier to read for someone who
is not already a PinHub user, without dropping any hardware fact.

- **One board page.** `/boards/[id]` carries the full workbench that used to
  live on `/pinout/[id]`. `next.config.ts` redirects `/pinout/:id` (and its
  preview image) with a 308, and the query string passes through, so a
  shared `?pin=` still selects its pin. The catalog panel stays the quick
  look; its "Full view" link opens `/boards/[id]#pins`.
- **One filter row.** "Show pins" chips filter the table *and* dim the pads
  the table leaves out, through `BoardStage`'s `highlight` set; the same
  0.28 opacity a role highlight uses, so the drawing reads one rule. The
  active chips live in `?show=` (validated, at most one per category, in
  display order). An old `?role=` seeds the matching chip; a role with no
  chip (debug, system, alternate) stays a highlight with a "Stop
  highlighting" control. The role legend becomes `PinColorKey`, a passive
  key: colour is read, not pressed. The alternate-function caveat shows only
  while a chip is on, which is when it applies.
- **Tools menu.** The nav is Pin Maps · Compare · Prices · Tools. Tools is a
  disclosure (button + links, not an ARIA menu) listing Pin planner, Code
  check, and Connect two boards, each with one sentence on what it does.
  It sits last so the list opens leftward from the row's end and fits a
  360 px screen. Each tool keeps one name in the menu, its page heading, and
  its `<title>`.
- **One header.** Compare and Prices now wear `SiteHeader` like every other
  secondary page; only the catalog keeps its larger brand header with the
  catalog readout.
- **Button text sizes.** An unlayered `button, input { font: inherit }` reset
  in `globals.css` outranked every layered Tailwind text utility, so an
  11 px chip rendered at 16 px and a mono label in the UI font. Tailwind's
  preflight already applies the reset inside its base layer, so the copy was
  removed; `test/global-css.test.ts` keeps it out.
- **Light theme.** Nav and Tools hover fills are `.ph-nav-link` and
  `.ph-tools-item` rules with light counterparts. Since 2026-11-25 the light
  theme names every alpha-suffixed and state-variant colour class exactly,
  with each `hover:`, `focus:` and `disabled:` rule gated on its state; the
  old `[class*="bg-white/"]` substring rules also caught `hover:` classes and
  painted hover fills at rest. `test/global-css.test.ts` fails on a class
  with no rule and on any substring colour selector.

## 22. Board finder (2026-11-23)

`/find`, first in the Tools menu. The question it answers is the one people
ask before they own a board: "which boards can take everything my project
needs, at once?" A catalog filter that lists "has I2C, has SPI" cannot answer
it, because buses compete for the same pins; the pin planner can.

- **Same engine, same budget.** `findBoards` (`src/lib/board-finder.ts`) runs
  `planPins` with the planner's `defaultPlanStepBudget` on every board with
  source-backed pin functions, so a board listed as a fit opens in the
  planner (`/planner?board=…&plan=…`) as exactly that plan. A search that runs
  out of steps returns `exhausted: true` and is listed as undecided, never as
  a fit or a miss. Boards without pin-function data are counted and named as
  unchecked; nothing is inferred from labels.
- **Server-side.** The page plans on the server from `searchParams`, so full
  pin maps stay out of the browser. The worst catalog-wide request measured
  ~200 ms. `FindControls` writes every change to the URL with
  `router.replace` inside a transition; counts update optimistically and the
  results dim (`aria-busy`) until the new plan arrives.
- **URL boundary.** `?plan=` reuses `parsePlanParam` (64 characters, counts
  0–8). `platform`, `logic`, and `wireless` accept only their listed values,
  a repeated key is ignored, and a query over 256 characters is read as
  empty rather than cut down into a different request.
- **Filters** come from the discovery profile: platform (`computeClass`),
  logic level (`logicProfile`, never inferred tolerance), and wireless.
- **Results.** Clean fits first, then fits that need pins with recorded
  cautions (orange note: read them in the plan), each group in catalog order;
  no ranking beyond that. Each card shows up to four assignment lines in
  Geist Mono ("I2C0 · SDA GP4 · SCL GP5"), the board's caution count, an
  "Open this plan" primary action (`.ph-find-open`, solid cyan with a light
  counterpart), and a Pin map link. The first 24 fits show. "Show 24 more of
  N boards that fit" asks the server for the next page (`?show=48`), and
  focus moves to the first new board; fits are never rendered hidden.
  Misses list the planner's own reason and open by default when
  nothing fits.
- **Examples** are named by what they connect ("SPI display + I2C sensor"),
  never by a product, and disappear once anything is asked for. Focus then
  moves to the form's heading, as it does after "Start over".


## 23. Settings (2026-11-27)

A gear button beside the theme toggle, in both headers, opens the settings
dialog: a modal (`role="dialog"`, focus moved in and trapped; Escape, the
scrim, or Close shuts it and focus returns to the gear), portalled to
`<body>` so no header can clip it, up to 48rem wide and scrolling inside
itself on a phone. Every choice applies at once, so the page behind the scrim
previews a colorway; there is no Save step.

- **Colorway.** Five skins for the chrome, each with a dark and a light
  variant, so Light/Dark/System still applies on top. Stored as
  `pinhub.colorway` and set as `data-colorway` on the root before first
  paint (the layout script reads `colorwayBootScript` from
  `src/lib/colorway-options.ts`, which accepts only known ids). Workbench,
  the default, sets no attribute, so the stock styles are untouched.
  - *Workbench*: midnight blue surfaces with a blue accent.
  - *Fab Purple*: hobby-fab purple solder mask, orchid accent, softer corners.
  - *Blueprint*: cyanotype blue, chalk-white accent, square corners, a
    drafting grid behind the panels (whiteprint in light mode).
  - *Silkscreen*: black mask and white legend. The high-contrast option:
    pure ground, brighter secondary text, firmer borders, 3 px focus.
  - *Anodized*: brushed-aluminum backdrop, indigo accent, milled corners.

  A colorway retints through variables only: `--background`, `--panel`,
  `--well`, `--panel-border`, the Tailwind cyan ramp (the interaction color,
  wherever a utility uses it), the zinc text ramp, `--radius-*`, and the
  `--ph-accent-*`/`--ph-ink-*`/`--ph-line-rgb` inks that the light-theme
  rules now use instead of literal hex. **What never changes:** the meaning
  colors (orange caution, emerald official, green prices, amber favorites)
  and the pin map (role hues, the probe, the board stage), so a board reads
  the same in every skin. Each accent stays clear of those hues, which is why
  there is no green, orange, or gold colorway. The picker tiles draw a strip
  of header pads in each colorway's own colors, pin 1 square, for whichever
  of light or dark is showing.
- **Light or dark: System / Light / Dark.** The one-tap toggle always sets an
  explicit theme, which used to leave no way back to the operating-system
  setting. "System" removes `pinhub.theme`; while it is chosen, a change in
  the OS setting repaints the page live. The toggle and the panel read one
  store (`src/lib/theme.ts`).
- **Motion: Match system / Reduce.** "Reduce" stores `pinhub.motion` and sets
  `data-motion="reduce"` on the root before first paint (layout script). One
  CSS rule then zeroes every transition, animation, and smooth scroll, and
  every JS-initiated scroll goes through `prefersReducedMotion()` /
  `scrollBehavior()` in `src/lib/motion.ts`. There is no "force motion on":
  a system request for less motion is always honored.
- **Pin maps open in: Static / Dynamic.** The same `pinhub.pinoutTab` value
  the board's tab control writes; both read `src/lib/pinout-tab.ts`.
- **Saved in this browser.** Favorite and library counts, "Clear" for
  favorites, and "Clear everything PinHub saved", each asking once with a
  Cancel. Clearing everything removes exactly the keys the privacy page lists
  (`storedItems`) and sends one null-key `storage` event so every open store
  re-reads without a reload. A refused removal is reported, never claimed.
- **Look.** Each setting is a native radio group drawn as a segmented
  control (`.ph-settings-segment`/`.ph-settings-option`); the checked option
  takes the pin map tabs' cyan selection fill. Destructive buttons stay
  neutral: no colour here means "danger", since orange is reserved for
  hardware caution. Every colour has a light-theme rule.

## 24. Identification portraits (2026-12-23)

- Use one inline `ProductDrawing` for the inspector and the board heading. Register each board in `src/lib/board-portraits.ts`. Keep the first
  render independent of image requests, pin maps and full catalog records.
- Use the three-quarter view for the inspector and the board heading.
  Keep long modules USB-left. Project the board and each part together, with
  vertical posts, shaded side walls and openings on near-facing sockets.
  Frame the projected bounds, including tall posts and overhanging connectors.
  The planner and pin maps stay straight on. Keep material colours constant
  across themes. See the [angle and hardware review](board-portraits-2026-12-16.md#angled-portraits--23-december-2026).
- Use the manufacturer's photograph or mechanical view for the specific
  revision. Record the source, orientation and omissions in the
  [portrait audit](board-portraits-2026-12-16.md). Distinguish port families,
  stacked sockets, exposed lands and fitted headers. Only draw individual
  contacts for documented counts. Omit uncertain parts, decorative traces,
  unverified marks, vendor names and logos. Plain part numbers may identify
  confirmed packages.
- The header cell follows the drawing's aspect ratio. Keep the drawing centred,
  fully visible and undistorted. Check the **painted board** at 70% or more of
  the cell width for long modules. Size inspector art against the container.
- Hide identity art from assistive technology and pointer input. No controls,
  pin keys, pin numbers or electrical assignments belong in it. The workbench
  registers its own positions to the sourced pinout. Check both themes, the
  catalog and the board page when adding a footprint.

## 25. Updates (2026-12-25)

`/updates` answers two questions: is a board I want here now, and did a page I
wired from change? New boards come first in every release. Corrections and site
changes follow as plain lists. (First built the same day as "What's new", with
corrections first and a panel around everything; the owner asked for this
version.)

- **One trace.** Releases hang off a green PCB trace: a via at each date and a
  45° branch to each section. Scrolling draws it, with its tip three quarters of
  the way down the screen.
- **Board table.** New boards are a table of brand and board name, one row per
  brand, and nothing more: the owner turned down both a pin-hole list and a
  table with specs. On a phone the brand sits above its names, and the table
  covers the trace, which runs under it as it would under a part.
- **Holes for bullets.** `.ph-holes` lists use plated holes, for ordinary
  changes only: corrections and site changes.
- **Carrier tape.** The newest boards ride the tape a pick-and-place machine
  feeds from: sprocket holes on one edge, one board to a pocket, advancing one
  pocket at a time. It carries the first board from each maker, by name, so
  nothing is picked as a highlight, and the full list is directly below. All 57
  drawings would have added about 12,500 elements. It waits while hovered,
  focused, just swiped, or off screen, and it has a stop button.
- **Corrections** have no panel. Wrong pin data leads the list with an orange
  square pad, "Check your wiring", and the redline: pad number, old name struck
  through, new name in its role colour. The colour comes from the catalog
  record, and a test holds each new name to the pin map. The intro links
  straight to them, since boards now come first.
- **New until opened.** While the newest release is unopened in this browser and
  under 30 days old, a trace routes itself around the catalog's update line and
  carries a signal round it. The box has no vias: the owner asked for the trace
  alone. Opening `/updates` turns it off (`src/lib/updates-seen.ts`). The line
  shows below 1024 px. The Updates link in the navbar gets the same trace on every
  page and at every width, over a faint green fill, so anyone who opens PinHub
  sees there is something new. There the signal rests between laps. An LED beside
  that link was tried, and the owner turned it down; the trace is what they asked
  for instead (2027-01-01).
- **PCB green** (`--pcb-trace`) means "update" and is the same in every
  colorway. It is not the prices green or the official emerald.
- **Reduced motion**, from the system or Settings, shows the finished drawing:
  the full trace, whole holes, a tape that scrolls by hand.
  Browsers without scroll-driven animation show the same.
- **Filters** are plain links (`?show=boards`, `corrections`, or `site`), so a
  filtered list can be shared.
- **Entry points:** the navbar and footer on every page, and one line on the
  catalog below 1024 px (§26).
- `src/lib/updates.ts` holds the log, which starts on 1 January 2027, the
  day the page went live. Its boards and corrections reached the catalog on 25 December 2026;
  a release carries the day it was announced. `test/updates.test.tsx` fails when a board
  joins the catalog without being listed there.

## 26. One header (2026-12-25)

The catalog had a header, then a second bar for search, filters, favorites, and
sort. Other pages had a header of a different width and no search. There is now
one pinned bar, the same on every page. This replaces the nav and header parts of
section 21. The styles are in `src/app/header.css`.

- **Nothing moves.** `SiteHeader` has one width (`--page-wide`, 1880 px, the
  same as the bench) whatever the page's content width. `e2e/header.spec.ts` measures the brand, each nav entry, and
  the settings button on twelve pages at seven sizes and fails if one shifts.
- **Three layouts.** One 65 px row from 1024 px: brand, Pin Maps, Tools, Prices,
  a search that takes all the room left, Updates, then the buttons. Two rows (103 px) below that:
  brand, search, and buttons, then the four sections. Phones drop the wordmark,
  the theme button (it is in Settings), and GitHub (it is in the footer). A
  phone held sideways goes back to one row, because two would take a quarter of
  its height. There Updates comes before the search, so the catalog's Filters
  button cannot push it along.
- **The bar is pinned**, so `--header-h` and `scroll-padding-top` keep links,
  focus, and sticky panels clear of it. Use the variable, not a fixed offset.
- **The brand is the way home, from the catalog too.** There it clears the search,
  filters, and open board and returns to the top, as the page first opens. Back
  returns to the search.
- **Four entries:** Pin Maps, Tools, Prices, Updates. The current one is accent
  text over a line on the bar's lower edge, with no fill. The rest are neutral,
  except Prices, which is the green of prices everywhere. Updates is
  traced in green while a release is unopened (§25).
- **Compare is a tool.** Tools has two groups in the order a project meets them:
  *Choose a board* (Board finder, Compare boards) and *Wire and code it* (Pin
  planner, Code check, Connect two boards).
- **Search is always in the bar**, and `/` focuses it. On the catalog and the
  compare picker it filters the list on the page, through
  `CatalogSearchContext`. On Prices it filters the prices the same way (§29).
  Everywhere else it suggests boards and opens the board
  page. Suggestions match a board's name, maker, and chip only: Enter opens the
  first one, so "i2c" must not open whichever board sorts first. Such a query
  continues in the catalog, which searches everything.
- **Suggestions are pads on a trace.** One line runs down the list with a pad at
  each board; the pad that Enter opens is filled.
- **Searches to try** open under the empty field on the catalog and on every
  other page from 1024 px, and close when typing starts. Below that they are a
  row on the catalog. Both read `src/components/header/try-searches.ts`.
- **The names load on first use** from `/api/boards` (10 KB compressed), not
  with the page.
- **Below 1024 px, Favorites and sort sit on the row above the full list**, beside
  the Try suggestions, and stay there during a search. When the column is narrow the
  suggestions scroll, then take their own line; the controls keep their size.
  The two controls are a matching pair (`ListControls`, shared with the compare
  picker): a panel button with an amber star, solid amber while it filters.
- **The latest-update line** opens the page: date, boards added, corrections.
  It leaves while a search or filter is active.
  It is a quiet panel once opened, and outlined by a trace until then (§25).
- **The log stays on the server.** The nav and the line read
  `src/lib/updates.ts`, so client components take them as props. A test fails
  if one imports them.

## 27. The bench (2026-12-25)

The owner said the catalog felt disconnected and lost. It was three floating
columns with a scrollbar each, the search was far from its results, and the pin
map sat below the fold of a 30rem panel. From 1024 px it is now one bench. This
replaces the three-column parts of sections 2, 3, and 9. The styles are in
`src/app/catalog.css`.

- **One frame**, read left to right: narrow, pick, read. The bar on top holds the
  platforms, Filters, Favorites, and sort, and stays pinned under the header.
- **Almost the full screen.** The frame starts 14 px under the header and is as
  wide as it, up to 1880 px, so logo, search, list, and board share two edges.
- **The board gets the room.** The list is `clamp(20rem, 25.5vw, 27.5rem)`; the
  board takes the rest: its name over one line of key facts, the actions, a rule,
  then the pin map with the portrait, specs, *Before you wire*, price, and source
  link beside it. The rest of the record follows them there (§28).
- **No accent outlines.** The owner asked for no blue edges anywhere. The selected
  row is a fill, hovered edges are `--edge-hover`, and keyboard focus is
  `--focus`, a ring in the text color. The accent still colors text and fills and
  the line under the current tab. Pin-role colors are data, so an I2C pad is
  still ringed in blue. (A first version joined the row to its board with an
  accent trace.)
- **One visible scrollbar.** The page scrolls the board. The list scrolls in
  place, and a fade at its foot says there is more. A newly selected board
  starts at its name.
- **Rows are for finding.** Name, cautions, type, and voltage. The logo stands
  for the vendor. The description and interfaces are on the board.
- **No boxes inside the frame**, except the price and the cautions, whose color
  means something.
- **Filters are folded away** until asked for, then dock beside the list and stay
  open while used. Active filters are listed above the boards at every width, so
  a folded panel never hides one. On a phone they lead the panel while it is
  open.
- **A pin search answers on the board side**, in a few lines above the board it is
  about, and the list holds the boards that answer it (§31).
- **Below 1024 px** nothing moved: the same parts stack, with the latest-update line and
  the Try suggestions above them until a search starts; rows keep their
  description and interfaces, and a row opens its board underneath.

## 28. The pin map first, and no hole beside it (2026-12-29)

A 40-pin map is taller than the facts beside it, which left an empty column, while
the interfaces, highlights, and sources sat under the map. The map also started
near the bottom of the board page, and of the catalog in a narrow window.

- **Beside the map while there is room, then under it.** From 43rem of board width
  the price, links, interfaces, notes, and sources run on down the side column,
  then spread into columns under the map. Pinouts run from a few pins to
  hundreds, so nothing is assigned a place: the map and the facts are floats and
  the other blocks are inline, and the browser fits them. It follows the Static
  and Dynamic views by itself. A small script looks ahead for two cases (§29).
- **It does not always end level.** A block that starts beside the map may run past
  its foot, and a very long map outlasts everything there is to put beside it.
- **Notes about the pins stay under the pins.** They explain the drawing.
- **Only what must be read first comes before the map:** the name, the specs, and
  every caution. In a narrow bench the specs pair up into two rows and the actions
  share the name's row. The drawing and the price come after the map there.
- **The board page** puts the title, drawing, and cautions in one row from 1024 px,
  with the specs along its foot. The price moves below the map. On a phone the
  drawing does too; it is decorative, so reading and focus order are unchanged.
- **Source names wrap** under their type in a narrow column, not cut short.
- `e2e/board-layout.spec.ts` checks all of this.

## 29. Long maps, live counts, one search (2026-12-29)

- **One panel per connector.** A map with several connectors was one long box, and
  a 100-pin board left an empty column beside most of it. Each connector is now a
  panel (`.ph-pin-group`) that wraps around the facts: it is narrow beside them
  and takes the full width once they end. Pins read down columns, so a pin with a
  long note leaves no gap next to it.
- **Pick a connector.** Maps with three or more connectors and at least 40 pins
  have buttons for them, with pin counts (`ConnectorPicker`). All are shown until
  one is picked, and changing board starts again. On a phone the buttons are one
  scrolling row.
- **Looking ahead.** `useLevelColumns` moves a connector or the source list below
  when it would start in the last 240 px beside a column and mostly run on past
  it, by at least 260 px. It measures the plain layout each time, so it cannot flip back and forth.
- **Beside or across.** When the first connector would outlast the facts by more
  than 260 px, the hook also measures the map kept to the left column with the
  price, sources, and the rest beside it (`data-beside`), and uses whichever
  leaves the shorter blank strip. The Arduino Mega's 54-pin header is why.
- **A shared note is written once.** ESP32 maps printed the same Espressif quote at
  up to ten pins. A note over 40 characters that two or more pins share, word for
  word, goes in a lettered key ("Notes on several pins"). It stands under *Before you
  wire* (`SharedPinNotes`): beside the pins where there are two columns, above them
  where there is one. Dynamic has no letters, so it has no key. Each pin still names
  its caution: "Strapping pin, note A", and pressing that writes the note out under
  the pin. A pin whose own note already names the caution carries the letter there
  ("Boot strap, note D") instead of saying it twice. A test checks that no board loses one. The copy button, the exports, the print sheet, the board page's table,
  and the selected pin keep the full text (`sharedPinNotes`, `pinCautionLines`).
- **The map's notes fill the strip.** "About this map" sits under the pins. When the
  map outlasts the column beside it by more than 260 px and the notes fit there,
  they stand at the end of that column instead (`data-aside`), which shortens one
  side and fills the other. They come after the map in reading order either way.
- **Sources never sit alone in a narrow column.** When the source list lands in a
  row of its own under both columns, it takes the full width, sources side by side.
- **Columns need not end level.** At 1440 px wide, 241 of the 253 boards end
  their two columns within 400 px of each other. The other 12 reach up to about 680 px
  (SparkFun IoT RedBoard RP2350), mostly small boards with a long list of facts.
- **The drawing stays in view** beside a longer pin table on the board page, so a
  pin in row 90 still shows where it is. The filters, and the picture above a
  separate diagram, scroll away first. The readout under it changes height, so it
  is left out of the measurement: the drawing must not move while pins are probed.
- **Many cautions run in two columns** wherever their panel is 33rem wide. On the
  board page five or more get half the row from 1280 px. None is folded or cut.
- **Each caution is stated once.** The "Revision notes" list repeated cautions and
  pin notes word for word on 73 boards. The board page keeps a revision note only
  when it comes from the drawing's record and is stated nowhere else.
- **Counts are live.** A tab or filter shows how many boards choosing it would list
  with the search and other filters in effect. Tabs with none stay, dimmed by ink
  and weight (`--ph-empty`), not opacity, so they still read at 4.5:1.
- **Prices has one search**, the header's. When nothing matches, it offers the same
  words as a pin map search, because prices cover only part of the catalog.

## 30. One row above the pins (2026-12-29)

The map opened with a title that said what anyone could see ("Pin map"), then a row
for the connector, then the legend. The title is gone, and what was under it moved up.

- **The connector is the title.** Its name, Copy table, CSV, and the Static and
  Dynamic switch share one 46 px row (`.ph-map-head`), with the legend right under
  it. The name gives way first and wraps in place; the switch drops to a second row
  only when the panel is too narrow for all four.
- **The row serves both views,** so the switch does not move when it is used. The
  Dynamic views no longer repeat the connector's name, and say which way up the
  board is beside their own buttons instead of on another line.
- **On the board page** the name shares a row with the pin search.
- The section keeps "Pin map" as its accessible name. Links that lead to a map from
  other pages still say "Pin map", because there it says where they go.
- **Large targets in a small row.** The switch's buttons are 44 px and fill its
  frame; the selected fill is drawn inside them.
- **A pin name is never cut in two.** Half of `GPIO11` reads as `GPIO1`, another
  pin. Lines end between names, and functions that do not fit beside the pin's name
  take the next line whole. Only a name over nine characters may break, after an
  underscore or a hyphen, where a phone's line is too short for it.

## 31. Answers that agree, on a small laptop (2026-12-30)

Checked at 1366 × 650, which is what a small laptop has left after the browser's own
bars.

- **A pin search has one answer.** The list, its count, the filter counts, and the
  lookup used to be worked out apart, so `esp32 gpio27` chose a board with no GPIO27.
  `usePinSearch` now ranks the boards that record the pin, and everything reads that:
  same boards, same order, first one selected. Sorts and filters apply to all of it.
  A board whose name holds the whole search (Arty A7, LOLIN D1 mini) leads even
  without such a pin, and says it was matched by name.
- **The answer is a few lines.** How many boards, then up to three pins of the selected
  board with their cautions in full. Pins on the other boards are behind one button.
  The map starts on screen at 1366 × 650, and the Static map fills in the name of
  every pin that matches. The fill is the accent, as for anything chosen. The Dynamic
  view does not mark them.
- **It says when it cannot answer.** While the pin records load, if they fail, or if
  nothing matches, the list shows the boards that match the other words, and the
  answer says so. The records still load only when a pin search needs them.
- **Compare is unchanged:** its lookup stays folded and its list matches the board
  words, as the note above it says.
- **5 V tolerance is never inferred.** A record that is silent, says tolerance is "not
  stated" or "not documented", or gives two answers does not count as tolerant
  (`statedFiveVoltTolerance`), and its caption is "Treat as not 5 V tolerant". The
  boards that do state some all have limits, so a "5V tolerant" search quotes them in
  the row, in caution orange.
- **The selected board is in the URL** (`?board=`, `src/lib/selected-board.ts`), so Back
  and reload bring it back with the search and filters. It replaces the history entry,
  through the same paced writer as typing, and is left out for the board the catalog
  opens on. Ids the catalog does not have are ignored.
- **The … menu floats.** It opens over the page (`.ph-board-popover`), so the map stays
  where it is. It stays on screen, opens upward when there is little room below, and
  scrolls inside itself. What a copy did is written at its foot.
- **Pin Maps resets the catalog** when pressed on it, exactly as the logo does.
- `e2e/desktop-catalog.spec.ts` checks all of this.

## 32. Names beside numbers, and voltage first (2027-01-01)

- **A pin number always comes with its header.** Two headers on one board can both
  start at 1 (J2 and J3 on the ESP32-DevKitC). The drawing's geometry now carries the
  header name on every pad (`edgeRows` in `src/lib/board-visual-geometry.ts`), so the
  pin table, pin details, pin search, planner, and board link all say which one.
  `test/pin-header-names.test.tsx` fails on any board whose numbers repeat unnamed.
- **Searching a header's name lists that header's pins** (`pin-header-search.ts`), by
  whole word, so `J1` is not `J10`. Where the record does not say which header a pin is
  on, every pin stays listed and the page says it is not recorded. Never guess a header
  from the pin order.
- **Header rows in the pin table read as headings:** 15 px, semibold, in the main ink,
  and spelled as the board spells them, not in small capitals.
- **Voltage first, never cut.** A catalog row gives the logic level before the
  category. In the narrow list the category is shortened and the logic level is not; it
  takes a second line if it has to. "3.3 V GPIO; not…" hid the half that matters.
- **One hover fill.** `--panel-hover` is the live panel with a little ink mixed in, so it
  suits every theme and colorway. Use `bg-[var(--panel)] hover:bg-[var(--panel-hover)]`.
  A fixed `hover:bg-[#…]` is not allowed (`test/global-css.test.ts`).
- **Board names wrap evenly** (`text-balance`), so `ESP32-C3-DevKitC-02` no longer leaves
  "02" alone on a line.
- **URL state changes start from the address bar.** Next re-renders a pushed URL a moment
  later, so a change built on the rendered state can undo the one before it.
  `usePinoutUrlState` takes a function of the current state.
- `e2e/pin-table-and-rows.spec.ts` checks these in a browser.
