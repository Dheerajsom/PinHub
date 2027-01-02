"use client";

import { useLayoutEffect, useRef } from "react";

/** The most blank space, in pixels, a block may leave above it by moving down. */
const maxGap = 240;
/** Space above the map's notes when they stand beside it. */
const asideGap = 24;
/** A shorter overhang than this looks level enough. */
const minStrip = 260;

/**
 * True when a block that starts beside a column would mostly run on past the
 * column's end, leaving a blank strip there: it reads better below, at full width.
 */
export function belongsBelow(block: { top: number; bottom: number }, columnBottom: number): boolean {
  const beside = columnBottom - block.top;
  const past = block.bottom - columnBottom;
  return beside > 0 && beside <= maxGap && past > Math.max(minStrip, beside * 1.5);
}

/** True when a block is under both columns with nothing else in its row. */
export function standsAlone(block: { top: number; bottom: number }, columnsBottom: number, others: readonly { top: number; bottom: number }[]): boolean {
  return block.top >= columnsBottom && others.every((other) => other.bottom <= block.top || other.top >= block.bottom);
}

/**
 * The board panel's columns are floats, which CSS fits together by itself
 * (docs/DESIGN.md, sections 28 and 29). What CSS cannot do is look ahead, so this
 * measures and marks two things:
 * - `data-below` on a block that would straddle a column's end: a connector
 *   beside the facts, or the sources beside the map. Also on sources that land in
 *   a row of their own under both, where one narrow column would waste the rest.
 * - `data-beside` on the panel when a map of several connectors fits better in
 *   the left column, with everything else beside it, than across the full width.
 *   Whichever leaves the shorter blank strip wins; full width when it is level.
 * - `data-aside` on the map's own notes when the strip left beside it holds them.
 */
export function useLevelColumns<T extends HTMLElement>(boardId: string) {
  const panel = useRef<T>(null);
  useLayoutEffect(() => {
    const node = panel.current;
    if (!node) return;

    /** Lay the panel out one way, move what straddles, and return where the two columns end. */
    const arrange = (facts: HTMLElement, map: HTMLElement, beside: boolean) => {
      node.toggleAttribute("data-beside", beside);
      node.querySelectorAll("[data-below]").forEach((block) => block.removeAttribute("data-below"));
      if (!beside) {
        // A float holds its neighbours back as far as its margin.
        const margin = parseFloat(getComputedStyle(facts).marginBottom) || 0;
        const factsBottom = facts.getBoundingClientRect().bottom + margin;
        for (const group of node.querySelectorAll(".ph-map-flow .ph-pin-group")) {
          if (!belongsBelow(group.getBoundingClientRect(), factsBottom)) continue;
          group.setAttribute("data-below", "");
          break;
        }
      }
      const sources = node.querySelector<HTMLElement>(".ph-sources");
      const mapBox = map.getBoundingClientRect();
      const sourcesBox = sources?.getBoundingClientRect();
      if (sourcesBox) {
        const others = [...node.querySelectorAll(".ph-board-notes > :not(.ph-sources)")].map((part) => part.getBoundingClientRect());
        const ends = Math.max(mapBox.bottom, facts.getBoundingClientRect().bottom);
        const straddles = sourcesBox.left >= mapBox.right && belongsBelow(sourcesBox, mapBox.bottom);
        if (straddles || standsAlone(sourcesBox, ends, others)) sources!.setAttribute("data-below", "");
      }
      // What stands beside the facts or the notes, and how far it outlasts them.
      const left = beside || !map.querySelector(".ph-map-flow") ? [map] : [...node.querySelectorAll(".ph-map-flow .ph-pin-group")];
      const right = [facts, ...node.querySelectorAll(".ph-board-notes > *")].map((part) => part.getBoundingClientRect());
      const edge = facts.getBoundingClientRect().left;
      const end = (boxes: DOMRect[]) => Math.max(0, ...boxes.map((box) => box.bottom));
      return {
        left: end(left.map((part) => part.getBoundingClientRect()).filter((box) => box.right <= edge)),
        right: end(right.filter((box) => box.left >= edge - 1 && (left[0] === map || box.top <= facts.getBoundingClientRect().top))),
      };
    };

    // Measured from the plain layout every time, so the answer cannot flip back
    // and forth between two layouts.
    const level = () => {
      const facts = node.querySelector<HTMLElement>(".ph-board-facts");
      const map = node.querySelector<HTMLElement>(".ph-board-map");
      if (!facts || !map) return;
      const notes = map.querySelector<HTMLElement>(".ph-map-notes");
      notes?.removeAttribute("data-aside");
      node.style.paddingBottom = "";
      let ends = arrange(facts, map, false);
      if (getComputedStyle(facts).float !== "right") return;
      const strip = ends.left - ends.right;
      if (strip <= minStrip) return;
      if (map.querySelector(".ph-map-flow")) {
        const beside = arrange(facts, map, true);
        ends = beside.left - beside.right < strip ? beside : arrange(facts, map, false);
      }
      if (!notes) return;
      // The notes leave the map's column as they join the other, so the room for
      // them is measured once they are out of it.
      const top = notes.parentElement!.getBoundingClientRect().top;
      notes.style.setProperty("--aside-top", `${ends.right - top + asideGap}px`);
      notes.setAttribute("data-aside", "");
      const flows = map.querySelector(".ph-map-flow") && !node.hasAttribute("data-beside");
      const room = flows ? ends.left : map.getBoundingClientRect().bottom;
      const past = notes.getBoundingClientRect().bottom - room;
      if (past <= 0) return;
      // Running a little past the map is still the better fit when nothing follows
      // it. The notes no longer hold the panel open, so it is told how far they go.
      const follows = [...node.querySelectorAll(".ph-board-notes > *")].some((part) => part.getBoundingClientRect().bottom > room);
      if (flows || follows || past > strip / 2) notes.removeAttribute("data-aside");
      else node.style.paddingBottom = `${past}px`;
    };
    level();
    if (typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(level);
    });
    observer.observe(node);
    // Either column can change while the other, longer one keeps the panel's height.
    for (const part of node.querySelectorAll(".ph-board-facts, .ph-board-map, .ph-board-notes > *")) observer.observe(part);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [boardId]);
  return panel;
}
