// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ComponentType } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { boards } from "@/lib/boards";
import { createBoardDetailLoader } from "@/lib/board-detail-loader";
import { summarizeBoard } from "@/lib/board-summary";
import { PinoutTabs } from "@/components/PinoutTabs";
import { LinkApp } from "@/components/link/LinkApp";
import { PlannerApp } from "@/components/planner/PlannerApp";

// Heavy drawings are fetched apart from the page that uses them. Each test
// holds one view's download, fails it, then lets the retry through. A view
// keeps its code once loaded, so there is one story per view.
const gate = vi.hoisted(() => ({ attempts: [] as { fail: () => void; pass: () => void }[] }));

vi.mock("@/components/lazy-view", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/components/lazy-view")>();
  return {
    ...original,
    createLazyView: <Props extends object>(load: () => Promise<ComponentType<Props>>) =>
      original.createLazyView<Props>(
        () =>
          new Promise((resolve, reject) => {
            gate.attempts.push({ fail: () => reject(new Error("offline")), pass: () => resolve(load()) });
          }),
      ),
    // Idle time never comes, so only what the reader does starts a download.
    preloadWhenIdle: () => () => {},
  };
});

const catalog = boards.map(summarizeBoard);
const loader = createBoardDetailLoader(boards);
const pico = boards.find((board) => board.id === "raspberry-pi-pico")!;

beforeAll(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} unobserve() {} disconnect() {} });
  Element.prototype.scrollIntoView = () => {};
});
beforeEach(() => {
  gate.attempts.length = 0;
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

/** Lets the URL be read, the record arrive, and any settled download show. */
async function settle() {
  await act(async () => {
    await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
  });
}

describe("the Dynamic tab", () => {
  it("keeps the Static map up while the drawing loads, and offers it again after a failure", async () => {
    render(<PinoutTabs board={pico} />);
    const tab = (name: string) => screen.getByRole("tab", { name });
    const shown = () => screen.getByRole("tabpanel");
    await settle();
    expect(gate.attempts).toHaveLength(0);

    // Reaching for the tab starts the download; choosing it joins the same one.
    fireEvent.pointerEnter(tab("Dynamic"));
    fireEvent.click(tab("Dynamic"));
    expect(gate.attempts).toHaveLength(1);
    expect(tab("Static").getAttribute("aria-selected")).toBe("true");
    expect(shown().textContent).toContain("GP0");

    gate.attempts[0].fail();
    await settle();
    expect(screen.getByText(/could not be loaded/).getAttribute("role")).toBe("status");
    expect(shown().textContent).toContain("GP0");

    fireEvent.click(tab("Dynamic"));
    expect(gate.attempts).toHaveLength(2);
    gate.attempts[1].pass();
    await waitFor(() => expect(tab("Dynamic").getAttribute("aria-selected")).toBe("true"));
    expect(screen.queryByText(/could not be loaded/)).toBeNull();
    expect(screen.getByRole("region", { name: "Raspberry Pi Pico dynamic pinout" })).toBeTruthy();
  });
});

describe("the planner", () => {
  it("covers a failed workspace download with its own Try again", async () => {
    window.history.replaceState(null, "", "/planner?board=raspberry-pi-pico");
    render(<PlannerApp catalog={catalog} autoAssignIds={[]} loader={loader} />);
    await settle();
    expect(screen.getByText("Loading source-backed pin data…")).toBeTruthy();

    gate.attempts[0].fail();
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    gate.attempts[1].pass();
    await waitFor(() => expect(screen.getByRole("button", { name: /change board/i })).toBeTruthy());
  });
});

describe("the link page", () => {
  it("shows the verdict and the drawings together, never one without the other", async () => {
    window.history.replaceState(null, "", "/link?a=raspberry-pi-pico&b=esp32-devkitc&bus=uart");
    render(<LinkApp catalog={catalog} loader={loader} />);
    await settle();
    expect(gate.attempts).toHaveLength(1);
    expect(screen.queryByRole("region", { name: "Link verdict" })).toBeNull();

    gate.attempts[0].pass();
    await waitFor(() => expect(screen.getByRole("region", { name: "Link verdict" })).toBeTruthy());
    expect(screen.getByRole("region", { name: "Raspberry Pi Pico connector sheet" })).toBeTruthy();
  });
});
