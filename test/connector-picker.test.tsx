// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PinoutDiagram } from "@/components/PinoutDiagram";
import { boards } from "@/lib/boards";

afterEach(cleanup);
const show = (id: string) => {
  const board = boards.find((item) => item.id === id)!;
  return { board, ...render(<PinoutDiagram pinout={board.pinout} board={board} />) };
};
const pins = () => screen.getAllByRole("img", { name: /^Pin / }).length;

it("shows every connector until one is chosen, and all of them again", () => {
  const { board } = show("stm32-nucleo-h753zi");
  const groups = board.pinout!.groups!;
  const total = groups.reduce((sum, group) => sum + group.pins.length, 0);
  expect(pins()).toBe(total);

  const picker = within(screen.getByRole("group", { name: "Connector" }));
  const all = picker.getByRole("button", { name: `All, ${total} pins` });
  expect(all.getAttribute("aria-pressed")).toBe("true");

  const second = picker.getByRole("button", { name: `${groups[1].label}, ${groups[1].pins.length} pins` });
  expect(second.textContent).toBe("CN8 Zio 16");
  fireEvent.click(second);
  expect(second.getAttribute("aria-pressed")).toBe("true");
  expect(pins()).toBe(groups[1].pins.length);
  const titles = [...document.querySelectorAll(".ph-pin-group h4")].map((title) => title.textContent);
  expect(titles).toEqual([`${groups[1].label}${groups[1].pins.length} pins`]);

  fireEvent.click(all);
  expect(pins()).toBe(total);
});

it("starts on every connector again when the board changes", () => {
  const { board, rerender } = show("stm32-nucleo-h753zi");
  fireEvent.click(screen.getByRole("button", { name: new RegExp(`^${board.pinout!.groups![0].label.replace(/[()]/g, ".")}`) }));
  const next = boards.find((item) => item.id === "lattice-machxo3d-breakout")!;
  rerender(<PinoutDiagram pinout={next.pinout} board={next} />);
  expect(screen.getByRole("button", { name: "All, 160 pins" }).getAttribute("aria-pressed")).toBe("true");
  expect(pins()).toBe(160);
});

it("leaves a short map and a two-connector map without a picker", () => {
  show("esp32-devkitc");
  expect(screen.queryByRole("group", { name: "Connector" })).toBeNull();
});
