// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { padAtTouch } from "@/components/board-visual/touch-sizing";

/** A drawing whose pads sit at the given screen centres, each `size` px wide. */
function drawing(pads: Record<string, [x: number, y: number]>, size: number) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [key, [x, y]] of Object.entries(pads)) {
    svg.insertAdjacentHTML("beforeend", `<g class="bv-pad" data-pin-key="${key}"><circle fill="transparent" /></g>`);
    svg.lastElementChild!.firstElementChild!.getBoundingClientRect = () =>
      ({ left: x - size / 2, top: y - size / 2, width: size, height: size }) as DOMRect;
  }
  return svg;
}

describe("padAtTouch", () => {
  const small = drawing({ a: [100, 100], b: [118, 100] }, 17);

  it("gives a tap between small pads to the nearer one", () => {
    expect(padAtTouch(small, 108, 100)).toEqual({ key: "a", size: 17 });
    expect(padAtTouch(small, 110, 100)).toEqual({ key: "b", size: 17 });
  });

  it("reaches half a touch target from a small pad, and no further", () => {
    expect(padAtTouch(small, 100, 121)?.key).toBe("a");
    expect(padAtTouch(small, 100, 123)).toBeNull();
  });

  it("keeps a tap anywhere inside a large pad", () => {
    const large = drawing({ a: [100, 100] }, 80);
    expect(padAtTouch(large, 138, 100)).toEqual({ key: "a", size: 80 });
    expect(padAtTouch(large, 142, 100)).toBeNull();
  });
});
