// @vitest-environment jsdom

import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createLazyView, withViewCode } from "@/components/lazy-view";
import type { Board } from "@/lib/boards";

afterEach(cleanup);

const Hello = ({ name }: { name: string }) => createElement("p", null, `Hello ${name}`);

describe("createLazyView", () => {
  it("draws nothing until its code arrives, then re-renders what was waiting", async () => {
    const view = createLazyView(async () => Hello);
    const Page = () => createElement("div", null, view.useReady() ? createElement(view.View, { name: "Pico" }) : "Waiting");
    render(createElement(Page));
    expect(screen.getByText("Waiting")).toBeTruthy();
    void view.preload();
    await waitFor(() => expect(screen.getByText("Hello Pico")).toBeTruthy());
  });

  it("downloads once, however often it is asked", async () => {
    const load = vi.fn(async () => Hello);
    const view = createLazyView(load);
    await Promise.all([view.preload(), view.preload()]);
    await view.preload();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("reports a failed download and can try again", async () => {
    const load = vi.fn<() => Promise<typeof Hello>>().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(Hello);
    const view = createLazyView(load);
    await expect(view.preload()).rejects.toThrow("offline");
    expect(view.isReady()).toBe(false);
    await view.preload();
    expect(view.isReady()).toBe(true);
  });
});

describe("withViewCode", () => {
  const board = { id: "pico" } as Board;

  it("starts the record and the code together, and is ready only when both are", async () => {
    let arrive!: (component: typeof Hello) => void;
    const view = createLazyView(() => new Promise<typeof Hello>((resolve) => { arrive = resolve; }));
    const load = vi.fn(async () => board);
    const loader = withViewCode({ load, peek: () => board }, view);

    // A cached record is not enough to draw with.
    expect(loader.peek("pico")).toBeUndefined();
    let done = false;
    const request = loader.load("pico").then((value) => { done = true; return value; });
    expect(load).toHaveBeenCalledWith("pico");
    await Promise.resolve();
    expect(done).toBe(false);

    arrive(Hello);
    expect(await request).toBe(board);
    expect(loader.peek("pico")).toBe(board);
  });
});
