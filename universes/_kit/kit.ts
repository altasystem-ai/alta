// Small canvas helpers shared by the universe renderers. Neutral: no universe word lives here.

import type { EntityState } from "../../core/worldmodel/types";
import type { Palette } from "../../core/universe/contract";

export function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export function mix(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return "#" + ((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1);
}

export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, a = 0.6) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

/** Deterministic pseudo-random generator. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}

export function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** The colour a state reads as, in the palette of the universe. */
export function stateColor(s: EntityState, p: Palette): string {
  switch (s) {
    case "running": case "ok": return p.ok;
    case "degraded": case "error": return p.bad;
    case "incomplete": case "building": return p.warn;
    case "available": case "disabled": case "absent": case "dormant": case "archived": case "paused": return p.muted;
    default: return p.accent;
  }
}

/** True for states drawn as "not here yet" (outline, translucent). */
export const ghostly = (s: EntityState) => s === "available" || s === "disabled" || s === "absent" || s === "archived" || s === "dormant";

export function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), 0, 0, Math.PI * 2);
}

/** Points on a gentle curve from a to b (used for flows). */
export function curve(ctx: CanvasRenderingContext2D, ax: number, ay: number, bx: number, by: number, bend = 0.18) {
  const mx = (ax + bx) / 2 - (by - ay) * bend, my = (ay + by) / 2 + (bx - ax) * bend;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.quadraticCurveTo(mx, my, bx, by);
  return { mx, my };
}

export function onCurve(ax: number, ay: number, mx: number, my: number, bx: number, by: number, t: number) {
  const u = 1 - t;
  return { x: u * u * ax + 2 * u * t * mx + t * t * bx, y: u * u * ay + 2 * u * t * my + t * t * by };
}
