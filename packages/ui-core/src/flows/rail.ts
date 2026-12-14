// The rail's size: normal (a width the person sets), wide, full screen, folded to a tab; on a narrow screen a bottom
// sheet with three heights. Pure: the element measures the viewport and gives it as an event.
//
//   size (s)             → s; full and collapsed remember the size they came from
//   width (px)           → normal at px, kept between MIN and MAX (the handle, dragged or moved by keys)
//   nudge (by)           → width + by (Left/Right 16 px, with Shift 64 px)
//   edge (min | max)     → width MIN or MAX (Home/End)
//   reset                → normal at its own default width (Enter or double click on the handle)
//   toggle               → collapsed ⇄ the size before
//   exit                 → from full: the size before (Escape)
//   layout (sheet)       → side ⇄ sheet (under 720 px)
//   cycle                → the sheet's next height: peek → half → full → peek
//   drag (on)            → dragging
import { patch, type Machine } from "../machine";

export const RAIL_SIZES = ["collapsed", "normal", "wide", "full"] as const;
export type RailSize = (typeof RAIL_SIZES)[number];
export const SHEET_DETENTS = ["peek", "half", "full"] as const;
export type SheetDetent = (typeof SHEET_DETENTS)[number];
/** Widths in CSS px: `normal` is the rail's default, `panel` the panel on demand's, `page` what the page keeps beside it. */
export const RAIL = { min: 320, max: 840, normal: 380, panel: 560, page: 360, step: 16, bigStep: 64, wideMax: 720, sheetBelow: 720, tab: 56 } as const;

export interface RailS {
  state: RailSize;
  /** The width of `normal`, in CSS px. */
  width: number;
  /** The width `reset` goes back to. */
  home: number;
  /** The size before full screen or folding. */
  prev: Exclude<RailSize, "collapsed" | "full">;
  layout: "side" | "sheet";
  sheet: SheetDetent;
  dragging: boolean;
}
export type RailE =
  | { type: "size"; size: RailSize }
  | { type: "width"; px: number }
  | { type: "nudge"; by: number }
  | { type: "edge"; to: "min" | "max" }
  | { type: "reset" }
  | { type: "toggle" }
  | { type: "exit" }
  | { type: "layout"; sheet: boolean }
  | { type: "cycle" }
  | { type: "detent"; detent: SheetDetent }
  | { type: "drag"; on: boolean };

export const clampWidth = (px: number) => Math.round(Math.min(RAIL.max, Math.max(RAIL.min, Number.isFinite(px) ? px : RAIL.normal)));
/** The width the rail takes in a viewport of `vw` px, for its state. */
export function railWidth(s: Pick<RailS, "state" | "width">, vw: number): number {
  switch (s.state) {
    case "collapsed": return RAIL.tab;
    case "wide": return Math.max(Math.min(RAIL.wideMax, Math.round(vw / 2)), s.width);
    case "full": return vw;
    default: return Math.min(s.width, Math.max(RAIL.min, vw - RAIL.page), vw);
  }
}

export const railMachine: Machine<RailS, RailE, never, { size?: RailSize; width?: number; home?: number; sheet?: boolean }> = {
  states: RAIL_SIZES,
  initial: i => ({
    state: i.size && (RAIL_SIZES as readonly string[]).includes(i.size) ? i.size : "normal",
    width: clampWidth(i.width ?? i.home ?? RAIL.normal), home: clampWidth(i.home ?? RAIL.normal), prev: "normal", layout: i.sheet ? "sheet" : "side", sheet: "half", dragging: false,
  }),
  reduce(s, e) {
    const keep = (x: RailS): Exclude<RailSize, "collapsed" | "full"> => (x.state === "wide" ? "wide" : x.state === "normal" ? "normal" : x.prev);
    switch (e.type) {
      case "size":
        if (e.size === s.state) return { s };
        return { s: patch(s, { state: e.size, prev: keep(s) }) };
      case "width": {
        const width = clampWidth(e.px);
        if (width === s.width && s.state === "normal") return { s };
        return { s: patch(s, { width, state: "normal" }) };
      }
      case "nudge": return railMachine.reduce(s, { type: "width", px: s.width + e.by });
      case "edge": return railMachine.reduce(s, { type: "width", px: e.to === "min" ? RAIL.min : RAIL.max });
      case "reset": return railMachine.reduce(s, { type: "width", px: s.home });
      case "toggle": return { s: s.state === "collapsed" ? patch(s, { state: s.prev }) : patch(s, { state: "collapsed", prev: keep(s) }) };
      case "exit": return s.state === "full" ? { s: patch(s, { state: s.prev }) } : { s };
      case "layout": {
        const layout = e.sheet ? "sheet" : "side";
        return layout === s.layout ? { s } : { s: patch(s, { layout }) };
      }
      case "cycle": return { s: patch(s, { sheet: SHEET_DETENTS[(SHEET_DETENTS.indexOf(s.sheet) + 1) % SHEET_DETENTS.length] }) };
      case "detent": return e.detent === s.sheet ? { s } : { s: patch(s, { sheet: e.detent }) };
      case "drag": return e.on === s.dragging ? { s } : { s: patch(s, { dragging: e.on }) };
    }
    return { s };
  },
};

/** What `persist` keeps: the size and the width, nothing else. */
export const railSaved = (s: RailS) => JSON.stringify({ size: s.state === "full" ? s.prev : s.state, width: s.width });
/** A saved value read back, or nothing when it is not one (a hand-edited storage never breaks the rail). */
export function railRead(raw: string | null | undefined): { size?: RailSize; width?: number } {
  if (!raw) return {};
  try {
    const v = JSON.parse(raw) as { size?: unknown; width?: unknown };
    return {
      ...(typeof v.size === "string" && (RAIL_SIZES as readonly string[]).includes(v.size) && v.size !== "full" ? { size: v.size as RailSize } : {}),
      ...(typeof v.width === "number" ? { width: clampWidth(v.width) } : {}),
    };
  } catch { return {}; }
}
