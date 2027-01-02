"use client";

import { useEffect, useRef } from "react";

/**
 * Keeps a board's drawing in view beside a pin table that is longer than it, so
 * a pin picked in row 90 still shows where it is. The column is `sticky`
 * (`.ph-pin-stage`); this only measures how much of it, the filters and the
 * picture of a board with a separate diagram, may scroll away first. The readout
 * under the drawing does not count: it changes height as pins are probed, and
 * the drawing must not move under the pointer.
 */
export function useStuckDrawing<T extends HTMLElement>(enabled: boolean) {
  const column = useRef<T>(null);
  useEffect(() => {
    const node = column.current;
    if (!node || !enabled) return;
    const measure = () => {
      const drawing = [...node.querySelectorAll<HTMLElement>(".board-drawing")].at(-1);
      if (!drawing) return;
      const above = drawing.getBoundingClientRect().top - node.getBoundingClientRect().top;
      node.style.setProperty("--above", `${Math.round(above)}px`);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);
  return column;
}
