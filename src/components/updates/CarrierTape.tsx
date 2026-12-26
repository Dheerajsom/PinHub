"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { usePrefersReducedMotion } from "@/lib/motion";

const stepMs = 2600;
/** How long the tape waits after someone moves it themselves. */
const holdMs = 8000;

/**
 * New boards on the tape a pick-and-place machine feeds parts from. It indexes
 * one pocket at a time, as a feeder does, and rewinds at the end. It waits while
 * the pointer or focus is on it, after a swipe, and while it is off screen; the
 * button stops it for good, and it never starts under reduced motion. Without
 * the motion it is an ordinary row that scrolls sideways.
 */
export function CarrierTape({ label, children }: { label: string; children: ReactNode }) {
  const [playing, setPlaying] = useState(true);
  const reduced = usePrefersReducedMotion();
  const tapeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const tape = tapeRef.current;
    if (!tape || !playing || reduced || typeof IntersectionObserver === "undefined") return;
    let onScreen = false;
    let hovered = false;
    let heldUntil = 0;
    const observer = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }, { threshold: 0.6 });
    observer.observe(tape);
    const hold = () => { heldUntil = Date.now() + holdMs; };
    const onWheel = (event: WheelEvent) => { if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) hold(); };
    const onEnter = (event: PointerEvent) => { hovered = event.pointerType === "mouse"; };
    const onLeave = () => { hovered = false; };
    tape.addEventListener("pointerdown", hold);
    tape.addEventListener("wheel", onWheel, { passive: true });
    tape.addEventListener("pointerenter", onEnter);
    tape.addEventListener("pointerleave", onLeave);

    const timer = window.setInterval(() => {
      if (!onScreen || hovered || document.hidden || Date.now() < heldUntil || tape.contains(document.activeElement)) return;
      const pocket = tape.querySelector("li");
      if (!pocket) return;
      const pitch = pocket.offsetWidth;
      const end = tape.scrollWidth - tape.clientWidth;
      const next = tape.scrollLeft >= end - 2 ? 0 : (Math.round(tape.scrollLeft / pitch) + 1) * pitch;
      tape.scrollTo({ left: Math.min(next, end), behavior: "smooth" });
    }, stepMs);

    return () => {
      window.clearInterval(timer);
      observer.disconnect();
      tape.removeEventListener("pointerdown", hold);
      tape.removeEventListener("wheel", onWheel);
      tape.removeEventListener("pointerenter", onEnter);
      tape.removeEventListener("pointerleave", onLeave);
    };
  }, [playing, reduced]);

  return (
    <div className="ph-tape-feed">
      <div ref={tapeRef} className="ph-tape">
        <ol aria-label={label}>{children}</ol>
      </div>
      <p className="ph-tape-note">
        <span>{label}</span>
        {reduced ? null : (
          <button type="button" onClick={() => setPlaying((value) => !value)}>
            {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
            {playing ? "Stop the tape" : "Run the tape"}
          </button>
        )}
      </p>
    </div>
  );
}
