"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * The trace between the board list and the board: it leaves the selected row
 * and runs, with 45° corners like real copper, to the name of the board on
 * show. It follows the row while the list scrolls. Decorative, because the row
 * already carries `aria-pressed`.
 */
export function SelectionTrace({
  boardId,
  benchRef,
}: {
  boardId: string;
  benchRef: RefObject<HTMLElement | null>;
}) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const bench = benchRef.current;
    const list = bench?.querySelector(".ph-bench-list");
    if (!svg || !bench || !list) return;
    let frame = 0;

    const draw = () => {
      frame = 0;
      const box = svg.getBoundingClientRect();
      const row = document.getElementById(`board-result-${boardId}`)?.getBoundingClientRect();
      const name = bench.querySelector(".ph-bench-board .ph-board-name")?.getBoundingClientRect();
      if (!box.height || !row || !name) {
        svg.toggleAttribute("data-idle", true);
        return;
      }
      svg.toggleAttribute("data-idle", false);
      // An end that has scrolled away runs off the edge it left by.
      const within = (y: number) => Math.min(Math.max(y - box.top, -12), box.height + 12);
      const from = within(row.top + row.height / 2);
      const to = within(name.top + name.height / 2);
      const down = to > from ? 1 : -1;
      const bend = Math.min(8, Math.abs(to - from) / 2);
      const middle = box.width / 2;
      svg.querySelector("path")?.setAttribute(
        "d",
        `M0 ${from}H${middle - bend}L${middle} ${from + bend * down}V${to - bend * down}L${middle + bend} ${to}H${box.width}`,
      );
      const [start, end] = svg.querySelectorAll("circle");
      start?.setAttribute("cy", String(from));
      end?.setAttribute("cy", String(to));
      end?.setAttribute("cx", String(box.width - 5));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };

    draw();
    list.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // The board and the pin answer above it load late and move the name.
    const resized = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    for (const part of bench.children) resized?.observe(part);
    return () => {
      cancelAnimationFrame(frame);
      list.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resized?.disconnect();
    };
  }, [benchRef, boardId]);

  return (
    <div className="ph-bench-trace" aria-hidden="true">
      {/* Keyed, so the copper is laid again for each new selection. */}
      <svg key={boardId} ref={svgRef} data-idle="">
        <path pathLength={1} />
        <circle r={5} cx={5} />
        <circle r={5} />
      </svg>
    </div>
  );
}
