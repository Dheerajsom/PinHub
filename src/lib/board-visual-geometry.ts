// Geometry engine: turns a board's source-backed `pinout` plus its visual
// template (board-visuals.ts) into concrete coordinates for the drawing and an
// anchor per electrical pin. No pin labels live here — pins are read straight
// from the board data, so this file never becomes a second source of truth.
//
// Generic boards use schematic outlines. Raspberry Pi variants add illustrative
// component artwork and header placement through raspberryPiGeometry. Neither
// drawing is a fabrication template: electrical labels stay source-backed,
// while decorative components and traces must never imply verified circuitry.

import type { Board, Pin } from "@/lib/boards";
import { boardPortrait, type BoardPortrait } from "@/lib/board-portraits";
import { raspberryPiGeometry, raspberryPiModel } from "@/lib/raspberry-pi-models";
import { familyArtFor, type FamilyArt } from "@/lib/board-family-art";
import {
  stackedFontSize,
  stackedLabelExtent,
  wrapStackedLabel,
} from "@/components/board-visual/label-layout";
import {
  accentForBoard,
  boardVisuals,
  type BoardVisual,
  type PortKind,
} from "@/lib/board-visuals";

export type Side = "left" | "right" | "top" | "bottom";

export type PinAnchor = {
  /** Stable, globally-unique key — grouped pinouts reuse pin positions, so we
   *  key on the connector row + index, never on position alone. */
  key: string;
  pin: Pin;
  group?: string;
  cx: number;
  cy: number;
  side: Side;
  /** Rail point just outside the board edge where an expanded label sits. */
  labelX: number;
  labelY: number;
  /**
   * Where the label sits relative to its rail point. Rotated labels are all
   * drawn with the same -90° rotation so the whole sheet reads bottom-to-top
   * (tilt your head once, not twice), which means the anchor is what steers a
   * label away from the board: "start" grows up out of the rail point, "end"
   * grows down from it. Getting this wrong runs the label back across the pads.
   */
  labelAnchor: "start" | "middle" | "end";
  /** Render the label rotated (dense top/bottom headers). */
  rotateLabel: boolean;
};

export type Rect = { x: number; y: number; w: number; h: number; rx?: number };
export type PortMark = Rect & { kind: PortKind; side: Side };
export type Hole = { x: number; y: number; r: number };

/** Silkscreen annotation lettered onto the board face (decorative, aria-hidden). */
export type SilkText = { x: number; y: number; text: string; size: number };
/** Silkscreen rule, e.g. the delimiter under a debugger section. */
export type SilkLine = {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dashed?: boolean;
};

export type BoardGeometry = {
  /** Selects a model-specific decorative illustration without changing pin data. */
  artworkId?: string;
  /** Portrait whose headers line up with the interactive pads. */
  portraitId?: string;
  /** Family-level decorative features (module can, buttons, debugger section). */
  familyArt?: FamilyArt;
  /** The template's recorded USB edge, which orients the family features. */
  usbEdge?: BoardVisual["usb"];
  /**
   * Set when the pads follow the catalog's signal order rather than the
   * physical pin sequence printed on the board (shield-split headers).
   */
  orderNote?: string;
  kind: BoardVisual["headerKind"];
  vbw: number;
  vbh: number;
  body: Rect;
  accent: string;
  headerZones: Rect[];
  /** Curated connectors, placed on the edges the visual template records. */
  ports: PortMark[];
  /** Mounting holes, drawn as plated corner holes on boards that have them. */
  holes: Hole[];
  anchors: PinAnchor[];
  padR: number;
  /** Drawn centre-to-centre pin spacing; sets the step of the header. */
  pitch: number;
  /** Silkscreen lettering and rules the builder derives from the board data
   *  (connector designators, section delimiters). Purely decorative. */
  silk?: { texts: SilkText[]; lines: SilkLine[] };
  /** How the pins are arranged — e.g. "2 × 20". */
  arrangement: string;
  notToScale: boolean;
  orientation: string;
  revisionNote?: string;
  /**
   * Draw the pads on a flat outline with no illustrated components. The
   * planner's sheet sets it: there the pins are the subject, and decorative
   * parts would compete with the rings that mark a plan.
   */
  plain?: boolean;
};

/** Leave room for connector shells which overhang the PCB. */
export function wholeBoardFrame({ body }: BoardGeometry): Rect {
  const mx = Math.max(24, body.w * 0.065);
  const my = Math.max(28, body.h * 0.065);
  return { x: body.x - mx, y: body.y - my, w: body.w + mx * 2, h: body.h + my * 2 };
}

// --- tunable layout constants (all in viewBox units) -----------------------
const PAD_R = 13;
const EDGE_PITCH = 46; // edge-dual / shield row spacing
const COL_PITCH = 44; // header2x column spacing
const SIDE_MARGIN = 28;
const MIN_LABEL_SIDE = 175; // edge-dual side rails
const MIN_LABEL_BAND = 120; // rotated top/bottom rails

// Advance width of one label character at the drawing's label size. Label rails
// are sized from the longest label they have to hold rather than a fixed band,
// so a board with long signal names gets the room instead of clipping.
const LABEL_CHAR_W = 10.4;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function longestLabel(pins: Pin[]): number {
  return pins.reduce((n, pin) => Math.max(n, pin.label.length), 0);
}

/** Rail depth needed to hold the longest label in `pins`, within bounds. */
function railFor(pins: Pin[], min: number, max = 460): number {
  return clamp(longestLabel(pins) * LABEL_CHAR_W + 34, min, max);
}

function clampPitch(pitch: number, count: number, max: number): number {
  // Keep very dense headers from exploding the viewBox.
  if (count <= 1) return pitch;
  const total = (count - 1) * pitch;
  if (total <= max) return pitch;
  return max / (count - 1);
}

type EdgeRows = { left: Pin[]; right: Pin[]; leftGroup?: string; rightGroup?: string };

/**
 * Resolve the two edge rows for an edge-dual board (from pins or groups). A
 * grouped board's header names come along: J2 and J3 can both start at pin 1,
 * so a position without its header names two pads.
 */
function edgeRows(board: Board, visual: BoardVisual): EdgeRows {
  const p = board.pinout;
  if (visual.source === "groups" && p?.groups && p.groups.length >= 2) {
    const [left, right] = p.groups;
    return { left: left.pins, right: right.pins, leftGroup: left.label, rightGroup: right.label };
  }
  return { left: p?.pins?.left ?? [], right: p?.pins?.right ?? [] };
}

// Pi maps already have their own artwork and dimensions, including Pico.
function mapPortrait(id: string) {
  return raspberryPiModel(id) ? undefined : boardPortrait(id);
}

function buildEdgeDual(board: Board, visual: BoardVisual): Omit<BoardGeometry, "kind"> {
  const { left, right, leftGroup, rightGroup } = edgeRows(board, visual);
  const n = Math.max(left.length, right.length, 1);
  const pitch = EDGE_PITCH;
  const headerLen = (n - 1) * pitch;
  const padPad = 70;
  const bodyH = headerLen + padPad * 2;
  const portrait = mapPortrait(board.id);
  const bodyW = portrait ? bodyH / portrait.aspect : Math.max(bodyH * visual.aspect, 220);

  const leftRail = railFor(left, MIN_LABEL_SIDE);
  const rightRail = railFor(right, MIN_LABEL_SIDE);

  const topMargin = 60;
  const bottomMargin = 60;
  const vbw = leftRail + bodyW + rightRail;
  const vbh = topMargin + bodyH + bottomMargin;

  const bodyX = leftRail;
  const bodyY = topMargin;
  const body: Rect = { x: bodyX, y: bodyY, w: bodyW, h: bodyH, rx: 22 };

  const edgeInset = 30;
  const leftX = bodyX + edgeInset;
  const rightX = bodyX + bodyW - edgeInset;
  const startY = bodyY + padPad;

  // Feather's 12-pin header ends level with the far end of the 16-pin
  // header. The LiPo socket occupies the missing pitches near USB.
  const firstY = (length: number) => startY + (visual.template === "feather" ? (n - length) * pitch : 0);
  const anchors: PinAnchor[] = [];
  left.forEach((pin, i) => {
    const cy = firstY(left.length) + i * pitch;
    anchors.push({
      key: `pL:${i}`,
      pin,
      ...(leftGroup ? { group: leftGroup } : {}),
      cx: leftX,
      cy,
      side: "left",
      labelX: bodyX - 18,
      labelY: cy,
      labelAnchor: "end",
      rotateLabel: false,
    });
  });
  right.forEach((pin, i) => {
    const cy = firstY(right.length) + i * pitch;
    anchors.push({
      key: `pR:${i}`,
      pin,
      ...(rightGroup ? { group: rightGroup } : {}),
      cx: rightX,
      cy,
      side: "right",
      labelX: bodyX + bodyW + 18,
      labelY: cy,
      labelAnchor: "start",
      rotateLabel: false,
    });
  });

  // Each strip is drawn to its own row's length. Sizing both to the longer row
  // would draw contacts that are not there — on a 7+7 module that is a lie the
  // reader could act on.
  const strip = (count: number, x: number): Rect => ({
    x: x - PAD_R - 6,
    y: firstY(count) - PAD_R - 6,
    w: (PAD_R + 6) * 2,
    h: Math.max(count - 1, 0) * pitch + (PAD_R + 6) * 2,
    rx: 8,
  });
  const headerZones: Rect[] = [
    strip(left.length, leftX),
    strip(right.length, rightX),
  ].filter((zone) => zone.h > 0);

  return {
    vbw,
    vbh,
    body,
    accent: accentForBoard(board.id, board.vendor),
    headerZones,
    // Both long edges are castellated pads on these modules, so every curated
    // connector lives on the end the template records.
    ports: boardPorts(visual, body, visual.usb === "bottom" ? "bottom" : "top"),
    holes: [],
    anchors,
    padR: PAD_R,
    pitch,
    arrangement: `2 × ${n}`,
    notToScale: Boolean(visual.notToScale),
    orientation: visual.orientation,
    revisionNote: visual.revisionNote,
  };
}

// A 2xN header board is drawn as the whole board: the outline in its curated
// proportions, the connector inset from the top edge where these boards carry
// it, and the labels taken out to rails clear of the outline — the odd row up
// out of the top edge, the even row down past the bottom of the board, so no
// signal name is ever drawn back across a pad it does not belong to.
function buildHeader2x(board: Board, visual: BoardVisual): Omit<BoardGeometry, "kind"> {
  const p = board.pinout;
  const odd = p?.pins?.left ?? []; // odd positions, 1 3 5 …
  const even = p?.pins?.right ?? []; // even positions, 2 4 6 …
  const n = Math.max(odd.length, even.length, 1);
  const pitch = clampPitch(COL_PITCH, n, 1100);
  const headerLen = (n - 1) * pitch;
  const hpad = 78;
  const bodyW = headerLen + hpad * 2;

  // A little more room than the text strictly needs, so a name never reads as
  // if it were about to run off the sheet.
  const topRail = railFor(odd, MIN_LABEL_BAND) + 12;
  const bottomRail = railFor(even, MIN_LABEL_BAND) + 12;

  const rowGap = 46;
  const edgeToRow = 52; // board top edge down to the odd row
  // The board's own proportions, floored so the connector never fills the
  // outline it is supposed to sit on.
  const bodyH = clamp(bodyW / visual.aspect, edgeToRow + rowGap + 150, 900);

  const vbw = SIDE_MARGIN + bodyW + SIDE_MARGIN;
  const vbh = topRail + bodyH + bottomRail;

  const bodyX = SIDE_MARGIN;
  const bodyY = topRail;
  const body: Rect = { x: bodyX, y: bodyY, w: bodyW, h: bodyH, rx: 18 };

  const startX = bodyX + hpad;
  const oddRowY = bodyY + edgeToRow;
  const evenRowY = oddRowY + rowGap;

  const anchors: PinAnchor[] = [];
  odd.forEach((pin, i) => {
    const cx = startX + i * pitch;
    anchors.push({
      key: `pL:${i}`,
      pin,
      cx,
      cy: oddRowY,
      side: "top",
      labelX: cx,
      labelY: bodyY - 20,
      labelAnchor: "start", // grows up, out of the sheet's top rail
      rotateLabel: true,
    });
  });
  even.forEach((pin, i) => {
    const cx = startX + i * pitch;
    anchors.push({
      key: `pR:${i}`,
      pin,
      cx,
      cy: evenRowY,
      side: "bottom",
      labelX: cx,
      labelY: bodyY + bodyH + 20,
      labelAnchor: "end", // grows down, away from the pads
      rotateLabel: true,
    });
  });

  const headerZones: Rect[] = [
    {
      x: startX - PAD_R - 8,
      y: oddRowY - PAD_R - 8,
      w: headerLen + (PAD_R + 8) * 2,
      h: rowGap + (PAD_R + 8) * 2,
      rx: 8,
    },
  ];

  return {
    vbw,
    vbh,
    body,
    accent: accentForBoard(board.id, board.vendor),
    headerZones,
    ports: boardPorts(visual, body, "bottom"),
    holes: corners(body, 30),
    anchors,
    padR: PAD_R,
    pitch,
    arrangement: `2 × ${n}`,
    notToScale: Boolean(visual.notToScale),
    orientation: visual.orientation,
    revisionNote: visual.revisionNote,
  };
}

/** Register source pins to a documented top-edge header on the product portrait. */
function portraitHeaderGeometry(
  board: Board,
  visual: BoardVisual,
  rows: { left: Pin[]; right: Pin[] },
  aspect: number,
  header: NonNullable<BoardPortrait["topHeader"]>,
): BoardGeometry {
  const pitch = COL_PITCH;
  const scale = pitch / 2.54;
  const w = header.boardWidth * scale;
  const h = w / aspect;
  const margin = Math.ceil(w * 0.065);
  const top = railFor(rows.right, MIN_LABEL_BAND) + 12;
  const bottom = railFor(rows.left, MIN_LABEL_BAND) + 12;
  const body = { x: margin, y: top, w, h };
  const startX = body.x + header.firstX * scale;
  const outerY = body.y + header.outerY * scale;
  const pinRow = (pins: Pin[], inner: boolean): PinAnchor[] => pins.map((pin, i) => {
    const cx = startX + Math.floor((pin.position - 1) / 2) * pitch;
    return {
      pin, key: `p${inner ? "L" : "R"}:${i}`, cx, cy: outerY + (inner ? pitch : 0),
      side: inner ? "bottom" : "top", rotateLabel: true, labelX: cx,
      labelY: inner ? top + h + 20 : top - 20, labelAnchor: inner ? "end" : "start",
    };
  });
  const columns = Math.max(rows.left.length, rows.right.length);
  return {
    kind: "header2x", portraitId: board.id, body, vbw: w + margin * 2, vbh: top + h + bottom,
    anchors: [...pinRow(rows.left, true), ...pinRow(rows.right, false)], pitch, padR: PAD_R,
    headerZones: [{ x: startX - pitch / 2, y: outerY - pitch / 2, w: columns * pitch, h: 2 * pitch, rx: 4 }],
    ports: [], holes: [], accent: accentForBoard(board.id, board.vendor), arrangement: `2 × ${columns}`,
    notToScale: false, orientation: "Component side up. Pin 1 is at the left end of the header, on the inner row.",
    revisionNote: visual.revisionNote,
  };
}

function buildShieldSplit(board: Board, visual: BoardVisual): Omit<BoardGeometry, "kind"> {
  const p = board.pinout;
  const groups = p?.groups ?? [];
  // shield-split is only assigned to 2-group boards. If a board with 3+ groups
  // were ever pointed here, the extra groups' pins would be unanchored and the
  // validation gate's anchor-count check would fail the build (by design).
  const topRow = groups[0]?.pins ?? [];
  const bottomRow = groups[1]?.pins ?? [];
  const topLabel = groups[0]?.label ?? "Header A";
  const bottomLabel = groups[1]?.label ?? "Header B";
  const n = Math.max(topRow.length, bottomRow.length, 1);
  const pitch = clampPitch(EDGE_PITCH, n, 1500);
  const headerLen = (n - 1) * pitch;
  const hpad = 80;
  const bodyW = headerLen + hpad * 2;
  // Capped: at the board's true proportions a long shield leaves a large empty
  // field between the two header rows, and there is nothing truthful to put in
  // it. The outline is declared representative, so it is drawn compactly.
  const bodyH = clamp(bodyW / visual.aspect, 380, 520);

  const topRail = railFor(topRow, MIN_LABEL_BAND);
  const bottomRail = railFor(bottomRow, MIN_LABEL_BAND);
  const vbw = SIDE_MARGIN + bodyW + SIDE_MARGIN;
  const vbh = topRail + bodyH + bottomRail;

  const bodyX = SIDE_MARGIN;
  const bodyY = topRail;
  const body: Rect = { x: bodyX, y: bodyY, w: bodyW, h: bodyH, rx: 16 };

  const startX = bodyX + hpad;
  const topRowY = bodyY + 54;
  const bottomRowY = bodyY + bodyH - 54;

  const anchors: PinAnchor[] = [];
  topRow.forEach((pin, i) => {
    const cx = startX + i * pitch;
    anchors.push({
      key: `g0:${i}`,
      pin,
      group: topLabel,
      cx,
      cy: topRowY,
      side: "top",
      labelX: cx,
      labelY: bodyY - 20,
      labelAnchor: "start",
      rotateLabel: true,
    });
  });
  bottomRow.forEach((pin, i) => {
    const cx = startX + i * pitch;
    anchors.push({
      key: `g1:${i}`,
      pin,
      group: bottomLabel,
      cx,
      cy: bottomRowY,
      side: "bottom",
      labelX: cx,
      labelY: bodyY + bodyH + 20,
      labelAnchor: "end",
      rotateLabel: true,
    });
  });

  // Per-row widths: the two shield headers rarely hold the same number of pins,
  // and a footprint drawn to the longer row would show contacts that are not
  // on the board.
  const shieldRow = (count: number, y: number): Rect => ({
    x: startX - PAD_R - 6,
    y: y - PAD_R - 6,
    w: Math.max(count - 1, 0) * pitch + (PAD_R + 6) * 2,
    h: (PAD_R + 6) * 2,
    rx: 6,
  });
  const headerZones: Rect[] = [
    shieldRow(topRow.length, topRowY),
    shieldRow(bottomRow.length, bottomRowY),
  ];

  return {
    vbw,
    vbh,
    body,
    accent: accentForBoard(board.id, board.vendor),
    headerZones,
    // Shield headers run the length of both long edges, so the connectors go
    // on an end — which is where the Arduino-footprint boards carry them.
    ports: boardPorts(visual, body, "left"),
    holes: corners(body, 28),
    anchors,
    padR: PAD_R,
    pitch,
    arrangement: `${topRow.length} + ${bottomRow.length}`,
    notToScale: Boolean(visual.notToScale),
    orientation: visual.orientation,
    revisionNote: visual.revisionNote,
  };
}

function buildEdgeConnector(board: Board, visual: BoardVisual): Omit<BoardGeometry, "kind"> {
  const p = board.pinout;
  const flat: { pin: Pin; group: string }[] = [];
  for (const group of p?.groups ?? []) {
    for (const pin of group.pins) flat.push({ pin, group: group.label });
  }
  const n = Math.max(flat.length, 1);
  const pitch = clampPitch(40, n, 1200);
  const headerLen = (n - 1) * pitch;
  const hpad = 60;
  const bodyW = headerLen + hpad * 2;
  // Capped for the same reason as shield-split: only the bottom edge carries
  // contacts, so the board's full height would be mostly empty field.
  const bodyH = clamp(bodyW / visual.aspect, 300, 430);

  const bottomRail = railFor(
    flat.map((entry) => entry.pin),
    MIN_LABEL_BAND,
  );
  const topMargin = 44;
  const vbw = SIDE_MARGIN + bodyW + SIDE_MARGIN;
  const vbh = topMargin + bodyH + bottomRail;

  const bodyX = SIDE_MARGIN;
  const bodyY = topMargin;
  const body: Rect = { x: bodyX, y: bodyY, w: bodyW, h: bodyH, rx: 18 };

  const startX = bodyX + hpad;
  // The contact row sits on the board's bottom edge — these are edge fingers,
  // so the pads straddle the outline rather than sitting inside it.
  const rowY = bodyY + bodyH - 26;

  const anchors: PinAnchor[] = flat.map((entry, i) => {
    const cx = startX + i * pitch;
    return {
      key: `e:${i}`,
      pin: entry.pin,
      group: entry.group,
      cx,
      cy: rowY,
      side: "bottom",
      labelX: cx,
      labelY: bodyY + bodyH + 20,
      labelAnchor: "end",
      rotateLabel: true,
    };
  });

  const headerZones: Rect[] = [
    { x: startX - PAD_R - 6, y: rowY - PAD_R - 10, w: headerLen + (PAD_R + 6) * 2, h: (PAD_R + 10) * 2, rx: 4 },
  ];

  return {
    vbw,
    vbh,
    body,
    accent: accentForBoard(board.id, board.vendor),
    headerZones,
    // The bottom edge is the gold connector itself, so anything else the
    // template records goes on the top edge.
    ports: boardPorts(visual, body, "top"),
    holes: [],
    anchors,
    padR: PAD_R,
    pitch,
    arrangement: `1 × ${n}`,
    notToScale: Boolean(visual.notToScale),
    orientation: visual.orientation,
    revisionNote: visual.revisionNote,
  };
}

// --- Nucleo-144 Zio --------------------------------------------------------
// A tall board with four stacked dual-row Zio headers, two down each long
// edge, and the debugger section across the top. Groups arrive in connector
// order (CN7, CN8, CN9, CN10 per ST UM2407 Figure 16) and are placed in the
// connectors' true positions: CN8/CN9 down the left edge, CN7/CN10 down the
// right, pin 1 at the top of every header, odd pins in the left sub-column.
const ZIO_ROW_PITCH = 56; // centre-to-centre row spacing within a header
const ZIO_COL_GAP = 36; // spacing between a header's two pin columns
const ZIO_EDGE_INSET = 32; // outer pin column, in from the board edge
const ZIO_STACK_GAP = 92; // last row of the upper header to first of the lower
const ZIO_DEBUG_H = 170; // the delimited debugger section across the top
const ZIO_LABEL_STAGGER = 12; // both pins of a row share a rail, offset apart

const ZIO_SLOTS: Array<{ side: "left" | "right"; lower: boolean }> = [
  { side: "right", lower: false }, // CN7
  { side: "left", lower: false }, // CN8
  { side: "left", lower: true }, // CN9
  { side: "right", lower: true }, // CN10
];

function buildZioQuad(board: Board, visual: BoardVisual): Omit<BoardGeometry, "kind"> {
  const groups = board.pinout?.groups ?? [];
  const rowsOf = (index: number) =>
    Math.ceil((groups[index]?.pins.length ?? 0) / 2);
  const edgeSpan = (upper: number, lower: number) =>
    Math.max(rowsOf(upper) - 1, 0) * ZIO_ROW_PITCH +
    ZIO_STACK_GAP +
    Math.max(rowsOf(lower) - 1, 0) * ZIO_ROW_PITCH;

  // Measured row heights, when the board records them, place each header
  // where it sits; otherwise the upper headers align and the lower ones follow.
  const measured = visual.firstRowMm?.length === groups.length ? visual.firstRowMm : undefined;
  const measuredTop = measured ? Math.min(...measured) : 0;
  const measuredY = (gi: number) => ((measured?.[gi] ?? 0) - measuredTop) * ZIO_ROW_PITCH / 2.54;
  const connSpan = measured
    ? Math.max(...groups.map((_, gi) => measuredY(gi) + Math.max(rowsOf(gi) - 1, 0) * ZIO_ROW_PITCH))
    : Math.max(edgeSpan(1, 2), edgeSpan(0, 3));
  const topPad = 54; // debugger delimiter down to the first pin row
  const bottomPad = 84;
  const bodyH = ZIO_DEBUG_H + topPad + connSpan + bottomPad;
  const bodyW = Math.max(Math.round(bodyH * visual.aspect), 320);

  const leftPins = [...(groups[1]?.pins ?? []), ...(groups[2]?.pins ?? [])];
  const rightPins = [...(groups[0]?.pins ?? []), ...(groups[3]?.pins ?? [])];
  const leftRail = railFor(leftPins, MIN_LABEL_SIDE);
  const rightRail = railFor(rightPins, MIN_LABEL_SIDE);

  const topMargin = 56;
  const bottomMargin = 60;
  const vbw = leftRail + bodyW + rightRail;
  const vbh = topMargin + bodyH + bottomMargin;

  const bodyX = leftRail;
  const bodyY = topMargin;
  const body: Rect = { x: bodyX, y: bodyY, w: bodyW, h: bodyH, rx: 20 };
  const connTop = bodyY + ZIO_DEBUG_H + topPad;

  const anchors: PinAnchor[] = [];
  const headerZones: Rect[] = [];
  const silkTexts: SilkText[] = [];

  groups.forEach((group, gi) => {
    const slot = ZIO_SLOTS[gi % ZIO_SLOTS.length];
    const rows = rowsOf(gi);
    const upperIndex = slot.side === "left" ? 1 : 0;
    const firstY = measured
      ? connTop + measuredY(gi)
      : slot.lower
      ? connTop +
        Math.max(rowsOf(upperIndex) - 1, 0) * ZIO_ROW_PITCH +
        ZIO_STACK_GAP
      : connTop;

    const outerX =
      slot.side === "left"
        ? bodyX + ZIO_EDGE_INSET
        : bodyX + bodyW - ZIO_EDGE_INSET;
    const innerX =
      slot.side === "left" ? outerX + ZIO_COL_GAP : outerX - ZIO_COL_GAP;
    const labelX = slot.side === "left" ? bodyX - 18 : bodyX + bodyW + 18;

    group.pins.forEach((pin, i) => {
      const row = Math.floor(i / 2);
      const cy = firstY + row * ZIO_ROW_PITCH;
      // Odd pin numbers sit in the left sub-column of every Zio header, which
      // is the outer column on the left edge and the inner one on the right.
      const oddColumn = i % 2 === 0;
      const outer = slot.side === "left" ? oddColumn : !oddColumn;
      anchors.push({
        key: `g${gi}:${i}`,
        pin,
        group: group.label,
        cx: outer ? outerX : innerX,
        cy,
        side: slot.side,
        labelX,
        // The row pair shares one rail point, so the two labels straddle the
        // row — the stagger ST's own Zio sheets use. The odd (lower-numbered)
        // pin always takes the upper slot, so every pair reads in pin order.
        labelY: cy + (oddColumn ? -ZIO_LABEL_STAGGER : ZIO_LABEL_STAGGER),
        labelAnchor: slot.side === "left" ? "end" : "start",
        rotateLabel: false,
      });
    });

    const zone: Rect = {
      x: Math.min(outerX, innerX) - (PAD_R + 6),
      y: firstY - (PAD_R + 6),
      w: ZIO_COL_GAP + (PAD_R + 6) * 2,
      h: Math.max(rows - 1, 0) * ZIO_ROW_PITCH + (PAD_R + 6) * 2,
      rx: 8,
    };
    headerZones.push(zone);

    // The connector's designator, lettered above its strip the way the board's
    // own silkscreen carries it ("CN7 Zio (upper right)" -> "CN7").
    const designator = group.label.split(/\s+/)[0] ?? group.label;
    silkTexts.push({
      x: zone.x + zone.w / 2,
      y: zone.y - 14,
      text: designator,
      size: 15,
    });
  });

  // The debugger section: a dashed silkscreen delimiter with the part name,
  // the one feature every Nucleo owner orients the board by.
  silkTexts.push({
    x: bodyX + bodyW / 2,
    y: bodyY + ZIO_DEBUG_H * 0.5 + 8,
    text: "STLINK-V3E",
    size: 22,
  });
  const silkLines: SilkLine[] = [
    {
      x1: bodyX + 18,
      y1: bodyY + ZIO_DEBUG_H,
      x2: bodyX + bodyW - 18,
      y2: bodyY + ZIO_DEBUG_H,
      dashed: true,
    },
  ];

  // Curated connectors: the debug USB on the recorded top edge, the user USB
  // and Ethernet jack along the bottom — where the MB1364 carries them.
  const portList = visual.ports ?? [];
  const ports: PortMark[] = [];
  if (portList.length && visual.usb && visual.usb !== "none") {
    ports.push(edgeMark(portList[0], visual.usb, body, 0.5));
  }
  const rest = portList.slice(visual.usb && visual.usb !== "none" ? 1 : 0);
  rest.forEach((kind, index) => {
    ports.push(edgeMark(kind, "bottom", body, spot(index, rest.length)));
  });

  return {
    vbw,
    vbh,
    body,
    accent: accentForBoard(board.id, board.vendor),
    headerZones,
    ports,
    holes: corners(body, 30),
    anchors,
    padR: PAD_R,
    pitch: ZIO_COL_GAP,
    silk: { texts: silkTexts, lines: silkLines },
    arrangement: groups.map((_, gi) => `2×${rowsOf(gi)}`).join(" + "),
    notToScale: Boolean(visual.notToScale),
    orientation: visual.orientation,
    revisionNote: visual.revisionNote,
  };
}

// Function-grouped boards have no resolvable physical coordinates, so their
// sheet is openly schematic: one labelled strip per function block. Column
// spacing follows the longest signal name in the board so every pad can carry
// its label on the drawing — a field of numbered dots you have to hover to
// identify is not a pin map.
function buildGroupStrips(board: Board, visual: BoardVisual): Omit<BoardGeometry, "kind"> {
  const p = board.pinout;
  const groups = p?.groups ?? [];
  const allPins = groups.flatMap((group) => group.pins);

  // Labels are split on "/" and stacked, so a column only has to be as wide as
  // the longest *segment* ("18 / A4" needs room for "18", not for both).
  const longestSegment = allPins.reduce((n, pin) => {
    for (const segment of pin.label.split("/")) {
      n = Math.max(n, segment.trim().length);
    }
    return n;
  }, 0);
  const colPitch = clamp(longestSegment * 8.6 + 26, 78, 190);
  const perRow = clamp(Math.round(880 / colPitch), 5, 11);
  const stackedFont = stackedFontSize(colPitch);
  const tallestLabel = allPins.reduce((height, pin) => {
    const lines = wrapStackedLabel(pin.label, colPitch, stackedFont);
    return Math.max(height, stackedLabelExtent(lines, stackedFont).height);
  }, 0);
  // Leave a full pad radius plus a small visual gutter below the tallest
  // losslessly wrapped label before the next row begins.
  const rowPitch = Math.max(
    96,
    Math.ceil(PAD_R * 2 + 16 + tallestLabel - stackedFont / 2 + 8),
  );
  const stripGap = 30;
  const stripTitleH = 36;

  const contentW = perRow * colPitch;
  const vbw = SIDE_MARGIN * 2 + contentW;
  const bodyX = SIDE_MARGIN;

  let cursorY = 30;
  const anchors: PinAnchor[] = [];
  const headerZones: Rect[] = [];

  groups.forEach((group, gi) => {
    cursorY += stripTitleH;
    const rows = Math.ceil(group.pins.length / perRow);
    const zoneTop = cursorY - stripTitleH + 8;
    group.pins.forEach((pin, i) => {
      const r = Math.floor(i / perRow);
      const c = i % perRow;
      const cx = bodyX + colPitch / 2 + c * colPitch;
      const cy = cursorY + r * rowPitch + 18;
      anchors.push({
        key: `g${gi}:${i}`,
        pin,
        group: group.label,
        cx,
        cy,
        side: "bottom",
        labelX: cx,
        labelY: cy + PAD_R + 16,
        labelAnchor: "middle",
        rotateLabel: false,
      });
    });
    const zoneBottom = cursorY + (rows - 1) * rowPitch + 18 + rowPitch * 0.72;
    // Each block is only as wide as it needs to be. A four-pin power block
    // framed across eleven columns reads as seven missing pins.
    const occupied = Math.min(group.pins.length, perRow);
    headerZones.push({
      x: bodyX,
      y: zoneTop,
      w: occupied * colPitch,
      h: zoneBottom - zoneTop,
      rx: 10,
    });
    cursorY = zoneBottom + stripGap;
  });

  const vbh = cursorY + 10;
  // No board outline: this sheet makes no claim about the board's shape. The
  // body is recorded as the full sheet so downstream code has a sane frame.
  const body: Rect = { x: bodyX, y: 0, w: contentW, h: vbh, rx: 0 };

  return {
    vbw,
    vbh,
    body,
    accent: accentForBoard(board.id, board.vendor),
    headerZones,
    ports: [],
    holes: [],
    anchors,
    padR: PAD_R,
    pitch: colPitch,
    arrangement: `${groups.length} function blocks`,
    notToScale: true,
    orientation: visual.orientation,
    revisionNote: visual.revisionNote,
  };
}

// --- connectors and mounting holes -----------------------------------------

// Relative size of each connector, as a fraction of the edge it sits on. These
// are the proportions that make a connector recognizable at a glance — an
// Ethernet jack is the widest thing on an SBC, a JST battery lead is a nub —
// which is the whole job of drawing them: orienting the reader, not specifying
// the board.
const portSpan: Record<PortKind, number> = {
  ethernet: 0.155,
  "usb-a": 0.135,
  hdmi: 0.11,
  "usb-c": 0.085,
  "usb-mini": 0.085,
  "usb-micro": 0.075,
  barrel: 0.075,
  jst: 0.06,
  camera: 0.055,
  audio: 0.05,
};

const portDepth: Record<PortKind, number> = {
  ethernet: 40,
  "usb-a": 36,
  hdmi: 28,
  "usb-c": 22,
  "usb-mini": 24,
  "usb-micro": 22,
  barrel: 30,
  jst: 20,
  camera: 18,
  audio: 24,
};

/** A connector straddling one edge of the board, centred `at` along that edge. */
function edgeMark(kind: PortKind, side: Side, body: Rect, at: number): PortMark {
  const along = side === "left" || side === "right" ? body.h : body.w;
  const across = clamp(along * portSpan[kind], 26, 180);
  const depth = portDepth[kind];

  if (side === "top" || side === "bottom") {
    const y = side === "top" ? body.y - depth * 0.55 : body.y + body.h - depth * 0.45;
    return { kind, side, x: body.x + along * at - across / 2, y, w: across, h: depth, rx: 4 };
  }
  const x = side === "left" ? body.x - depth * 0.55 : body.x + body.w - depth * 0.45;
  return { kind, side, x, y: body.y + along * at - across / 2, w: depth, h: across, rx: 4 };
}

/**
 * Places the curated connectors: the first one on the board's recorded USB
 * edge, the rest spread along `spread` — the edge the header does not occupy.
 * Boards whose template records no ports get none; nothing is invented here.
 */
function boardPorts(
  visual: BoardVisual,
  body: Rect,
  spread: Side,
): PortMark[] {
  const list = visual.ports ?? [];
  if (!list.length) return [];

  const usbEdge = visual.usb ?? "none";
  const marks: PortMark[] = [];
  let rest = list;

  if (usbEdge !== "none") {
    // Down the same edge when the USB shares it with the other connectors.
    const stacked = usbEdge === spread ? list : [list[0]];
    stacked.forEach((kind, index) => {
      marks.push(edgeMark(kind, usbEdge, body, spot(index, stacked.length)));
    });
    rest = usbEdge === spread ? [] : list.slice(1);
  }

  rest.forEach((kind, index) => {
    marks.push(edgeMark(kind, spread, body, spot(index, rest.length)));
  });

  return marks;
}

// Even spacing across the usable middle of an edge, leaving the corners for
// mounting holes.
function spot(index: number, count: number): number {
  if (count <= 1) return 0.5;
  return 0.17 + (index * 0.66) / (count - 1);
}

function corners(body: Rect, inset: number): Hole[] {
  const r = 9;
  return [
    { x: body.x + inset, y: body.y + inset, r },
    { x: body.x + body.w - inset, y: body.y + inset, r },
    { x: body.x + inset, y: body.y + body.h - inset, r },
    { x: body.x + body.w - inset, y: body.y + body.h - inset, r },
  ];
}

// Shield-split rows are laid out from the catalog's groups (D0 upward, then
// analog and power), which is not the sequence printed along the real headers.
export const SHIELD_ORDER_NOTE =
  "Header pads are drawn in the catalog's signal order, not the physical sequence along the board's headers; match pins by name.";

const builders: Record<
  BoardVisual["headerKind"],
  (board: Board, visual: BoardVisual) => Omit<BoardGeometry, "kind">
> = {
  header2x: buildHeader2x,
  "edge-dual": buildEdgeDual,
  "shield-split": buildShieldSplit,
  "edge-connector": buildEdgeConnector,
  "group-strips": buildGroupStrips,
  "zio-quad": buildZioQuad,
};

// The planner's sheet for a two-row connector: the two rows as a connector
// chart, labels out to either side, and nothing else. It makes no claim about
// the board around the pins, so the pads can be drawn large enough to pick one
// out of forty. A 2xN header's rows sit together, as they do on the part; a
// module's two edges stay apart, so the chart never reads as one header.
// Anchor keys match the board drawings (`pL:n`, `pR:n`), so a shared plan
// means the same pins on either.
function buildPlanSheet(board: Board, visual: BoardVisual): Omit<BoardGeometry, "kind"> | null {
  const edges = visual.headerKind === "edge-dual";
  if (!edges && visual.headerKind !== "header2x") return null;
  const { left, right, leftGroup, rightGroup }: EdgeRows = edges
    ? edgeRows(board, visual)
    : { left: board.pinout?.pins?.left ?? [], right: board.pinout?.pins?.right ?? [] };
  if (!left.length && !right.length) return null;
  const n = Math.max(left.length, right.length, 1);
  const pitch = EDGE_PITCH;
  const inset = PAD_R + 14;
  const columnGap = edges ? 190 : 58;
  const margin = 26;
  const leftRail = railFor(left, 112);
  const rightRail = railFor(right, 112);
  const body: Rect = {
    x: leftRail,
    y: margin,
    w: columnGap + inset * 2,
    h: (n - 1) * pitch + inset * 2,
    rx: 12,
  };

  const anchors: PinAnchor[] = [];
  const column = (pins: Pin[], side: "left" | "right") => {
    const cx = side === "left" ? body.x + inset : body.x + body.w - inset;
    const group = side === "left" ? leftGroup : rightGroup;
    pins.forEach((pin, i) => {
      const cy = body.y + inset + i * pitch;
      anchors.push({
        key: `${side === "left" ? "pL" : "pR"}:${i}`,
        pin,
        ...(group ? { group } : {}),
        cx,
        cy,
        side,
        labelX: side === "left" ? body.x - 16 : body.x + body.w + 16,
        labelY: cy,
        labelAnchor: side === "left" ? "end" : "start",
        rotateLabel: false,
      });
    });
  };
  column(left, "left");
  column(right, "right");

  return {
    vbw: leftRail + body.w + rightRail,
    vbh: body.h + margin * 2,
    body,
    accent: accentForBoard(board.id, board.vendor),
    headerZones: [],
    ports: [],
    holes: [],
    anchors,
    padR: PAD_R,
    pitch,
    arrangement: `2 × ${n}`,
    notToScale: true,
    orientation: edges
      ? "Connector chart: the two edge rows in the catalog's order, not a drawing of the board."
      : "Connector chart: both header rows in the catalog's order, not a drawing of the board.",
    plain: true,
  };
}

// The connector chart for headers that the board drawing lays along a long
// edge (shield headers, edge fingers). Those drawings can only fit a row of
// pads by turning every label on its side, so the chart turns the rows instead:
// each connector becomes a column of pads with its signal names read left to
// right, titled with the connector's name. A connector longer than
// COLUMN_ROWS wraps into further columns, in reading order, so a 54-pin Mega
// header is three short columns rather than one sheet five times taller than
// it is wide. Anchor keys match the board drawing (`g0:n`, `g1:n`, `e:n`).
const COLUMN_ROWS = 18;
const COLUMN_TITLE = 14;
const COLUMN_TITLE_CHAR_W = COLUMN_TITLE * 0.76; // mono advance plus 0.16em tracking
const COLUMN_LABEL_GAP = 14;
const COLUMN_GUTTER = 40;

function buildColumnSheet(board: Board, visual: BoardVisual): Omit<BoardGeometry, "kind"> | null {
  const groups = board.pinout?.groups ?? [];
  // The same connectors, and the same keys, as the board drawing's builder.
  const connectors = visual.headerKind === "shield-split"
    ? groups.slice(0, 2).map((group, gi) => ({
        label: group.label,
        entries: group.pins.map((pin, i) => ({ pin, key: `g${gi}:${i}` })),
      }))
    : (() => {
        let index = 0;
        return groups.map((group) => ({
          label: group.label,
          entries: group.pins.map((pin) => ({ pin, key: `e:${index++}` })),
        }));
      })();
  if (!connectors.some((connector) => connector.entries.length)) return null;

  const pitch = EDGE_PITCH;
  const margin = 26;
  const titleBand = COLUMN_TITLE + 22;
  const top = margin + titleBand + PAD_R;
  const anchors: PinAnchor[] = [];
  const texts: SilkText[] = [];
  let x = margin;
  let tallest = 1;

  for (const connector of connectors) {
    const count = connector.entries.length;
    if (!count) continue;
    const columns = Math.ceil(count / COLUMN_ROWS);
    const rows = Math.ceil(count / columns);
    tallest = Math.max(tallest, rows);
    const blockStart = x;
    let columnX = x;
    for (let c = 0; c < columns; c += 1) {
      const chunk = connector.entries.slice(c * rows, (c + 1) * rows);
      const cx = columnX + PAD_R;
      chunk.forEach(({ pin, key }, r) => {
        const cy = top + r * pitch;
        anchors.push({
          key,
          pin,
          group: connector.label,
          cx,
          cy,
          side: "right",
          labelX: cx + PAD_R + COLUMN_LABEL_GAP,
          labelY: cy,
          labelAnchor: "start",
          rotateLabel: false,
        });
      });
      const labelW = longestLabel(chunk.map((entry) => entry.pin)) * LABEL_CHAR_W;
      columnX += PAD_R * 2 + COLUMN_LABEL_GAP + labelW + COLUMN_GUTTER;
    }
    // The block is as wide as its columns or its title, whichever is wider, so
    // a long connector name never runs into the next connector's.
    const titleW = connector.label.length * COLUMN_TITLE_CHAR_W;
    const blockW = Math.max(columnX - blockStart, titleW + COLUMN_GUTTER);
    texts.push({ x: blockStart + titleW / 2, y: margin + COLUMN_TITLE, text: connector.label, size: COLUMN_TITLE });
    x = blockStart + blockW;
  }

  const vbw = x - COLUMN_GUTTER + margin;
  const vbh = top + (tallest - 1) * pitch + PAD_R + margin;
  const body: Rect = { x: margin / 2, y: margin / 2, w: vbw - margin, h: vbh - margin, rx: 12 };
  return {
    vbw,
    vbh,
    body,
    accent: accentForBoard(board.id, board.vendor),
    headerZones: [],
    ports: [],
    holes: [],
    anchors,
    padR: PAD_R,
    pitch,
    silk: { texts, lines: [] },
    arrangement: connectors.map((connector) => `${connector.entries.length}`).join(" + "),
    notToScale: true,
    orientation: "Connector chart: each connector's pins in the catalog's order, not a drawing of the board.",
    plain: true,
  };
}

/**
 * The drawing a zoomable pin view should read its labels from, or null when
 * the board's own drawing already reads level and can simply be enlarged.
 * Every label on the returned sheet runs left to right: a board drawing whose
 * rows run along an edge (40-pin headers, shield headers, edge fingers) only
 * fits its labels sideways, and nobody should have to tilt their head to read
 * a pin name. Anchor keys match `geometry`, so selection carries across.
 */
export function readableDiagramFor(board: Board, geometry: BoardGeometry): BoardGeometry | null {
  const registered = Boolean(geometry.artworkId || geometry.portraitId);
  if (registered && !geometry.anchors.some((anchor) => anchor.rotateLabel)) return null;
  return buildBoardGeometry(board, { sheet: true }) ?? geometry;
}

/**
 * Build the full geometry for a board, or null if it has no pinout.
 * `sheet: true` builds the planner's drawing instead of the board's: a
 * connector chart for two-row connectors and the plain outline otherwise,
 * with no Raspberry Pi artwork and no illustrated components.
 */
export function buildBoardGeometry(
  board: Board,
  options: { sheet?: boolean } = {},
): BoardGeometry | null {
  if (!board.pinout) return null;
  const visual = boardVisuals[board.id];
  if (!visual) return null;
  if (options.sheet) {
    const sheet = buildPlanSheet(board, visual);
    if (sheet) return { kind: "edge-dual", ...sheet };
    const columns = visual.headerKind === "shield-split" || visual.headerKind === "edge-connector"
      ? buildColumnSheet(board, visual)
      : null;
    if (columns) return { kind: "edge-dual", ...columns, ...(visual.headerKind === "shield-split" ? { orderNote: SHIELD_ORDER_NOTE } : {}) };
    return { kind: visual.headerKind, ...builders[visual.headerKind](board, visual), plain: true };
  }
  const portrait = mapPortrait(board.id);
  if (visual.headerKind === "header2x" && portrait?.topHeader && board.pinout.pins) {
    return portraitHeaderGeometry(board, visual, board.pinout.pins, portrait.aspect, portrait.topHeader);
  }
  const familyArt = familyArtFor(board, visual) ?? undefined;
  return raspberryPiGeometry(board, {
    kind: visual.headerKind,
    ...builders[visual.headerKind](board, visual),
    familyArt,
    ...(visual.headerKind === "edge-dual" && portrait ? { portraitId: board.id } : {}),
    usbEdge: visual.usb,
    ...(visual.headerKind === "shield-split" ? { orderNote: SHIELD_ORDER_NOTE } : {}),
  });
}
