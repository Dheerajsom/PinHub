"use client";

import { useCallback, useEffect, useState } from "react";
import { loadPinIndex } from "@/lib/pin-index-client";
import type { PinIndexBoard } from "@/lib/pin-match";

/** The pin index, fetched the first time a search needs it and not before. */
export function usePinIndex(enabled: boolean) {
  const [index, setIndex] = useState<PinIndexBoard[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || index) return;
    let live = true;
    loadPinIndex()
      .then((data) => { if (live) { setIndex(data); setFailed(false); } })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [enabled, index, attempt]);
  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((value) => value + 1);
  }, []);
  return { index, failed, retry };
}
