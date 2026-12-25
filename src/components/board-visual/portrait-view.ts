import type { BoardPortrait, PartKind } from "@/lib/board-portraits";

// Rotate on the bench, then foreshorten the receding axis. In this basis
// (sin, cos) projects straight down, so all vertical edges stay parallel.
const sin = .4, cos = Math.sqrt(1 - sin ** 2), tilt = .6;
const postHeight = 23;
export const post = `M0 0l${-sin * postHeight} ${-cos * postHeight}`;
export const bench = `matrix(${cos} ${sin * tilt} ${-sin} ${cos * tilt} 0 0)`;
export const vertical = (height: number) => `translate(${height * sin} ${height * cos})`;
export const front = `matrix(1 0 ${sin} ${cos} 0 0)`;
export const right = `matrix(0 -1 ${sin} ${cos} 0 0)`;
export const upright = `matrix(${cos} ${-sin} ${sin} ${cos} 0 0)`;

// Illustration heights in drawing units, not mechanical dimensions.
function relief(kind: PartKind, w: number, h: number, count?: number | string) {
  const narrow = Math.min(w, h);
  switch (kind) {
    case "ethernet": return Math.min(54, narrow * .86);
    case "usb-a2":
    case "usb-a3": return Math.min(54, narrow * (count === 2 ? .95 : .5));
    case "usb-b": return Math.min(48, narrow);
    case "jack": return Math.min(40, narrow * .9);
    case "hdmi-dp": return 42;
    case "socket": return Math.min(34, narrow * .64);
    case "usb":
    case "usb-c":
    case "micro-usb":
    case "hdmi":
    case "micro-hdmi":
    case "mini-hdmi":
    case "displayport": return Math.min(19, narrow * .53);
    case "header":
    case "header-2x": return Math.min(26, narrow * 1.35);
    case "posts-2x": return 9;
    case "capacitor": return 28;
    case "dip": return 17;
    case "sink":
    case "fan": return 32;
    case "shield":
    case "button":
    case "button-blue":
    case "camera":
    case "jst": return 10;
    case "hole":
    case "battery-holder":
    case "keys":
    case "test-pads":
    case "daughterboard":
    case "pads":
    case "antenna":
    case "contacts":
    case "proto":
    case "matrix": return 0;
    default: return 5;
  }
}

export function angledPortrait(model: BoardPortrait) {
  const width = 320, height = width / model.aspect;
  const thickness = model.outline === "case" ? 17 : 8;
  const parts = model.parts.slice();
  const header = model.topHeader;
  if (header) {
    const scale = 100 / header.boardWidth;
    parts.push(["posts-2x", (header.firstX - 1.27) * scale, (header.outerY - 1.27) * scale * model.aspect,
      header.columns * 2.54 * scale, 5.08 * scale * model.aspect, header.columns]);
  }

  // Fit the projected corners of the substrate AND the component boxes.
  // This includes overhanging ports and the tops of the rear pin rows.
  let left = -sin * height, top = 0, rightEdge = cos * width;
  let bottom = (sin * width + cos * height + thickness) * tilt;
  const layers = parts.map(part => {
    const [kind, x, y, w, h, detail] = part;
    const px = width * x / 100, py = height * y / 100;
    const pw = width * w / 100, ph = height * h / 100;
    const z = relief(kind, pw, ph, detail);
    const back = sin * px + cos * py;
    const depth = sin * pw + cos * ph;
    left = Math.min(left, cos * px - sin * (py + ph));
    rightEdge = Math.max(rightEdge, cos * (px + pw) - sin * py);
    top = Math.min(top, (back - z - (kind === "posts-2x" ? postHeight : 0)) * tilt);
    bottom = Math.max(bottom, (back + depth) * tilt);
    return { part, z, order: z ? back + depth / 2 : -1 };
  });
  layers.sort((a, b) => a.order - b.order);
  const w = rightEdge - left + 20, h = bottom - top + 20;
  return { layers, thickness, viewBox: `${left - 10} ${top - 10} ${w} ${h}`, aspectRatio: `${w} / ${h}` };
}
