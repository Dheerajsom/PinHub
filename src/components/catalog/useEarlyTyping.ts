"use client";

import { useEffectEvent, useLayoutEffect, useState, type RefObject } from "react";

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
    if (typedEarly(field)) adopt(field.value);
  }, [ref]);
}

/** Text typed into a field React has not taken over. A field it controls keeps its default in step. */
function typedEarly(field: Element | null): field is HTMLInputElement {
  return field !== null && field instanceof HTMLInputElement && field.value !== "" && field.value !== field.defaultValue && document.activeElement === field;
}

/**
 * The same, for a field inside a Suspense fallback. There the prerendered field
 * is not adopted but thrown away, so its text is read while the replacement
 * renders, and focus and the caret are put back once it is in place.
 */
export function useReplacedFieldTyping(ref: RefObject<HTMLInputElement | null>, fieldId: string): string {
  const [early] = useState(() => {
    const field = typeof document === "undefined" ? null : document.getElementById(fieldId);
    return typedEarly(field) ? { text: field.value, caret: field.selectionStart } : null;
  });
  useLayoutEffect(() => {
    if (!early) return;
    ref.current?.focus({ preventScroll: true });
    ref.current?.setSelectionRange(early.caret, early.caret);
  }, [early, ref]);
  return early?.text ?? "";
}
