import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { BoardPortrait } from "@/components/board-visual/BoardPortrait";
import { ProductDrawing } from "@/components/board-visual/ProductPortrait";
import { angledPortrait, bench } from "@/components/board-visual/portrait-view";
import { boardPortrait, type PartKind } from "@/lib/board-portraits";
import { buildBoardGeometry } from "@/lib/board-visual-geometry";
import { boards } from "@/lib/boards";

const art = (id: string) => renderToStaticMarkup(<BoardPortrait id={id} />);
const counts = (id: string, kind: PartKind) =>
  boardPortrait(id)!.parts.filter(([part]) => part === kind).map((part) => part[5]);

it.each(boards.map(({ id }) => id))("%s renders one inline identification drawing without controls", (id) => {
  const html = art(id);
  const model = boardPortrait(id)!;
  const view = angledPortrait(model);
  expect(html).toContain(`transform="${bench}"`);
  expect(html.match(/data-landmark=/g)).toHaveLength(model.parts.length + Number(!!model.topHeader));
  expect(html).toContain(`viewBox="${view.viewBox}"`);
  expect(html).toContain('class="ph-portrait" aria-hidden="true"');
  expect(html).toContain('<svg viewBox=');
  expect(html).toContain(`data-product-artwork="${id}"`);
  expect(html).toContain('class="ph-components"');
  expect(html).toContain("data-landmark=");
  expect(html).not.toMatch(/<img|<image|<button|<a |tabindex|data-pin-key|role="button"/i);
  expect(html).not.toMatch(/>[^<]*(Raspberry Pi|ESPRESSIF|ARDUINO|Seeed Studio|XILINX|ST-LINK)[^<]*</i);
  expect(html).not.toMatch(/NaN|Infinity/);
});

it("keeps the raised illustration out of the flat pin map and planner drawing", () => {
  for (const mapped of [true, false]) {
    const drawing = renderToStaticMarkup(<ProductDrawing id="esp32-devkit-v1" mapped={mapped} />);
    expect(drawing).not.toContain(bench);
    expect(drawing.includes('data-landmark="pads"')).toBe(!mapped);
  }
});

it("shows both UNO programming headers and the controls beside the 30-pin carrier's port", () => {
  expect(counts("arduino-uno-rev3", "posts-2x")).toEqual([3, 3]);
  expect(counts("esp32-devkit-v1", "button")).toHaveLength(2);
  expect(counts("esp32-devkit-v1", "chip")).toHaveLength(1);
});

it("shows the connector face and paired host sockets on Hardkernel's boards", () => {
  expect(boardPortrait("odroid-n2-plus")!.aspect).toBe(1);
  expect(boardPortrait("odroid-m1")!.aspect).toBeCloseTo(90 / 122);
  for (const id of ["odroid-n2-plus", "odroid-m1", "odroid-c4"]) {
    const m1 = id === "odroid-m1";
    expect(counts(id, "usb-a3")).toEqual(m1 ? [2] : [2, 2]);
    expect(counts(id, "usb-a2")).toEqual(m1 ? [2] : []);
    expect(counts(id, "posts-2x")).toEqual([20]);
    if (id !== "odroid-c4") {
      expect(counts(id, "battery-holder")).toHaveLength(1);
      expect(counts(id, "bga")).toHaveLength(0);
      expect(boardPortrait(id)!.parts.find(([kind]) => kind === "ethernet")![2]).toBeGreaterThan(70);
    }
  }
});

it.each([
  "1-model-a-plus", "1-model-b-plus", "2-model-b",
  "3-model-a-plus", "3-model-b", "3-model-b-plus",
])("draws micro-USB power and full HDMI on Pi %s", (model) => {
  const id = `raspberry-pi-${model}`;
  const html = art(id);
  expect(html.match(/data-landmark="micro-usb"/g)).toHaveLength(1);
  expect(html).not.toContain('data-landmark="usb-c"');
  expect(html).toContain('data-landmark="hdmi"');
  expect(counts(id, "posts-2x")).toEqual(model === "3-model-b-plus" ? [20, 2] : [20]);
  expect(counts(id, "ribbon")).toHaveLength(2);
  expect(counts(id, "jack")).toHaveLength(1);
  const compact = model.endsWith("a-plus");
  expect(counts(id, "usb-a2")).toEqual(compact ? [1] : [2, 2]);
  expect(counts(id, "ethernet")).toHaveLength(compact ? 0 : 1);
});

it("distinguishes the right-edge stack order and audio sockets of Pi 4 and Pi 5", () => {
  for (const id of ["raspberry-pi-4-model-b", "raspberry-pi-5"]) {
    const pi5 = id === "raspberry-pi-5";
    const ports = boardPortrait(id)!.parts.filter(([kind]) => ["ethernet", "usb-a2", "usb-a3"].includes(kind));
    expect(ports.sort((a, b) => a[2] - b[2]).map(([kind]) => kind)).toEqual(
      pi5 ? ["usb-a2", "usb-a3", "ethernet"] : ["ethernet", "usb-a3", "usb-a2"],
    );
    expect(counts(id, "usb-a2")).toEqual([2]);
    expect(counts(id, "usb-a3")).toEqual([2]);
    expect(counts(id, "micro-hdmi")).toHaveLength(2);
    expect(counts(id, "jack")).toHaveLength(pi5 ? 0 : 1);
  }
});

it("keeps the documented module rows independent of drawing scale", () => {
  expect(counts("esp32-devkit-v1", "pads")).toEqual([15, 15]);
  expect(counts("teensy-41", "pads")).toEqual([24, 24]);
  expect(counts("seeed-xiao-rp2040", "pads")).toEqual([7, 7]);
  expect(counts("arduino-uno-rev3", "header")).toEqual([10, 8, 8, 6]);
  expect(counts("arduino-uno-rev3", "usb-b")).toHaveLength(1);
  for (const { id } of boards.filter(({ id }) => /^raspberry-pi-(pico|zero)/.test(id))) {
    expect(counts(id, "pads")).toEqual([20, 20]);
    const zero = id.includes("zero");
    expect(counts(id, "micro-usb")).toHaveLength(zero ? 2 : 1);
    expect(counts(id, "mini-hdmi")).toHaveLength(zero ? 1 : 0);
  }
});

it("keeps the dedicated Pi map separate from the header drawing", () => {
  for (const board of boards.filter(({ id }) => id.startsWith("raspberry-pi-"))) {
    const geometry = buildBoardGeometry(board);
    expect(geometry?.artworkId).toBe(board.id);
    expect(geometry?.portraitId).toBeUndefined();
    expect(geometry?.anchors).toHaveLength(40);
  }
});

it("keeps distinct I/O layouts for similarly sized carrier boards", () => {
  expect(counts("jetson-orin-nano-dev-kit", "displayport")).toHaveLength(1);
  expect(counts("jetson-orin-nano-dev-kit", "hdmi")).toHaveLength(0);
  expect(counts("jetson-orin-nano-dev-kit", "usb-a3")).toEqual([2, 2]);
  expect(counts("jetson-orin-nano-dev-kit", "ribbon")).toHaveLength(2);
  const ethernet = (id: string) => boardPortrait(id)!.parts.filter(([kind]) => kind === "ethernet");
  expect(ethernet("starfive-visionfive-2").map(([, , y]) => y > 70)).toEqual([true, true]);
  expect(ethernet("radxa-rock-5b")[0][2]).toBeGreaterThan(70);
  expect(ethernet("radxa-rock-3a")[0][1]).toBeGreaterThan(70);
  expect(ethernet("pine64-rockpro64")[0][1]).toBeLessThan(0);
});
