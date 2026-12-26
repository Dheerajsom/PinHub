// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MarkUpdatesSeen, traceOutline, UpdateLed } from "@/components/updates/UpdateSignals";
import { clearAllPinhubData } from "@/lib/local-data";
import { isNewUpdate, parseUpdatesSeen, updatesSeenStorageKey } from "@/lib/updates-seen";

const now = Date.parse("2026-12-26T12:00:00Z");

beforeEach(() => {
  vi.useFakeTimers({ now });
  act(() => void clearAllPinhubData());
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("the last update opened", () => {
  it("drops a stored value that is malformed or in the future", () => {
    expect(parseUpdatesSeen("2026-12-25", now)).toBe("2026-12-25");
    for (const bad of [null, "", "yesterday", "2026-13-40", "9999-12-31", "2026-12-25<script>"]) {
      expect(parseUpdatesSeen(bad, now), String(bad)).toBeNull();
    }
  });

  it("calls a release new only while it is recent and unopened", () => {
    expect(isNewUpdate("2026-12-25", null, now)).toBe(true);
    expect(isNewUpdate("2026-12-25", "2026-12-04", now)).toBe(true);
    expect(isNewUpdate("2026-12-25", "2026-12-25", now)).toBe(false);
    expect(isNewUpdate("2026-11-20", null, now)).toBe(false);
  });

  it("lights the LED until the page is opened, and again after Settings clears the data", () => {
    render(<UpdateLed latest="2026-12-25" />);
    expect(screen.getByText(", new")).toBeTruthy();
    render(<MarkUpdatesSeen latest="2026-12-25" />);
    expect(screen.queryByText(", new")).toBeNull();
    expect(localStorage.getItem(updatesSeenStorageKey)).toBe("2026-12-25");
    act(() => void clearAllPinhubData());
    expect(screen.getByText(", new")).toBeTruthy();
  });

  it("still counts as opened for the visit when the browser refuses the write", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("full"); });
    render(<><UpdateLed latest="2026-12-25" /><MarkUpdatesSeen latest="2026-12-25" /></>);
    expect(screen.queryByText(", new")).toBeNull();
  });
});

describe("the update trace", () => {
  it("is a closed outline inside the box, with a 45° cut at each corner", () => {
    const points = [[30, 1.5]];
    for (const [, command, x, y] of traceOutline(300, 44).matchAll(/([HVL])([\d.]+)(?: ([\d.]+))?/g)) {
      const [lastX, lastY] = points[points.length - 1];
      points.push(command === "H" ? [Number(x), lastY] : command === "V" ? [lastX, Number(x)] : [Number(x), Number(y)]);
      if (command === "L") expect(Math.abs(Number(x) - lastX)).toBe(Math.abs(Number(y) - lastY));
    }
    expect(points).toHaveLength(9);
    for (const [x, y] of points) {
      expect(x >= 0 && x <= 300 && y >= 0 && y <= 44).toBe(true);
    }
  });
});
