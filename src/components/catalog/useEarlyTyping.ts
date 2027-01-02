"use client";

import { useEffectEvent, useLayoutEffect, useState, type Dispatch, type RefObject, type SetStateAction } from "react";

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

/** A prerendered field as it was when its replacement rendered. */
type OldField = { field: HTMLInputElement; value: string; focused: boolean };

/**
 * The state of a field inside a Suspense fallback, which starts with what was
 * typed there. The prerendered field is not adopted but thrown away, so its text
 * is read while the replacement renders, and once more when it has been swapped.
 */
export function useReplacedFieldTyping(
  ref: RefObject<HTMLInputElement | null>,
  fieldId: string,
): [string, Dispatch<SetStateAction<string>>] {
  const [old] = useState<OldField | null>(() => {
    if (typeof document === "undefined") return null;
    const field = document.getElementById(fieldId);
    if (!(field instanceof HTMLInputElement)) return null;
    return { field, value: field.value, focused: document.activeElement === field };
  });
  const [text, setText] = useState(old?.focused ? old.value : "");
  useOldFieldHandover(old, ref, setText);
  return [text, setText];
}

/**
 * Puts focus and the caret back after the swap, even in an empty field: someone
 * who has just tapped it is about to type, and the letters would go nowhere. A
 * slow device can take a moment to get here from the render, so text typed in
 * between goes to `onText`.
 */
function useOldFieldHandover(old: OldField | null, ref: RefObject<HTMLInputElement | null>, onText: (text: string) => void) {
  const adopt = useEffectEvent(onText);
  useLayoutEffect(() => {
    if (!old) return;
    // Out of the page, the old field keeps its text but can no longer have focus.
    const { value, selectionStart } = old.field;
    const typedSince = value !== old.value;
    const field = ref.current;
    if (!field || (!old.focused && !typedSince)) return;
    if (typedSince) {
      adopt(value);
      // The caret cannot sit past text the field does not show yet.
      field.value = value;
    }
    field.focus({ preventScroll: true });
    field.setSelectionRange(selectionStart, selectionStart);
  }, [old, ref]);
}
