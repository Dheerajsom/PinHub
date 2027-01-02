"use client";
import { useSearchParams } from "next/navigation";
import { parsePinoutState, serializePinoutState, type PinoutState } from "@/lib/pinout-state";
import type { PinAnchor } from "@/lib/board-visual-geometry";

/** What to change in the current state; the rest of it is kept. */
export type PinoutStateChange = (current: PinoutState) => PinoutState;

export function usePinoutUrlState(anchors: readonly PinAnchor[]) {
  const params = useSearchParams();
  const keys = new Set(anchors.map((anchor) => anchor.key));
  const roles = new Set(anchors.map((anchor) => anchor.pin.role));
  const state = parsePinoutState(params.toString(), keys, roles);
  // Starts from the address bar, not from `state`: Next re-renders a pushed URL
  // in a transition, so a second click within a frame of the first would build
  // on the old state and undo it (pick I2C, then a pin, and I2C switched off).
  const update = (change: PinoutStateChange) => {
    const current = parsePinoutState(location.search, keys, roles);
    const search = serializePinoutState(change(current), keys, roles);
    const url = `${location.pathname}${search ? `?${search}` : ""}${location.hash}`;
    if (`${location.pathname}${location.search}${location.hash}` !== url) history.pushState(null, "", url);
  };
  return { state, update };
}
