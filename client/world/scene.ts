// What moves in the world: the avatar, the camera, things in orbit; one step of motion per frame.

import type { Placed } from "../../core/layout/layout";
import type { Camera } from "../../core/universe/contract";
import type { Entity } from "../../core/worldmodel/types";
import { S, t0 } from "../app/state";
import { typing } from "../app/dom";

export const avatar = { x: 0, y: 320, facing: 0, moving: false };
export const cam: Camera = { x: 0, y: 0, w: 0, h: 0, zoom: 1 };
/** What covers the world on the right (the quest rail) and at the bottom (its sheet on a phone), in CSS pixels. */
export const inset = { right: 0, bottom: 0 };
/** The part of the window the world is seen in, and its centre: the camera looks at the middle of what is free. */
export const viewW = () => Math.max(1, innerWidth - inset.right);
export const viewH = () => Math.max(1, innerHeight - inset.bottom);
export const centre = () => ({ x: viewW() / 2, y: viewH() / 2 });
/** Keys held down. */
export const keys = new Set<string>();

export function positions(): Placed[] {
  const t = (performance.now() - t0) / 1000;
  return S.lay.placed.map(p => {
    if (!p.around) return p;
    const a = p.around.angle + t * 0.05 * (p.e.kind === "automation-orphan" ? 0.3 : 1);
    return { ...p, x: p.around.x + Math.cos(a) * p.around.dist, y: p.around.y + Math.sin(a) * p.around.dist };
  });
}
export function nearest(): Placed | null {
  let f: Placed | null = null, bd = Infinity;
  for (const p of positions()) { const d = Math.hypot(p.x - avatar.x, p.y - avatar.y); if (d < p.r + 40 && d < bd) { f = p; bd = d; } }
  return f;
}

export function pulseOf(e: Entity, t: number): number {
  if (!e.periodS || e.enabled === false) return 0;
  const vis = 1.4 + Math.log10(Math.max(e.periodS, 60) / 60) * 1.4;
  const off = (parseInt(e.id.replace(/\W/g, "").slice(-6), 36) % 1000) / 1000;
  return ((t / vis) + off) % 1;
}

export function step(dt: number) {
  let dx = 0, dy = 0;
  if (!typing()) {
    if (keys.has("arrowleft") || keys.has("a") || keys.has("q")) dx--;
    if (keys.has("arrowright") || keys.has("d")) dx++;
    if (keys.has("arrowup") || keys.has("w") || keys.has("z")) dy--;
    if (keys.has("arrowdown") || keys.has("s")) dy++;
  }
  const target = S.target;
  if (!dx && !dy && target) {
    const ddx = target.x - avatar.x, ddy = target.y - avatar.y, d = Math.hypot(ddx, ddy);
    if (d < 8) S.target = null;
    else { dx = ddx / d; dy = ddy / d; }
  }
  avatar.moving = !!(dx || dy);
  if (avatar.moving) {
    const n = Math.hypot(dx, dy), speed = 360;
    avatar.x += (dx / n) * speed * dt;
    avatar.y += (dy / n) * speed * dt;
    avatar.facing = Math.atan2(dy, dx);
    const b = S.lay.bounds;
    avatar.x = Math.max(b.minX, Math.min(b.maxX, avatar.x));
    avatar.y = Math.max(S.lay.edgeY + 20, Math.min(b.maxY, avatar.y));
  }
  const w = viewW(), h = viewH();
  cam.zoom = Math.min(w / 1300, h / 850) * 0.9 * S.userZoom;
  cam.w = w / cam.zoom; cam.h = h / cam.zoom;
  cam.x += (avatar.x - cam.x) * Math.min(1, dt * 4);
  cam.y += (avatar.y - 60 - cam.y) * Math.min(1, dt * 4);
}
