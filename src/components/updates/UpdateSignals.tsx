"use client";

import { useEffect, useRef, useState } from "react";
import { markUpdatesSeen, useNewUpdate } from "@/lib/updates-seen";

/** On /updates: opening the page is what makes a release old news. */
export function MarkUpdatesSeen({ latest }: { latest: string }) {
  useEffect(() => markUpdatesSeen(latest), [latest]);
  return null;
}

/**
 * In the navbar: the Updates link is traced until the newest release is opened,
 * on every page and at every width. The word is for screen readers.
 */
export function UpdateNavSignal({ latest }: { latest: string }) {
  if (!useNewUpdate(latest)) return null;
  return (
    <>
      <span className="ph-nav-trace" aria-hidden="true"><UpdateTrace latest={latest} /></span>
      <span className="sr-only"> (new)</span>
    </>
  );
}

const inset = 1.5;
const chamfer = 9;
const startX = 30;

/** Clockwise from near the top left, with the 45° corners a routed trace has. */
export function traceOutline(width: number, height: number): string {
  const right = width - inset;
  const bottom = height - inset;
  return [
    `M${startX} ${inset}`,
    `H${right - chamfer}`, `L${right} ${inset + chamfer}`,
    `V${bottom - chamfer}`, `L${right - chamfer} ${bottom}`,
    `H${inset + chamfer}`, `L${inset} ${bottom - chamfer}`,
    `V${inset + chamfer}`, `L${inset + chamfer} ${inset}`,
    "Z",
  ].join("");
}

/**
 * A green PCB trace that routes itself around the box it is placed in while the
 * newest release is unopened, then carries a signal round and round.
 * Decoration only: the box's words say everything the trace does.
 */
export function UpdateTrace({ latest }: { latest: string }) {
  const isNew = useNewUpdate(latest);
  const ref = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const box = ref.current?.parentElement;
    if (!isNew || !box) return;
    const measure = () => setSize({ width: box.offsetWidth, height: box.offsetHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [isNew]);

  if (!isNew) return null;
  const outline = size ? traceOutline(size.width, size.height) : "";
  return (
    <svg ref={ref} className="ph-update-trace" aria-hidden="true" focusable="false">
      {size ? (
        <>
          <path className="ph-trace-board" d={outline} />
          <path className="ph-trace-copper" d={outline} pathLength={1} />
          <path className="ph-trace-signal" d={outline} pathLength={1} />
        </>
      ) : null}
    </svg>
  );
}
