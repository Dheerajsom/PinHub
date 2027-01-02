// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { boards } from "@/lib/boards";
import { buildBoardGeometry, type PinAnchor } from "@/lib/board-visual-geometry";
import { PinoutTable } from "@/components/board-visual/PinoutTable";

beforeAll(() => vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} }));
afterEach(cleanup);

/** Pins that share both a number and a header name, so a reader cannot tell them apart. */
function ambiguous(anchors: readonly PinAnchor[]): string[] {
  const seen = new Set<string>();
  return anchors.flatMap(({ group, pin }) => {
    const place = `${group ?? "(no header)"} ${pin.position}`;
    if (seen.has(place)) return [place];
    seen.add(place);
    return [];
  });
}

describe("a pin number names one pad", () => {
  it("names the header wherever a board numbers two headers from 1", () => {
    // Regression: both edges of the ESP32-DevKitC ran 1-19 in one table with
    // nothing to say which was J2 and which was J3.
    const unclear = boards.flatMap((board) =>
      [buildBoardGeometry(board), buildBoardGeometry(board, { sheet: true })].flatMap((geometry) => {
        const repeats = ambiguous(geometry?.anchors ?? []);
        return repeats.length ? [`${board.id}: ${repeats.join(", ")}`] : [];
      }),
    );
    expect(unclear).toEqual([]);
  });

  it("heads each header's rows in the pin table", () => {
    const board = boards.find((item) => item.id === "esp32-devkitc")!;
    render(
      <PinoutTable
        anchors={buildBoardGeometry(board)!.anchors}
        activeKey={null}
        selectedKey={null}
        activeRole={null}
        netKeys={new Set()}
        netByKey={new Map()}
        onSelect={() => {}}
        onActiveKey={() => {}}
      />,
    );
    const rows = screen.getAllByRole("row").slice(1);
    expect(rows[0].textContent).toBe("J2");
    expect(rows[20].textContent).toBe("J3");
    expect(rows).toHaveLength(40);
  });
});
