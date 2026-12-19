// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BoardPinoutVisualization } from "@/components/board-visual/BoardPinoutVisualization";
import { BoardDrawingViewport } from "@/components/board-visual/BoardDrawingViewport";
import { buildBoardGeometry } from "@/lib/board-visual-geometry";
import { boards } from "@/lib/boards";

// The zoomed pin map pans sideways only and keeps its full height, so the
// page owns vertical scrolling (mobile audit 2026-11-26: a nested vertical
// scroller trapped page-scroll swipes). Zooming in must therefore bring the
// pad into the page's view; picking another pin afterwards must not move the
// page under the reader.
const board = boards.find((item) => item.id === "raspberry-pi-pico")!;

const originalScrollIntoView = Element.prototype.scrollIntoView;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Element.prototype.scrollIntoView = originalScrollIntoView;
});

describe("zoomed pin map and the page scroll", () => {
  it("brings the pad into view on zoom, and only on zoom", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    render(<BoardPinoutVisualization board={board} />);
    expect(scrollIntoView).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Zoom to touch size" }));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBeInstanceOf(Element);
    expect((scrollIntoView.mock.contexts[0] as Element).classList.contains("bv-pad")).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: "nearest" }));

    const pads = document.querySelectorAll(".board-view-scroll[data-zoomed] .bv-pad");
    fireEvent.click(pads[pads.length - 1]);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Fit whole board" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom to touch size" }));
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it("brings the tapped pad into view, even before the host reports it selected", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    // The board page keeps the selection in the URL, which updates later.
    const { container } = render(
      <BoardDrawingViewport board={board} geometry={buildBoardGeometry(board)!} selectedKey={null} activeKey={null}
        activeRole={null} netKeys={new Set()} onSelect={() => {}} onActiveKey={() => {}} />,
    );
    const pad = [...container.querySelectorAll(".bv-pad")].at(-1)!;
    const hit = { left: 100, top: 100, width: 18, height: 18 } as DOMRect;
    vi.spyOn(pad.querySelector('circle[fill="transparent"]')!, "getBoundingClientRect").mockReturnValue(hit);
    const down = new MouseEvent("pointerdown", { bubbles: true });
    Object.defineProperty(down, "pointerType", { value: "touch" });
    fireEvent(pad, down);
    fireEvent.click(pad, { clientX: 109, clientY: 109 });
    expect(container.querySelector(".board-view-frame")!.getAttribute("data-board-view")).toBe("touch");
    expect(scrollIntoView.mock.contexts).toEqual([pad]);
  });
});
