// @vitest-environment jsdom

import { useRef } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useReplacedFieldTyping } from "@/components/catalog/useEarlyTyping";

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
});

function prerendered(value = "") {
  const field = document.createElement("input");
  field.id = "field";
  document.body.append(field);
  field.value = value;
  return field;
}

/** `duringRender` stands for what the reader does between the render and the swap. */
function Replacement({ duringRender }: { duringRender?: () => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const [text, setText] = useReplacedFieldTyping(ref, "field");
  duringRender?.();
  return <input aria-label="New" ref={ref} value={text} onChange={(event) => setText(event.target.value)} />;
}

const replacement = () => screen.getByLabelText<HTMLInputElement>("New");

describe("text typed into a field that is about to be replaced", () => {
  it("keeps what was typed before the replacement rendered", () => {
    const old = prerendered("GP2");
    old.focus();
    old.setSelectionRange(1, 1);
    render(<Replacement />);
    expect(replacement().value).toBe("GP2");
    expect(document.activeElement).toBe(replacement());
    expect(replacement().selectionStart).toBe(1);
  });

  it.each(["", "GP"])("keeps what was typed after it rendered from %j, before the swap", (before) => {
    // Regression: the text was read only during the render, so a pin search typed
    // while a slow phone was still swapping the field in was wiped.
    const old = prerendered(before);
    if (before) old.focus();
    let typed = false;
    render(<Replacement duringRender={() => {
      if (typed) return;
      typed = true;
      old.focus();
      old.value = "GP28";
      old.remove();
    }} />);
    expect(replacement().value).toBe("GP28");
    expect(document.activeElement).toBe(replacement());
    expect(replacement().selectionStart).toBe(4);
    fireEvent.change(replacement(), { target: { value: "GP2" } });
    expect(replacement().value).toBe("GP2");
  });

  it("keeps the field in focus when nothing is typed in it yet", () => {
    // Regression: a tap on the empty search was lost when the page's code
    // arrived, and with it everything typed next.
    prerendered().focus();
    render(<Replacement />);
    expect(document.activeElement).toBe(replacement());
  });

  it("leaves a field alone that the browser refilled and nobody is in", () => {
    prerendered("old search");
    render(<Replacement />);
    expect(replacement().value).toBe("");
    expect(document.activeElement).not.toBe(replacement());
  });
});
