"use client";

import { useEffectEvent, useLayoutEffect, type RefObject } from "react";

/**
 * Keeps what a reader typed before the page's code arrived. React starts a
 * controlled field from its own empty value, so the first render after that
 * would wipe the text. Only a focused field counts: a browser refilling a form
 * on reload is not someone typing.
 */
export function useEarlyTyping(ref: RefObject<HTMLInputElement | null>, onText: (text: string) => void) {
  const adopt = useEffectEvent(onText);
  useLayoutEffect(() => {
    const field = ref.current;
    if (field?.value && field.value !== field.defaultValue && document.activeElement === field) adopt(field.value);
  }, [ref]);
}
