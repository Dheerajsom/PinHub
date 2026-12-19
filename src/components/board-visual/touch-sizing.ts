import type { BoardGeometry } from "@/lib/board-visual-geometry";

/** Keep hit regions inside the pin pitch; grow the sheet instead of overlapping pins. */
export function padHitRadius(geometry: BoardGeometry): number {
  return Math.min(geometry.pitch * 0.48, geometry.padR + 9);
}

/** The smallest comfortable touch target, in CSS px. */
export const TOUCH_TARGET = 44;

/**
 * The pad a tap at (x, y) means, and how wide that pad's hit area is on screen.
 * Pads drawn small cannot each have a 44 px area without overlapping, so a tap
 * belongs to the nearest pad centre within half a touch target. A tap inside a
 * larger pad always belongs to that pad.
 */
export function padAtTouch(svg: SVGSVGElement, x: number, y: number): { key: string; size: number } | null {
  let best: { key: string; size: number; distance: number } | null = null;
  for (const pad of svg.querySelectorAll(".bv-pad")) {
    const key = pad.getAttribute("data-pin-key");
    const hit = pad.querySelector('circle[fill="transparent"]')?.getBoundingClientRect();
    if (!key || !hit) continue;
    const distance = Math.hypot(x - hit.left - hit.width / 2, y - hit.top - hit.height / 2);
    if (distance > Math.max(TOUCH_TARGET, hit.width) / 2 || (best && best.distance <= distance)) continue;
    best = { key, size: hit.width, distance };
  }
  return best && { key: best.key, size: best.size };
}

export function touchDrawingWidth(geometry: BoardGeometry): number {
  // Leave a pixel on the sheet for the browser's fractional SVG scaling.
  return Math.ceil((geometry.vbw * TOUCH_TARGET) / (2 * padHitRadius(geometry))) + 1;
}
