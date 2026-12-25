import { memo, useId } from "react";
import type { BoardGeometry } from "@/lib/board-visual-geometry";
import { boardPortrait, type PartKind } from "@/lib/board-portraits";
import { type angledPortrait, bench, front, post, right, upright, vertical } from "./portrait-view";

type PartProps = { kind: PartKind; count?: number; w: number; h: number; paint: (id: string) => string; raised?: boolean };

// Hardware landmarks use a consistent drawing scale. Socket rows and copper
// lands on a portrait have no pin numbers or hit targets.
function Landmark({ kind, w, h, count: specifiedCount, paint, raised }: PartProps) {
  const metal = paint("metal");
  const graphite = paint("chip");
  const inset = Math.min(2.5, w / 8, h / 8);
  const rect = (fill: string, rx = inset, stroke = "#182327") => (
    <rect width={w} height={h} rx={rx} fill={fill} stroke={stroke} strokeWidth=".8" />
  );
  switch (kind) {
    case "pads":
    case "test-pads":
    case "posts-2x":
    case "header-2x":
    case "header": {
      const horizontal = w >= h;
      const exposed = kind === "pads" || kind === "test-pads";
      const rows = kind === "header-2x" || kind === "posts-2x" ? 2 : 1;
      // With no documented count show only the continuous connector body.
      if (!specifiedCount) return rect(exposed ? "#b99b5d" : graphite, 1);
      const count = specifiedCount;
      const radius = Math.min(Math.min(w, h) / rows, Math.max(w, h) / count) * 0.31;
      return (
        <>
          {!exposed && rect(graphite, 1)}
          {Array.from({ length: count * rows }, (_, i) => {
            const along = ((i % count) + 0.5) / count;
            const across = (Math.floor(i / count) + 0.5) / rows;
            const x = w * (horizontal ? along : across);
            const y = h * (horizontal ? across : along);
            if (kind === "posts-2x") {
              if (raised) return (
                <path key={i} transform={`translate(${x} ${y})`} d={post} stroke={paint("gold")}
                  strokeWidth={radius * 1.25} strokeLinecap="round" />
              );
              return <rect key={i} x={x - radius} y={y - radius} width={2 * radius} height={2 * radius} fill={paint("gold")} />;
            }
            return (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={radius}
                fill="#192124"
                stroke={exposed ? paint("gold") : "#89928a"}
                strokeWidth={radius * 0.52}
              />
            );
          })}
        </>
      );
    }
    case "hole":
      return (
        <circle
          cx={w / 2}
          cy={h / 2}
          r={Math.min(w, h) * 0.39}
          fill="#162326"
          stroke="#c3b98a"
          strokeWidth="2"
        />
      );
    case "dip":
      return (
        <>
          {rect(paint("leads"), 1)}
          <rect x="1" y={h * 0.12} width={w - 2} height={h * 0.76} rx="2" fill={graphite} />
          <circle cx={w * 0.1} cy={h * 0.3} r="1.5" fill="#899596" />
        </>
      );
    case "ethernet":
      if (raised) return rect(metal);
      return <>
        {rect(metal)}
        <rect x={inset} y={inset} width={w - 2 * inset} height={h * .58} rx="1.2" fill="none" stroke="#f0f2eb" strokeWidth="1" />
        <path d={`M${w * .18} ${h * .97}v-${h * .19}h${w * .17}v-${h * .09}h${w * .3}v${h * .09}h${w * .17}v${h * .19}Z`} fill="#233037" stroke="#6e8083" />
        <rect x={w * .24} y={h * .86} width={w * .52} height={h * .08} fill={paint("contacts")} />
        <rect x={w * .05} y={h * .80} width={w * .08} height={h * .1} fill="#92ae73" />
        <rect x={w * .87} y={h * .80} width={w * .08} height={h * .1} fill="#d4ba70" />
      </>;
    case "chip":
    case "bga":
    case "memory":
      return (
        <>
          <rect x="-1.7" y="-1.7" width={w + 3.4} height={h + 3.4} rx="1.5" fill="none" stroke="#d8dbbd" strokeWidth=".7" opacity=".8" />
          {rect(kind === "chip" ? paint("leads") : "#17262d", 1)}
          <rect x={inset} y={inset} width={w - 2 * inset} height={h - 2 * inset} rx="1.5" fill={graphite} stroke="#536063" strokeWidth=".5" />
          <circle cx={inset * 2} cy={inset * 2} r={inset * 0.42} fill="#899596" />
        </>
      );
    case "mezzanine":
    case "ribbon": {
      const vertical = h > w;
      const length = vertical ? h : w;
      const depth = vertical ? w : h;
      return <g transform={vertical ? `translate(${w} 0) rotate(90)` : undefined}>
        <rect width={length} height={depth} rx="1" fill={kind === "ribbon" ? "#e3dfcf" : "#343a3e"} stroke="#9b9c91" strokeWidth=".7" />
        <rect x="1" y="1" width={length - 2} height={depth * .42} fill={paint("contacts")} />
        <rect x="2" y={depth * .58} width={length - 4} height={depth * .38} fill={kind === "ribbon" ? "#303a40" : paint("contacts")} />
      </g>;
    }
    case "keys": {
      // Simplified unprinted US keycaps. The 500+ has an extra column.
      const rows = [14, 14, 14, 13, 12, 11];
      const pitch = h / rows.length;
      return rows.map((length, row) => {
        const count = length + (specifiedCount === 84 ? 1 : 0);
        const wide = row === 5 ? 4 : count - 1;
        const span = row === 5 ? 5 : row === 0 ? 1 : 1.8;
        const unit = w / (count + span - 1);
        return Array.from({ length: count }, (_, col) => (
          <rect key={col} x={(col + (col > wide ? span - 1 : 0)) * unit}
            y={row * pitch} width={unit * (col === wide ? span : 1) - 2} height={pitch - 2}
            rx="2" fill="#fafaf9" stroke="#849198" strokeWidth="1.2" />
        ));
      });
    }
    case "spreader":
      return <>
        {rect(graphite)}
        <rect x={inset} y={inset} width={w - inset * 2} height={h - inset * 2}
          rx="2" fill={metal} stroke="#ebf1f2" />
      </>;
    case "usb-a2":
    case "usb-a3":
    case "usb-b":
    case "micro-usb":
    case "micro-hdmi":
    case "mini-hdmi":
    case "hdmi-dp":
    case "displayport":
    case "hdmi":
    case "usb-c": {
      const typeA = kind === "usb-a2" || kind === "usb-a3";
      const count = kind === "hdmi-dp" ? 2 : typeA ? specifiedCount ?? 1 : 1;
      // Normalized front lip, facing out from the edge selected by portPlacement.
      const displayPort = "M0 0H100V20L88 30H0Z";
      const opening = kind === "micro-usb" ? "M14 0H86L100 18V30H0V18Z"
        : kind === "usb-b" ? "M18 0H82L100 10V30H0V10Z"
        : kind === "displayport" ? displayPort
        : "M0 0H100V16L85 30H15L0 16Z";
      return <>
        {rect(metal, kind === "usb-c" ? inset * 2 : 1.3, "#647781")}
        <path d={`M2 ${h * .44}V2h${w - 4}v${h * .4}`} stroke="#fcffff" fill="none" />
        <path d={`M${w * .18} ${h * .26}h${w * .14}m${w * .36} 0h${w * .14}`}
          stroke="#69767c" strokeWidth={Math.max(1, h * .09)} />
        {!raised && Array.from({ length: count }, (_, i) => (
          <g key={i} transform={`translate(${w * .06} ${h * (.95 - (i + 1) * .25)}) scale(${w * .0088} ${h * .007})`}>
            {typeA || kind === "usb-c"
              ? <rect width="100" height="30" rx={typeA ? 1 : 15} fill="#101920" />
              : <path d={kind === "hdmi-dp" && i === 0 ? displayPort : opening} fill="#101920" />}
            <rect x="11" y={typeA ? 4 : 13} width="78" height={typeA ? 12 : 5}
              fill={kind === "usb-a3" ? "#3684de" : typeA ? "#46525b" : "#c9b693"} />
          </g>
        ))}
      </>;
    }
    case "microsd":
      return <>
        {rect(metal)}
        <path d={`M${w * .13} ${h * .19}h${w * .45}v${h * .07}H${w * .22}m0 ${h * .48}h${w * .4}`} fill="none" stroke="#77898c" strokeWidth="1.3" />
      </>;
    case "shield":
      return <>
        {rect(metal, 3, "#96a0a2")}
        <rect x={inset} y={inset} width={w - 2 * inset} height={h - 2 * inset} rx="2" fill="none" stroke="#f4f5ed" strokeWidth="1" />
        {[.2, .5, .8].map(at => <g key={at} fill="#738087">
          <rect x=".4" y={h * at} width={inset * .7} height={h * .05} />
          <rect x={w - inset} y={h * at} width={inset * .7} height={h * .05} />
        </g>)}
      </>;
    case "usb":
    case "socket":
      return <>
        {rect(metal, 1.8, "#81949a")}
        <path d={`M2 ${h * .58}V2h${w - 4}v${h * .56}`} fill="none" stroke="#e6eae8" strokeWidth="1.1" />
        {[.25, .62].map(at => <rect key={at} x={w * at} y={h * .28} width={w * .13} height={h * .12} rx=".7" fill="#5a6970" />)}
        {!raised && <>
          <rect x={w * .08} y={h * .75} width={w * .84} height={h * .18} rx="1.1" fill="#263139" />
          <rect x={w * .15} y={h * .82} width={w * .70} height={h * .055} rx=".8" fill="#a9b8bf" />
        </>}
      </>;
    case "jack":
      return <>
        {rect(graphite)}
        <path d={`M2 ${h * .67}V2h${w - 4}v${h * .65}`} stroke="#718085" fill="none" />
        {!raised && <ellipse cx={w * .5} cy={h * .80} rx={w * .34} ry={h * .13} fill="#101a22" stroke="#9badae" strokeWidth="1.2" />}
      </>;
    case "jst":
      return <>
        {rect("#e2ddc9", 1.4, "#a9aa9e")}
        <rect x={w * .13} y={h * .22} width={w * .74} height={h * .57} fill="#787b71" />
        <path d={`M${w * .22} ${h * .46}h${w * .56}`} stroke="#e5dfca" strokeWidth={Math.max(1, h * .12)} />
        <rect x={w * .30} y={h * .78} width={w * .4} height={h * .19} fill="#f4f0e4" />
      </>;
    case "jst-sh":
      return <>
        {rect("#434a4d", 1.2, "#243034")}
        <rect x={w * .08} y={h * .06} width={w * .84} height={h * .43} rx="1" fill={metal} />
        <rect x={w * .1} y={h * .58} width={w * .8} height={h * .35} rx=".7" fill="#151e24" />
        {[.24, .41, .58, .75].map(at => <rect key={at} x={w * at} y={h * .69} width={w * .04} height={h * .13} fill="#c3b798" />)}
      </>;
    case "button":
    case "button-blue":
      return <>
        {rect(metal)}
        <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * .35} fill={kind === "button-blue" ? "#2f6db5" : "#343d40"}
          stroke={kind === "button-blue" ? "#9cc1e6" : "#778285"} strokeWidth=".9" />
        <path d={`M1 ${h * .17}h${w * .13}m${w * .69} ${h * .65}h${w * .12}`} stroke="#616c6f" />
      </>;
    case "crystal":
      return <>
        {rect("#353e43", h * .30)}
        <rect x="1" y="1" width={w - 2} height={h - 2} rx={Math.min(w,h) * .35} fill={metal} stroke="#dfe4df" />
      </>;
    case "battery-holder":
      return <g transform={`scale(${w / 100} ${h / 100})`}>
        <circle cx="50" cy="50" r="47" fill="#182735" stroke="#ebeadb" strokeWidth="3" />
        <path d="M10 19H90V81H10ZM22 30V70H78V30Z" fill={metal} fillRule="evenodd" />
        <path d="M0 50H34M66 50H100" stroke="#d8b16e" strokeWidth="16" />
      </g>;
    case "capacitor":
      return <>
        <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * .49} fill="#343f47" />
        <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * .39} fill={metal} stroke="#8d9d9e" />
        <path d={`M${w * .33} ${h * .36}l${w * .33} ${h * .28}m-${w * .33} 0l${w * .33} -${h * .28}`} stroke="#758689" strokeWidth=".65" />
      </>;
    case "led":
      return <>{rect(metal, .5)}<rect x={w * .13} y={h * .17} width={w * .74} height={h * .66} rx=".6" fill="#c5b37a" /></>;
    case "rf-socket": {
      const radius = Math.min(w, h) * .38;
      return <>
        {rect("#c9bb96", .7)}
        <circle cx={w / 2} cy={h / 2} r={radius} fill="#ece8d9" stroke="#b69a5e" strokeWidth={radius * .38} />
        <circle cx={w / 2} cy={h / 2} r={radius * .21} fill="#b4995a" />
      </>;
    }
    case "ceramic-antenna":
      return <>
        {rect(metal, .8)}
        <rect x={w * .08} y={h * .13} width={w * .84} height={h * .74} fill="#b8ab94" />
      </>;
    case "antenna":
      return (
        <>
          {rect("#4d4a36", 1)}
          <path
            d={`M${w * 0.13} ${h * 0.86}v-${h * 0.7}h${w * 0.2}v${h * 0.51}h${w * 0.2}v-${h * 0.51}h${w * 0.2}v${h * 0.51}h${w * 0.16}`}
            stroke="#d5bc78"
            strokeWidth={Math.min(w, h) * 0.085}
            fill="none"
          />
        </>
      );
    case "lcd":
      return (
        <>
          {rect("#a86932", 3)}
          <rect x="3" y="3" width={w - 6} height={h - 6} rx="2" fill="#e8a451" />
        </>
      );
    case "screen":
      return (
        <>
          {rect("#161c21", 3)}
          <rect x="3" y="3" width={w - 6} height={h - 6} rx="2" fill={paint("glass")} />
        </>
      );
    case "sink":
    case "fan":
      return (
        <>
          {rect("#232b2c", 3)}
          <rect x="2" y="2" width={w - 4} height={h - 4} fill={paint("fins")} />
          {kind === "fan" && (
            <g transform={`translate(${w / 2} ${h / 2}) scale(${Math.min(w, h) * 0.0044})`}>
              <circle r="100" fill="#111b20" stroke="#667077" strokeWidth="3" />
              {Array.from({ length: 7 }, (_, i) => (
                <path
                  key={i}
                  transform={`rotate(${(i * 360) / 7})`}
                  d="M10 -24Q6 -79 45 -82Q72 -65 80 -43Q43 -53 23 -10Z"
                  fill="#526064"
                />
              ))}
              <circle r="25" fill="#313e42" />
            </g>
          )}
        </>
      );
    case "dpad":
      return <g transform={`scale(${w / 40} ${h / 40})`}>
        <ellipse cx="20" cy="20" rx="19" ry="19" fill="#db863c" stroke="#a45d26" />
        <circle cx="20" cy="20" r="7" fill="#ed9d53" stroke="#a8642b" />
        {[0, 90, 180, 270].map(angle => <path key={angle} d="m17 9 3-4 3 4" transform={`rotate(${angle} 20 20)`} fill="none" stroke="#85481f" strokeWidth="1.5" />)}
      </g>;
    case "camera": {
      const radius = Math.min(w, h) * .38;
      return <>
        {rect(graphite, radius * .38)}
        <g transform={`translate(${w / 2} ${h / 2})`}>
          <circle r={radius} fill="#20272c" stroke="#5c6870" strokeWidth={radius * .12} />
          <circle r={radius * .69} fill="#111b27" stroke="#53656c" strokeWidth={radius * .08} />
          <circle r={radius * .40} fill={paint("glass")} />
          <circle cx={-radius * .2} cy={-radius * .22} r={radius * .11} fill="#91b1bf" />
        </g>
      </>;
    }
    case "joystick":
      return <>
        <rect width={w} height={h} rx={Math.min(w, h) * .48} fill="#3e8ac6" />
        <ellipse cx={w / 2} cy={h / 2} rx={w * .28} ry={h * .28} fill="#3e8ac6" stroke="#717a77" />
      </>;
    case "matrix": {
      const columns = specifiedCount ?? 12;
      const rows = columns === 5 ? 5 : 8;
      return (
        <g>
          {Array.from({ length: columns * rows }, (_, i) => (
            <rect
              key={i}
              x={(((i % columns) + 0.18) * w) / columns}
              y={((Math.floor(i / columns) + 0.18) * h) / rows}
              width={(w * 0.64) / columns}
              height={(h * 0.64) / rows}
              rx="1"
              fill="#ccaaa0"
            />
          ))}
        </g>
      );
    }
    case "daughterboard":
      return rect("#24518f", 2, "#16355f");
    case "proto":
      return <rect width={w} height={h} fill={paint(kind)} rx="1" />;
    case "switches":
    case "digits": {
      const count = specifiedCount ?? 4;
      const step = w / count;
      return (
        <>
          {rect(graphite, 1)}
          {Array.from({ length: count }, (_, i) => (
            <g key={i} transform={`translate(${i * step} 0) scale(${step / 12} ${h / 20})`}>
              {kind === "digits" ? (
                <path d="M3 3h7l-1 14H2L3 3zm0 7h6" fill="none" stroke="#b68c84" strokeWidth="1.6" />
              ) : (
                <rect x="3" y="4" width="6" height="12" rx="1" fill="#cbd1cd" />
              )}
            </g>
          ))}
        </>
      );
    }
    case "touch-slider":
      return rect("#151819", 2, "#a5a9a0");
    case "contacts":
      return (
        <>
          {rect("#b99b5d", 1)}
          <rect width={w} height={h} fill={paint("contacts")} />
          {[0.09, 0.29, 0.49, 0.69, 0.91].map((x) => (
            <circle
              key={x}
              cx={w * x}
              cy={h * 0.6}
              r={h * 0.27}
              stroke="#d8bd79"
              strokeWidth={h * 0.15}
              fill="#182427"
            />
          ))}
        </>
      );
  }
}

// Port artwork is drawn looking toward the bottom edge. Turn its opening
// toward the board edge recorded by the part's position.
const edgeConnectors = new Set<PartKind>([
  "usb-a2", "usb-a3", "usb-b", "micro-usb", "micro-hdmi", "mini-hdmi", "displayport", "hdmi-dp",
  "usb", "usb-c", "socket", "ethernet", "hdmi", "jack", "microsd", "jst", "jst-sh"]);
function portPlacement(kind: PartKind, x: number, y: number, w: number, h: number, boardHeight: number) {
  if (edgeConnectors.has(kind)) {
    const right = 320 - x - w;
    const bottom = boardHeight - y - h;
    const edge = Math.min(x, y, right, bottom);
    if (edge === x) return { w: h, h: w, transform: `translate(${w} 0) rotate(90)` };
    if (edge === right) return { w: h, h: w, face: "right", transform: `translate(0 ${h}) rotate(-90)` };
    if (edge === y) return { w, h, transform: `translate(${w} ${h}) rotate(180)` };
  }
  return { w, h, transform: undefined, face: edgeConnectors.has(kind) ? "front" : undefined };
}

// 100 × 100 port face. Only the two edges toward the viewer can show an
// opening. Keep the far-side housings closed, even on stacked connectors.
function Opening({ kind, count = 1 }: Pick<PartProps, "kind" | "count">) {
  if (kind === "ethernet") return <>
    <path d="M13 15H87V72H67V88H33V72H13Z" fill="#12212c" />
    <path d="M25 26H75" stroke="#d8b16e" strokeDasharray="4 3" strokeWidth="10" />
    <path d="M9 85h13" stroke="#b6df74" strokeWidth="10" />
    <path d="M78 85h13" stroke="#ffce64" strokeWidth="10" />
  </>;
  if (kind === "jack") return <circle cx="50" cy="50" r="33" fill="#101a22" stroke="#9badae" strokeWidth="4" />;
  if (kind === "jst" || kind === "jst-sh") return null;
  const slots = kind === "hdmi-dp" ? 2 : count;
  const typeA = kind === "usb-a2" || kind === "usb-a3";
  return Array.from({ length: slots }, (_, i) => (
    <g key={i} transform={`translate(0 ${100 * i / slots}) scale(1 ${1 / slots})`} fill="#101920">
      {kind.includes("hdmi") && !(kind === "hdmi-dp" && i === 1)
        ? <path d="M7 13H93V58L80 87H20L7 58Z" />
        : kind === "displayport" || kind === "hdmi-dp"
          ? <path d="M7 13H93V58L80 87H7Z" />
          : <rect x="7" y="13" width="86" height="74" rx={kind === "usb-c" ? 18 : 3} />}
      <rect x="15" y={typeA ? 24 : 43} width="70" height={typeA ? 27 : 14}
        fill={kind === "usb-a3" ? "#3684de" : typeA ? "#53616c" : "#c9b693"} />
    </g>
  ));
}

function Sides({ kind, w, h, z, face, count, paint }: PartProps & { z: number; face?: string }) {
  if (kind === "capacitor") {
    const r = Math.min(w, h) * .49;
    return <g transform={`translate(${w / 2} ${h / 2}) ${upright}`}>
      <path d={`M${-r} 0v${z}a${r} ${r} 0 0 0 ${2 * r} 0V0Z`} fill={paint("wall")} />
    </g>;
  }
  const metal = (edgeConnectors.has(kind) && kind !== "jack") || kind === "shield" || kind === "spreader";
  return (
    <g transform={`translate(${w} ${h})`}>
      <g transform={`${front} translate(${-w} 0)`}>
        <rect width={w} height={z} fill={metal ? paint("wall") : "#19232d"} />
        {face === "front" && <g transform={`scale(${w / 100} ${z / 100})`}><Opening kind={kind} count={count} /></g>}
      </g>
      <g transform={right}>
        <rect width={h} height={z} fill={metal ? "#617687" : "#101921"} />
        {face === "right" && <g transform={`scale(${h / 100} ${z / 100})`}><Opening kind={kind} count={count} /></g>}
      </g>
    </g>
  );
}

export const ProductDrawing = memo(function ProductDrawing({
  id,
  view,
  mapped = false,
  textRotation = 0,
}: {
  id: string;
  view?: ReturnType<typeof angledPortrait>;
  mapped?: boolean;
  textRotation?: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9-]/g, "");
  const model = boardPortrait(id);
  if (!model) return null;
  const w = 320,
    h = w / model.aspect;
  // Top headers shared with a mapped illustration are otherwise rendered by
  // the map's real pin layer. Only the identification view needs the strip.
  const header = !view && !mapped && model.topHeader;
  const layers = view?.layers ?? model.parts.map(part => ({ part, z: 0 }));
  const paint = (key: string) => `url(#portrait-${uid}-${key})`;
  const key = (s: string) => `portrait-${uid}-${s}`;
  const radius =
    Math.min(w, h) * (model.outline === "case" ? 0.115 : model.outline === "beagle" ? 0.12 : 0.045);
  const outline =
    model.outline === "shield"
      ? `M4 0H${w - 14}l4 4v${h * .24}l10 10V${h - 19}l-10 10v5l-4 4H4Q0 ${h} 0 ${h - 4}V4Q0 0 4 0Z`
      : undefined;
  return (
    <g aria-hidden="true" data-product-artwork={id}>
      <defs>
        {view && <linearGradient id={key("wall")}>
          <stop stopColor="#627885" />
          <stop offset=".2" stopColor="#a1b2bc" />
          <stop offset=".75" stopColor="#8399a6" />
          <stop offset="1" stopColor="#5e737f" />
        </linearGradient>}
        <linearGradient id={key("gold")} x2=".35" y2="1">
          <stop stopColor="#fff2bd" />
          <stop offset=".55" stopColor="#edc572" />
          <stop offset="1" stopColor="#b17832" />
        </linearGradient>
        <linearGradient id={key("metal")} x2=".28" y2="1">
          <stop stopColor="#e9edeb" />
          <stop offset=".16" stopColor="#97a8b2" />
          <stop offset=".49" stopColor="#f1f5f5" />
          <stop offset=".78" stopColor="#b1bdc1" />
          <stop offset="1" stopColor="#5e727e" />
        </linearGradient>
        <linearGradient id={key("chip")} x2=".5" y2="1">
          <stop stopColor="#485055" />
          <stop offset="1" stopColor="#1a2229" />
        </linearGradient>
        <linearGradient id={key("glass")} x2="1" y2=".75">
          <stop stopColor="#405661" />
          <stop offset=".48" stopColor="#22343e" />
          <stop offset="1" stopColor="#15232c" />
        </linearGradient>
        <linearGradient id={key("mask")} x2=".45" y2="1">
          <stop stopColor="#fff" stopOpacity=".19" />
          <stop offset="1" stopColor="#00151c" stopOpacity=".29" />
        </linearGradient>
        <pattern id={key("leads")} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="4" fill="#354249" />
          <path d="M0 0h2v2H0z" fill="#b4bdba" />
        </pattern>
        <pattern id={key("fins")} width="6" height="6" patternUnits="userSpaceOnUse">
          <path d="M1 0v6" stroke="#657275" strokeWidth="2" />
        </pattern>
        <pattern id={key("proto")} width="6" height="6" patternUnits="userSpaceOnUse">
          <circle cx="3" cy="3" r="1.6" stroke="#b5b6a8" fill="#202928" />
        </pattern>
        <pattern id={key("contacts")} width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M2 0v8" stroke="#ead191" strokeWidth="4" />
        </pattern>
      </defs>
      <g strokeLinejoin="round" transform={view ? bench : undefined}>
        <g transform={view ? vertical(view.thickness) : "translate(0 4)"} fill={id === "raspberry-pi-400" ? "#ba254f" : "#263338"} stroke="#647277">
          {outline ? <path d={outline} /> : <rect width={w} height={h} rx={radius} />}
        </g>
        {view && <g transform={vertical(view.thickness / 2)} fill={model.color} stroke="#1a3038" strokeWidth="1.5">
          {outline ? <path d={outline} /> : <rect width={w} height={h} rx={radius} />}
        </g>}
        {outline ? (
          <>
            <path d={outline} fill={model.color} />
            <path d={outline} fill={paint("mask")} stroke="#82908a" />
          </>
        ) : (
          <>
            <rect width={w} height={h} rx={radius} fill={model.color} />
            <rect width={w} height={h} rx={radius} fill={paint("mask")} stroke="#899790" strokeWidth="1.2" />
          </>
        )}
        {model.snapOff !== undefined && (
          // Perforation between a breakable debugger section and the target.
          <path data-snap-off="" d={`M0 ${h * model.snapOff / 100}h${w}`} stroke="#85989a" strokeDasharray="5 4" fill="none" />
        )}
        <g className="ph-components">
          {header && (
            <g data-landmark="posts-2x" transform={`scale(${w / header.boardWidth}) translate(${header.firstX - 1.27} ${header.outerY - 1.27})`}>
              <Landmark kind="posts-2x" count={header.columns} w={header.columns * 2.54} h={5.08} paint={paint} />
            </g>
          )}
          {layers.map(({ part: [kind, x, y, width, height, detail], z }, i) => {
            if (mapped && kind === "pads") return null;
            const mark = typeof detail === "string" ? detail : undefined;
            const count = typeof detail === "number" ? detail : undefined;
            const pw = w * width / 100;
            const ph = h * height / 100;
            const port = portPlacement(kind, w * x / 100, h * y / 100, pw, ph, h);
            const markWidth = textRotation ? ph : pw;
            const markHeight = textRotation ? pw : ph;
            return (
              <g key={i} data-landmark={kind} transform={`translate(${(w * x) / 100} ${(h * y) / 100})${z ? " " + vertical(-z) : ""}`}>
                {z > 0 && <Sides kind={kind} w={pw} h={ph} z={z} face={port.face} count={count} paint={paint} />}
                <g transform={port.transform}><Landmark
                  kind={kind}
                  count={count}
                  raised={!!view}
                  w={port.w}
                  h={port.h}
                  paint={paint}
                /></g>
                {mark && (
                  <text
                    transform={`translate(${pw / 2} ${ph / 2}) rotate(${textRotation})`}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={Math.min(markWidth * 1.35 / mark.length, markHeight * .18)}
                    fontFamily="monospace"
                    fill={kind === "shield" || kind === "spreader" ? "#25333c" : "#c5cdca"}
                  >
                    {mark}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </g>
    </g>
  );
});

export function ProductPortrait({ id, name }: { id: string; name: string }) {
  const model = boardPortrait(id);
  if (!model) return null;
  return (
    <figure className="product-portrait">
      <svg
        role="img"
        aria-label={`Simplified illustration of ${name}`}
        viewBox={`-15 -12 350 ${320 / model.aspect + 24}`}
      >
        <ProductDrawing id={id} />
      </svg>
      <figcaption>{name}</figcaption>
    </figure>
  );
}

export function MappedProductArtwork({ id, geometry }: { id: string; geometry: BoardGeometry }) {
  const model = boardPortrait(id);
  if (!model) return null;
  const h = 320 / model.aspect;
  const { x, y, w, h: height } = geometry.body;
  const rotate =
    geometry.usbEdge === "bottom" ? `translate(0 320) rotate(-90)` : `translate(${h} 0) rotate(90)`;
  const transform = geometry.kind === "edge-dual"
    ? `scale(${w / h} ${height / 320}) ${rotate}`
    : `scale(${w / 320} ${height / h})`;
  return (
    <g aria-hidden="true">
      <g transform={`translate(${x} ${y}) ${transform}`}>
        <ProductDrawing id={id} mapped textRotation={geometry.kind === "edge-dual" ? (geometry.usbEdge === "bottom" ? 90 : -90) : 0} />
      </g>
      {model.topHeader && geometry.headerZones.map(zone => (
        <rect key={zone.x} x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx={zone.rx} fill="#252d31" stroke="#8e9984" strokeWidth="2" />
      ))}
    </g>
  );
}
