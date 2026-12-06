// Alta Galaxy, drawn in Alta's own design (the quest prototype and the OS galaxy view): a black sky with fine stars,
// glowing orbs in the five element colours, thin lines and quiet rings. The Daemon is the light at the centre.

import type { Camera, Draw, Renderer } from "../../core/universe/contract";
import { RING, type Placed } from "../../core/layout/layout";
import { ghostly, hash, rgba, rng } from "../_kit/kit";

const TAU = Math.PI * 2;
const GOLD = "#f0cf8a";
/** Alta's five elements: Earth (the Daemon), Wood, Fire, Metal, Water. */
const ELEMENT: Record<string, string> = { daemon: GOLD, architect: "#8fd69a", operator: "#ff8a5c", reviewer: "#dee4ee", guardian: "#6fb6ff" };

interface Star { x: number; y: number; s: number; d: number; c: number }
let stars: Star[] | null = null;
function starfield(): Star[] {
  if (stars) return stars;
  const r = rng(77);
  stars = Array.from({ length: 1100 }, () => ({ x: (r() - 0.5) * 5400, y: (r() - 0.5) * 4000, s: 0.5 + r() * 1.3, d: 0.25 + r() * 0.75, c: r() }));
  return stars;
}

/** The orb of the quest page: white heart, element colour, soft halo. */
function orb(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a = 1) {
  const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.6);
  halo.addColorStop(0, rgba(col, 0.28 * a)); halo.addColorStop(1, rgba(col, 0));
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.24, 0, x, y, r);
  g.addColorStop(0, rgba("#ffffff", a)); g.addColorStop(0.28, rgba(col, a)); g.addColorStop(0.7, rgba(col, 0.18 * a)); g.addColorStop(0.72, rgba(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}

/** A node of the constellation: dark disc with a thin ring, lit in its colour when it runs. */
function node(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, on: boolean, dashed: boolean, t: number) {
  if (on) {
    const h = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3.2);
    h.addColorStop(0, rgba(col, 0.22)); h.addColorStop(1, rgba(col, 0));
    ctx.fillStyle = h; ctx.beginPath(); ctx.arc(x, y, r * 3.2, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = on ? col : "#111111";
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = on ? "#ffffff" : dashed ? rgba(col, 0.9) : "rgba(255,255,255,0.22)";
  if (dashed) { ctx.setLineDash([3, 3]); ctx.lineDashOffset = -t * 4; }
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.setLineDash([]); ctx.lineDashOffset = 0;
}

export const renderer: Renderer = {
  background({ ctx, t }: Draw, cam: Camera) {
    const x0 = cam.x - cam.w / 2 - 50, y0 = cam.y - cam.h / 2 - 50;
    ctx.fillStyle = "#000000";
    ctx.fillRect(x0, y0, cam.w + 100, cam.h + 100);
    for (const s of starfield()) {
      const sx = s.x + cam.x * (1 - s.d) * 0.5, sy = s.y + cam.y * (1 - s.d) * 0.5;
      if (Math.abs(sx - cam.x) > cam.w / 2 + 10 || Math.abs(sy - cam.y) > cam.h / 2 + 10) continue;
      const tw = 0.5 + Math.sin(t * (0.6 + s.c * 1.8) + s.c * 50) * 0.35;
      ctx.fillStyle = rgba(s.c > 0.92 ? "#ffe9c2" : "#ffffff", tw * s.d * 0.85);
      ctx.beginPath(); ctx.arc(sx, sy, s.s * 0.6, 0, TAU); ctx.fill();
    }
    // quiet concentric rings, as around the skill constellation
    ctx.lineWidth = 1;
    for (const [r, a] of [[RING * 0.45, 0.05], [RING, 0.08], [RING * 1.75, 0.05], [RING * 2.5, 0.035]] as const) {
      ctx.strokeStyle = `rgba(255,255,255,${a})`;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
    }
  },

  link({ ctx, t }, a, b, kind) {
    if (kind === "cycle") return;
    const col = ELEMENT[a.e.role ?? ""] ?? ELEMENT[b.e.role ?? ""] ?? "#ffffff";
    const live = !ghostly(a.e.state) && !ghostly(b.e.state);
    ctx.strokeStyle = live ? rgba(col, 0.35) : "rgba(255,255,255,0.08)";
    ctx.lineWidth = live ? 1.3 : 1;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    if (live && kind === "flow") {
      const k = (t * 0.18 + (hash(a.e.id + b.e.id) % 100) / 100) % 1;
      const px = a.x + (b.x - a.x) * k, py = a.y + (b.y - a.y) * k;
      ctx.fillStyle = rgba(col, 0.9); ctx.beginPath(); ctx.arc(px, py, 2.2, 0, TAU); ctx.fill();
    }
  },

  entity({ ctx, t, palette: p }, pl: Placed, focus, pulse) {
    const e = pl.e, x = pl.x, y = pl.y;
    switch (e.kind) {
      case "core": {
        const breathe = 1 + Math.sin(t * 0.8) * 0.04;
        const big = ctx.createRadialGradient(x, y, 0, x, y, 240 * breathe);
        big.addColorStop(0, rgba(GOLD, 0.35)); big.addColorStop(0.35, rgba(GOLD, 0.1)); big.addColorStop(1, rgba(GOLD, 0));
        ctx.fillStyle = big; ctx.beginPath(); ctx.arc(x, y, 240 * breathe, 0, TAU); ctx.fill();
        const g = ctx.createRadialGradient(x, y, 0, x, y, 54);
        g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, "#fff6dc"); g.addColorStop(0.6, rgba(GOLD, 0.85)); g.addColorStop(1, rgba(GOLD, 0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 54, 0, TAU); ctx.fill();
        ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 14, 0, TAU); ctx.fill();
        if (focus) { ctx.strokeStyle = rgba(GOLD, 0.7); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(x, y, 74, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
        break;
      }
      case "agent": {
        const col = ELEMENT[e.role ?? ""] ?? GOLD;
        orb(ctx, x, y, focus ? 36 : 32, col, ghostly(e.state) ? 0.45 : 1);
        if (focus) { ctx.strokeStyle = rgba(col, 0.7); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 44, 0, TAU); ctx.stroke(); }
        break;
      }
      case "module":
      case "proposed": {
        const on = e.state === "running";
        const col = e.state === "degraded" || e.state === "incomplete" ? p.bad : ELEMENT[e.role ?? ""] ?? GOLD;
        node(ctx, x, y, focus ? 12 : 10, col, on, e.kind === "proposed" || e.state === "building", t);
        if (e.state === "degraded" || e.state === "incomplete") {
          ctx.strokeStyle = rgba(p.bad, 0.8); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(x, y, 17, t, t + Math.PI * 1.1); ctx.stroke();
        }
        break;
      }
      case "automation":
      case "automation-orphan": {
        const off = e.enabled === false;
        const col = e.state === "error" ? p.bad : e.kind === "automation-orphan" ? p.muted : ELEMENT[e.role ?? ""] ?? "#ffffff";
        const flash = Math.pow(Math.max(0, Math.cos(pulse * TAU)), 18);
        if (!off && flash > 0.02) { ctx.strokeStyle = rgba(col, flash * 0.6); ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, 4 + (1 - flash) * 16, 0, TAU); ctx.stroke(); }
        ctx.fillStyle = off ? rgba(col, 0.3) : rgba(col, 0.75 + flash * 0.25);
        ctx.beginPath(); ctx.arc(x, y, focus ? 4.5 : 3, 0, TAU); ctx.fill();
        break;
      }
      case "device":
      case "account":
      case "interface": {
        const on = !ghostly(e.state);
        node(ctx, x, y - 30, focus ? 9 : 7, "#dee4ee", on && e.state === "running", !on, t);
        break;
      }
      case "market": {
        ctx.strokeStyle = rgba(GOLD, 0.35); ctx.lineWidth = 1; ctx.setLineDash([2, 6]);
        ctx.beginPath(); ctx.arc(x, y, 56, t * 0.05, t * 0.05 + TAU); ctx.stroke(); ctx.setLineDash([]);
        node(ctx, x, y, focus ? 14 : 12, GOLD, false, true, t);
        break;
      }
      case "peer": {
        orb(ctx, x, y, 18, p.muted, 0.4);
        break;
      }
    }
  },

  avatar({ ctx, t }, x, y, facing, moving) {
    // a small bright light: the Daemon's eye travelling its own sky, with a fading trail when it moves
    if (moving) {
      for (let i = 1; i <= 8; i++) {
        ctx.fillStyle = rgba(GOLD, 0.35 * (1 - i / 9));
        ctx.beginPath(); ctx.arc(x - Math.cos(facing) * i * 7, y - Math.sin(facing) * i * 7, 6 - i * 0.5, 0, TAU); ctx.fill();
      }
    }
    orb(ctx, x, y, 16 + Math.sin(t * 3) * 1, GOLD);
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(x, y, 4, 0, TAU); ctx.fill();
  },
};
