// @vitest-environment jsdom

import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ReleaseList } from "@/components/updates/ReleaseList";
import { boards } from "@/lib/boards";
import {
  boardsBeforeFirstRelease,
  countUpdates,
  formatReleaseDate,
  formatShortReleaseDate,
  parseUpdateView,
  releases,
  releasesFor,
  summarizeRelease,
  type Release,
} from "@/lib/updates";

afterEach(cleanup);

const byId = new Map(boards.map((board) => [board.id, board]));
const added = releases.flatMap((release) => release.addedBoardIds ?? []);
const corrections = releases.flatMap((release) => release.corrections ?? []);

function pinsAt(id: string, position: number) {
  const pinout = byId.get(id)?.pinout;
  return [
    ...(pinout?.pins?.left ?? []),
    ...(pinout?.pins?.right ?? []),
    ...(pinout?.groups ?? []).flatMap((group) => group.pins),
  ].filter((pin) => pin.position === position);
}

describe("the update log", () => {
  it("lists each release once, newest first, on a real day that has passed", () => {
    const dates = releases.map((release) => release.date);
    for (const date of dates) {
      expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(date);
    }
    expect(dates).toEqual([...new Set(dates)].sort().reverse());
  });

  it("names only boards that are in the catalog", () => {
    const ids = [...added, ...corrections.flatMap((item) => item.boardIds)];
    expect(ids.filter((id) => !byId.has(id))).toEqual([]);
    for (const item of corrections) expect(item.boardIds.length, item.title).toBeGreaterThan(0);
  });

  it("accounts for every board, so a new one cannot ship unannounced", () => {
    expect(new Set(added).size, "a board is listed as added twice").toBe(added.length);
    expect(
      boardsBeforeFirstRelease + added.length,
      "add new boards to a release in src/lib/updates.ts",
    ).toBe(boards.length);
  });

  it("shows corrected pins as the catalog has them now", () => {
    for (const { title, boardIds, pins } of corrections) {
      for (const id of boardIds) {
        for (const pin of pins ?? []) {
          expect(pin.was, title).not.toBe(pin.now);
          expect(pinsAt(id, pin.position).map((entry) => entry.label), `${id} pin ${pin.position}`).toEqual([pin.now]);
        }
      }
    }
  });

  it("asks for a wiring check only when it can say which pins", () => {
    for (const item of corrections) expect(Boolean(item.recheck), item.title).toBe(Boolean(item.pins?.length));
  });

  it("links site changes to PinHub pages or the repository, with a label", () => {
    for (const change of releases.flatMap((release) => release.site ?? [])) {
      expect(Boolean(change.href), change.title).toBe(Boolean(change.linkLabel));
      if (change.href) expect(change.href).toMatch(/^(\/[a-z]+|https:\/\/github\.com\/Dheerajsom\/PinHub\/.+)$/);
    }
  });
});

describe("the update filter", () => {
  it("falls back to everything for an unknown, repeated, or missing value", () => {
    for (const value of [undefined, "", "BOARDS", "__proto__", ["boards", "site"]]) {
      expect(parseUpdateView(value)).toBe("all");
    }
    expect(parseUpdateView("corrections")).toBe("corrections");
  });

  it("keeps only the asked-for part and drops releases without one", () => {
    const shown = releasesFor("boards");
    expect(shown.length).toBeGreaterThan(0);
    for (const release of shown) {
      expect(release.addedBoardIds?.length).toBeGreaterThan(0);
      expect(release.corrections ?? release.site).toBeUndefined();
    }
    expect(shown.flatMap((release) => release.addedBoardIds)).toHaveLength(countUpdates().boards);
    expect(releasesFor("all")).toHaveLength(releases.length);
  });
});

describe("the update list", () => {
  it("dates a release the same in every time zone", () => {
    expect(formatReleaseDate("2026-12-25")).toBe("December 25, 2026");
    expect(formatShortReleaseDate("2026-12-01")).toBe("Dec 1");
  });

  it("sums up a release in one line that is never empty", () => {
    const date = "2026-12-25";
    const fix = { title: "Fix", detail: "", boardIds: ["a"] };
    const page = { title: "Board finder", detail: "" };
    expect(summarizeRelease({ date, addedBoardIds: ["a", "b"], corrections: [fix], site: [page] })).toBe(
      "2 boards added, 1 correction",
    );
    expect(summarizeRelease({ date, addedBoardIds: ["a"] })).toBe("1 board added");
    expect(summarizeRelease({ date, site: [page] })).toBe("Board finder");
    expect(summarizeRelease({ date, site: [page, page] })).toBe("2 site changes");
    for (const release of releases) expect(summarizeRelease(release), release.date).not.toMatch(/^$|^0 /);
  });

  it("redlines a corrected pin and links each board to its pin map", () => {
    const release: Release = { date: "2026-12-25", corrections: corrections.filter((item) => item.recheck) };
    render(<ReleaseList releases={[release]} boards={byId} />);
    const table = screen.getByRole("table", { name: /Waveshare RP2040-Zero/ });
    const row = within(table).getByRole("row", { name: /^21/ });
    expect(row.querySelector("del")?.textContent).toBe("5V");
    expect(row.querySelector("ins")?.textContent).toBe("3V3");
    expect(screen.getByRole("link", { name: "Waveshare RP2040-Zero" }).getAttribute("href")).toBe(
      "/boards/waveshare-rp2040-zero#pins",
    );
    expect(screen.getAllByText("Check your wiring")).toHaveLength(release.corrections!.length);
  });

  it("tables new boards by brand and keeps the full name for screen readers", () => {
    render(<ReleaseList releases={releasesFor("boards").slice(0, 1)} boards={byId} />);
    const table = screen.getByRole("table", { name: /^New boards by brand/ });
    const list = within(table);
    const link = list.getByRole("link", { name: "Waveshare RP2350-One" });
    expect(link.textContent).toBe("RP2350-One");
    expect(link.getAttribute("href")).toBe("/boards/waveshare-rp2350-one");
    expect(list.getAllByRole("link")).toHaveLength(releases[0].addedBoardIds!.length);
    // A row holds the brand and its board names, and nothing else: the owner asked for no specs here.
    const row = link.closest("tr")!;
    expect(row.querySelector("th")!.textContent).toBe("Waveshare");
    expect(row.querySelectorAll("td")).toHaveLength(1);
    expect(row.querySelector("td")!.textContent).toBe(
      [...row.querySelectorAll("a")].map((item) => item.textContent).join(""),
    );
    const brands = [...table.querySelectorAll("tbody th")].map((cell) => cell.textContent!);
    expect(brands).toEqual([...brands].sort((a, b) => a.localeCompare(b, "en")));
    // Plated holes are bullets for ordinary changes, not for boards.
    expect(table.querySelector(".ph-hole, .ph-holes")).toBeNull();
  });

  it("leads each release with its boards and runs one tape, a board from each maker", () => {
    const { container } = render(<ReleaseList releases={releases} boards={byId} />);
    for (const release of container.querySelectorAll(".ph-release")) {
      const names = [...release.querySelectorAll("section")].map((section) => section.getAttribute("aria-label")!);
      const order = ["New boards", "Corrections", "Site changes"].filter((kind) => names.some((name) => name.startsWith(kind)));
      expect(names.map((name) => name.split(",")[0])).toEqual(order);
    }
    const makers = [...container.querySelectorAll(".ph-tape-maker")].map((node) => node.textContent);
    const newest = releases.find((release) => release.addedBoardIds)!;
    expect(makers.length).toBe(new Set(newest.addedBoardIds!.map((id) => byId.get(id)!.vendor)).size);
    expect(new Set(makers).size).toBe(makers.length);
    expect(container.querySelectorAll(".ph-tape")).toHaveLength(1);
  });

  it("puts wrong pin data ahead of notes", () => {
    const { container } = render(<ReleaseList releases={releasesFor("corrections")} boards={byId} />);
    const flags = [...container.querySelectorAll(".ph-holes > li")].map((item) => item.hasAttribute("data-caution"));
    expect(flags).toEqual([...flags].sort((a, b) => Number(b) - Number(a)));
    expect(flags).toContain(true);
  });
});
