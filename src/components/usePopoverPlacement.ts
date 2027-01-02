"use client";

import { useLayoutEffect, useState, type RefObject } from "react";

export type PopoverPlacement = {
  /** From the trigger's left edge, for a panel positioned inside the trigger's box. */
  left: number;
  width: number;
  maxHeight: number;
  /** Viewport coordinates, for a `position: fixed` panel that must escape a clipping ancestor. */
  viewportLeft: number;
  top: number;
  /** The panel sits above its trigger, for want of room below. */
  above: boolean;
};

type PopoverOptions = {
  /** The trigger's edge the panel lines up with. */
  align?: "start" | "end";
  /** Open upward when the panel would be cramped below and has more room above. */
  flip?: boolean;
};

/**
 * Where a popover sits, in px from its trigger's left edge. It prefers to line
 * up with one edge of the trigger but is clamped to stay 16 px inside
 * the viewport on any screen, and its height is capped to the space below the
 * trigger (a landscape phone is ~390 px tall), so the panel scrolls inside
 * itself rather than run off screen. Null until the first layout.
 */
export function usePopoverPlacement(
  anchorRef: RefObject<HTMLElement | null>,
  open: boolean,
  maxWidth: number,
  minHeight = 176,
  { align = "start", flip = false }: PopoverOptions = {},
): PopoverPlacement | null {
  const [placement, setPlacement] = useState<PopoverPlacement | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      const gutter = 16;
      // Not `innerWidth`: on a phone it grows with anything that overflows the
      // page, and it counts a desktop scrollbar as usable width.
      const viewportWidth = document.documentElement.clientWidth;
      const width = Math.min(maxWidth, viewportWidth - gutter * 2);
      const edge = align === "end" ? rect.right - width : rect.left;
      const left = Math.min(Math.max(edge, gutter), viewportWidth - gutter - width);
      const below = window.innerHeight - rect.bottom - 8 - gutter;
      // The sticky header and bar cover the strip the page keeps clear for them.
      const covered = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || gutter;
      const over = rect.top - 8 - covered;
      const above = flip && below < minHeight && over > below;
      // A panel that can open either way takes the room it has and scrolls in it.
      const maxHeight = flip ? Math.max(above ? over : below, 132) : Math.max(minHeight, below);
      setPlacement({ left: left - rect.left, width, maxHeight, viewportLeft: left, top: rect.bottom + 8, above });
    };
    place();
    window.addEventListener("resize", place);
    // A fixed panel has to follow its trigger when the page scrolls.
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    };
  }, [open, anchorRef, maxWidth, minHeight, align, flip]);
  return placement;
}
