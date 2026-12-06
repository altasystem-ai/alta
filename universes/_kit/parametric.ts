// The parametric renderer (lot W): one renderer that draws any universe pack (alta.universe/0.1) from its art
// direction (alta.art/0.1, core/universe/pack.ts). A pack never holds code: it chooses shapes, sizes, fills, a
// ground, particles, link styles and light; this file draws them. Every EntityKind and every EntityState is drawn
// (tests/pack.test.ts draws them all). Neutral: no universe word lives here.

import type { Camera, Draw, Palette, Renderer } from "../../core/universe/contract";
import type { ArtDirection, Fill, Glyph } from "../../core/universe/pack";
import type { Layout, Placed } from "../../core/layout/layout";
import type { EntityKind, EntityState } from "../../core/worldmodel/types";
import { ghostly, hash, mix, rgba, rng, stateColor } from "./kit";

const TAU = Math.PI * 2;
type Ctx = CanvasRenderingContext2D;

/** A fill of the pack as a colour: a palette key, or a #rrggbb kept as it is. */
export function resolveFill(f: Fill | undefined, p: Palette, dflt: keyof Palette = "accent"): string {
  if (typeof f === "string" && /^#[0-9a-fA-F]{6}$/.test(f)) return f;
  const v = f ? (p as Record<string, string>)[f] : undefined;
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : p[dflt] ?? "#888888";
}

/** How a state changes a glyph: alpha, outline only, a mark, a colour of its own. */
export function stateLook(s: EntityState): { alpha: number; ghost: boolean; mark: "none" | "bad" | "warn" | "pause" | "build"; tint: boolean } {
  switch (s) {
    case "error": case "degraded": return { alpha: 1, ghost: false, mark: "bad", tint: true };
    case "incomplete": return { alpha: 0.9, ghost: false, mark: "warn", tint: true };
    case "building": return { alpha: 0.8, ghost: false, mark: "build", tint: false };
    case "paused": return { alpha: 0.6, ghost: false, mark: "pause", tint: false };
    case "available": case "disabled": case "absent": case "archived": case "dormant": return { alpha: 0.4, ghost: true, mark: "none", tint: false };
    case "unknown": case "declared": return { alpha: 0.7, ghost: false, mark: "none", tint: false };
    default: return { alpha: 1, ghost: false, mark: "none", tint: false };
  }
}

function poly(ctx: Ctx, x: number, y: number, r: number, n: number, rot: number, inner = 1) {
  ctx.beginPath();
  const pts = inner === 1 ? n : n * 2;
  for (let i = 0; i < pts; i++) {
    const a = rot - Math.PI / 2 + (i * TAU) / pts, rr = inner === 1 || i % 2 === 0 ? r : r * inner;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
  }
  ctx.closePath();
}

/** The path of one shape, centred on (x, y), radius r. Returns true when the shape is drawn as a stroke only. */
function shapePath(ctx: Ctx, g: Glyph, x: number, y: number, r: number, t: number, seed: number): boolean {
  const rot = (g.spin ?? 0) * t;
  const wob = g.wobble ?? 0;
  switch (g.shape) {
    case "orb": ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); return false;
    case "ring": ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); return true;
    case "poly": poly(ctx, x, y, r, g.sides ?? 6, rot); return false;
    case "star": poly(ctx, x, y, r, g.sides ?? 5, rot, 0.48); return false;
    case "crystal": poly(ctx, x, y, r, 4, rot, 1); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); return false;
    case "spire": {
      ctx.beginPath(); ctx.moveTo(x, y - r * 1.4); ctx.lineTo(x + r * 0.5, y + r * 0.6); ctx.lineTo(x - r * 0.5, y + r * 0.6); ctx.closePath(); return false;
    }
    case "shell": {
      ctx.beginPath(); ctx.arc(x, y + r * 0.3, r, Math.PI, 0); ctx.quadraticCurveTo(x, y + r * 1.1, x - r, y + r * 0.3); ctx.closePath(); return false;
    }
    case "leaf": {
      ctx.beginPath(); ctx.moveTo(x, y - r);
      ctx.quadraticCurveTo(x + r * 0.9, y, x, y + r); ctx.quadraticCurveTo(x - r * 0.9, y, x, y - r); ctx.closePath(); return false;
    }
    case "flame": {
      const f = 1 + Math.sin(t * 6 + seed) * 0.08 * (1 + wob);
      ctx.beginPath(); ctx.moveTo(x, y - r * 1.3 * f);
      ctx.bezierCurveTo(x + r * 0.9, y - r * 0.2, x + r * 0.8, y + r, x, y + r);
      ctx.bezierCurveTo(x - r * 0.8, y + r, x - r * 0.9, y - r * 0.2, x, y - r * 1.3 * f); ctx.closePath(); return false;
    }
    case "drop": {
      ctx.beginPath(); ctx.moveTo(x, y - r * 1.3);
      ctx.bezierCurveTo(x + r, y - r * 0.2, x + r, y + r, x, y + r);
      ctx.bezierCurveTo(x - r, y + r, x - r, y - r * 0.2, x, y - r * 1.3); ctx.closePath(); return false;
    }
    case "gear": poly(ctx, x, y, r, (g.sides ?? 8), rot, 0.72); return false;
    case "blob": default: {
      ctx.beginPath();
      const n = 10;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * TAU, rr = r * (1 + Math.sin(a * 3 + t * (0.5 + wob) + seed) * 0.12 * (0.3 + Math.abs(wob)));
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); return false;
    }
  }
}

/** Draws one glyph (and its layers) at (x, y). `scale` multiplies its size; `alpha` and `ghost` come from the state. */
export function drawGlyph(ctx: Ctx, g: Glyph, x: number, y: number, p: Palette, t: number, o: { scale?: number; alpha?: number; ghost?: boolean; tint?: string; seed?: number } = {}) {
  const r = Math.max(2, (g.size / 2) * (o.scale ?? 1));
  const a = o.alpha ?? 1, seed = o.seed ?? 0;
  const fill = o.tint ? mix(resolveFill(g.fill, p), o.tint, 0.55) : resolveFill(g.fill, p);
  const stroke = g.stroke ? resolveFill(g.stroke, p) : undefined;
  const glow = g.glow ?? 0;
  ctx.save();
  if (glow > 0 && !o.ghost) {
    const h = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * (1.6 + glow * 1.6));
    h.addColorStop(0, rgba(fill, 0.35 * glow * a)); h.addColorStop(1, rgba(fill, 0));
    ctx.fillStyle = h; ctx.beginPath(); ctx.arc(x, y, r * (1.6 + glow * 1.6), 0, TAU); ctx.fill();
  }
  const bob = (g.wobble ?? 0) * Math.sin(t * 2 + seed) * r * 0.08;
  const strokeOnly = shapePath(ctx, g, x, y + bob, r, t, seed);
  if (o.ghost) {
    ctx.setLineDash([4, 4]); ctx.lineDashOffset = -t * 6;
    ctx.strokeStyle = rgba(fill, 0.75 * a); ctx.lineWidth = 1.5; ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
  } else if (strokeOnly) {
    ctx.strokeStyle = rgba(fill, a); ctx.lineWidth = Math.max(1.5, r * 0.18); ctx.stroke();
  } else {
    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r * 1.2);
    grad.addColorStop(0, rgba(mix(fill, "#ffffff", 0.35), a)); grad.addColorStop(1, rgba(fill, a));
    ctx.fillStyle = grad; ctx.fill();
    if (stroke) { ctx.strokeStyle = rgba(stroke, a); ctx.lineWidth = 1.4; ctx.stroke(); }
  }
  for (const l of g.layers ?? []) drawGlyph(ctx, { ...l, layers: undefined }, x, y + bob, p, t, { ...o, scale: o.scale, seed: seed + 1, tint: undefined });
  ctx.restore();
}

/** The mark a state adds next to a glyph (error, warning, pause, building). */
function stateMark(ctx: Ctx, mark: ReturnType<typeof stateLook>["mark"], x: number, y: number, r: number, p: Palette, t: number) {
  if (mark === "none") return;
  ctx.save();
  if (mark === "bad" || mark === "warn") {
    const c = mark === "bad" ? p.bad : p.warn;
    ctx.strokeStyle = rgba(c, 0.85); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r + 6, t * 1.5, t * 1.5 + Math.PI * 1.2); ctx.stroke();
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + r * 0.8, y - r * 0.8, 4, 0, TAU); ctx.fill();
  } else if (mark === "pause") {
    ctx.fillStyle = rgba(p.muted, 0.9);
    ctx.fillRect(x + r * 0.6, y - r - 4, 2.5, 8); ctx.fillRect(x + r * 0.6 + 4.5, y - r - 4, 2.5, 8);
  } else if (mark === "build") {
    ctx.strokeStyle = rgba(p.warn, 0.8); ctx.lineWidth = 1.5; ctx.setLineDash([2, 3]); ctx.lineDashOffset = -t * 8;
    ctx.beginPath(); ctx.arc(x, y, r + 5, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
}

interface Mote { x: number; y: number; s: number; d: number; c: number }

/** The renderer of an art direction. One per pack (it keeps its particles). */
export function parametricRenderer(art: ArtDirection): Renderer {
  let motes: Mote[] | null = null;
  const pt = art.ground.particles;
  const field = () => {
    if (motes) return motes;
    const r = rng(hash(JSON.stringify(art.ground)));
    motes = Array.from({ length: Math.min(1500, pt?.count ?? 0) }, () => ({ x: (r() - 0.5) * 5400, y: (r() - 0.5) * 4000, s: 0.6 + r() * 1.4, d: 0.3 + r() * 0.7, c: r() }));
    return motes;
  };
  const glyphOf = (kind: EntityKind, role?: string): Glyph => {
    if (kind === "core") return art.core;
    if (kind === "agent") return (art.agents as Record<string, Glyph>)[role ?? ""] ?? art.core;
    return (art.kinds as Record<string, Glyph>)[kind] ?? art.core;
  };

  const renderer: Renderer = {
    background({ ctx, t, palette: p }: Draw, cam: Camera) {
      const x0 = cam.x - cam.w / 2 - 60, y0 = cam.y - cam.h / 2 - 60, w = cam.w + 120, h = cam.h + 120;
      const cols = art.ground.colors.map(c => resolveFill(c, p, "bg"));
      switch (art.ground.style) {
        case "void": ctx.fillStyle = cols[0]; ctx.fillRect(x0, y0, w, h); break;
        case "gradient": {
          const g = ctx.createLinearGradient(0, y0, 0, y0 + h);
          cols.forEach((c, i) => g.addColorStop(cols.length === 1 ? 0 : i / (cols.length - 1), c));
          ctx.fillStyle = g; ctx.fillRect(x0, y0, w, h); break;
        }
        case "bands": {
          ctx.fillStyle = cols[0]; ctx.fillRect(x0, y0, w, h);
          const band = 260;
          for (let y = Math.floor(y0 / band) * band; y < y0 + h; y += band) {
            const i = Math.abs(Math.round(y / band)) % cols.length;
            ctx.fillStyle = rgba(cols[i], 0.55);
            ctx.beginPath(); ctx.moveTo(x0, y);
            for (let x = x0; x <= x0 + w; x += 60) ctx.lineTo(x, y + Math.sin(x / 300 + t * 0.2 + i) * 18);
            ctx.lineTo(x0 + w, y + band * 0.5); ctx.lineTo(x0, y + band * 0.5); ctx.closePath(); ctx.fill();
          }
          break;
        }
        case "grid": {
          ctx.fillStyle = cols[0]; ctx.fillRect(x0, y0, w, h);
          ctx.strokeStyle = rgba(cols[1] ?? p.line, 0.35); ctx.lineWidth = 1;
          const s = 120;
          ctx.beginPath();
          for (let x = Math.floor(x0 / s) * s; x < x0 + w; x += s) { ctx.moveTo(x, y0); ctx.lineTo(x, y0 + h); }
          for (let y = Math.floor(y0 / s) * s; y < y0 + h; y += s) { ctx.moveTo(x0, y); ctx.lineTo(x0 + w, y); }
          ctx.stroke(); break;
        }
        case "noise": {
          ctx.fillStyle = cols[0]; ctx.fillRect(x0, y0, w, h);
          const s = 160;
          for (let x = Math.floor(x0 / s) * s; x < x0 + w; x += s) for (let y = Math.floor(y0 / s) * s; y < y0 + h; y += s) {
            const k = hash(`${x},${y}`) % 1000 / 1000;
            ctx.fillStyle = rgba(cols[1 + (hash(`${y},${x}`) % Math.max(1, cols.length - 1))] ?? cols[0], 0.12 + k * 0.2);
            ctx.beginPath(); ctx.arc(x + k * s, y + (1 - k) * s, s * (0.4 + k * 0.5), 0, TAU); ctx.fill();
          }
          break;
        }
      }
      if (pt && pt.count > 0) {
        const col = cols[cols.length - 1] === cols[0] ? p.ink : mix(p.ink, cols[cols.length - 1], 0.3);
        for (const m of field()) {
          const sx = m.x + ((t * pt.drift[0] * m.d * 4) % 5400), sy = m.y + ((t * pt.drift[1] * m.d * 4) % 4000);
          const wx = ((sx - cam.x + 2700) % 5400 + 5400) % 5400 - 2700 + cam.x, wy = ((sy - cam.y + 2000) % 4000 + 4000) % 4000 - 2000 + cam.y;
          if (Math.abs(wx - cam.x) > cam.w / 2 + 10 || Math.abs(wy - cam.y) > cam.h / 2 + 10) continue;
          const tw = pt.twinkle ? 0.5 + Math.sin(t * (0.6 + m.c * 1.8) + m.c * 40) * 0.4 : 0.7;
          ctx.fillStyle = rgba(col, tw * m.d * 0.8); ctx.strokeStyle = ctx.fillStyle;
          switch (pt.shape) {
            case "streak": ctx.lineWidth = m.s * 0.6; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - pt.drift[0] * 2 - 4, wy - pt.drift[1] * 2); ctx.stroke(); break;
            case "flake": ctx.lineWidth = 0.8; ctx.beginPath(); for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3; ctx.moveTo(wx - Math.cos(a) * m.s * 2, wy - Math.sin(a) * m.s * 2); ctx.lineTo(wx + Math.cos(a) * m.s * 2, wy + Math.sin(a) * m.s * 2); } ctx.stroke(); break;
            case "bubble": ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(wx, wy, m.s * 2, 0, TAU); ctx.stroke(); break;
            case "leaf": ctx.beginPath(); ctx.ellipse(wx, wy, m.s * 2.2, m.s, t * m.c, 0, TAU); ctx.fill(); break;
            case "ember": ctx.fillStyle = rgba(p.warn, tw * m.d); ctx.beginPath(); ctx.arc(wx, wy, m.s * 0.9, 0, TAU); ctx.fill(); break;
            default: ctx.beginPath(); ctx.arc(wx, wy, m.s * 0.7, 0, TAU); ctx.fill();
          }
        }
      }
    },

    link({ ctx, t, palette: p }, a: Placed, b: Placed, kind) {
      const st = art.links[kind];
      if (!st) return;
      const col = resolveFill(st.color, p, "line");
      const live = !ghostly(a.e.state) && !ghostly(b.e.state);
      ctx.save();
      ctx.strokeStyle = rgba(col, live ? 0.6 : 0.2); ctx.lineWidth = st.width;
      ctx.beginPath();
      if (st.style === "wave") {
        const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, n = Math.max(2, Math.floor(len / 12));
        for (let i = 0; i <= n; i++) {
          const k = i / n, o = Math.sin(k * len / 22 + t * 2) * 4;
          const x = a.x + dx * k + nx * o, y = a.y + dy * k + ny * o;
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
      } else {
        if (st.style === "dash") { ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 10; }
        if (st.style === "dots") { ctx.setLineDash([1.5, 7]); ctx.lineCap = "round"; ctx.lineDashOffset = -t * 6; }
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      }
      ctx.stroke(); ctx.setLineDash([]);
      if (live && kind === "flow") {
        const k = (t * 0.2 + (hash(a.e.id + b.e.id) % 100) / 100) % 1;
        ctx.fillStyle = rgba(col, 0.95); ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, st.width + 1.2, 0, TAU); ctx.fill();
      }
      ctx.restore();
    },

    entity({ ctx, t, palette: p }, pl: Placed, focus: boolean, pulse: number) {
      const e = pl.e;
      const g = glyphOf(e.kind, e.role);
      const look = stateLook(e.state);
      const seed = hash(e.id) % 97;
      const isAuto = e.kind === "automation" || e.kind === "automation-orphan";
      const off = e.enabled === false;
      let scale = focus ? 1.15 : 1;
      if (e.kind === "core") scale *= 1 + Math.sin(t * 0.8) * 0.04;
      if (isAuto && !off) {
        const flash = Math.pow(Math.max(0, Math.cos(pulse * TAU)), 18);
        if (flash > 0.02) {
          ctx.strokeStyle = rgba(resolveFill(g.fill, p), flash * 0.6); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(pl.x, pl.y, g.size / 2 + (1 - flash) * 18, 0, TAU); ctx.stroke();
        }
      }
      drawGlyph(ctx, g, pl.x, pl.y, p, t, { scale, alpha: off ? 0.35 : look.alpha, ghost: look.ghost, tint: look.tint ? stateColor(e.state, p) : undefined, seed });
      stateMark(ctx, look.mark, pl.x, pl.y, (g.size / 2) * scale, p, t);
      if (focus) {
        ctx.save(); ctx.strokeStyle = rgba(p.accent, 0.7); ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
        ctx.beginPath(); ctx.arc(pl.x, pl.y, (g.size / 2) * scale + 12, 0, TAU); ctx.stroke(); ctx.restore();
      }
    },

    avatar({ ctx, t, palette: p }, x, y, facing, moving) {
      const col = resolveFill(art.avatar.fill, p, "ink");
      if (moving) for (let i = 1; i <= 6; i++) {
        ctx.fillStyle = rgba(col, 0.3 * (1 - i / 7));
        ctx.beginPath(); ctx.arc(x - Math.cos(facing) * i * 7, y - Math.sin(facing) * i * 7, Math.max(1, art.avatar.size / 3 - i), 0, TAU); ctx.fill();
      }
      drawGlyph(ctx, art.avatar, x, y - 6 + (moving ? Math.sin(t * 12) * 1.5 : 0), p, t, { seed: 7 });
    },

    foreground({ ctx, palette: p }: Draw, cam: Camera, _lay: Layout) {
      const fog = art.light?.fog ?? 0, vig = art.light?.vignette ?? 0;
      if (fog > 0) { ctx.fillStyle = rgba(p.bg2, fog * 0.25); ctx.fillRect(cam.x - cam.w / 2, cam.y - cam.h / 2, cam.w, cam.h); }
      if (vig > 0) {
        const r = Math.max(cam.w, cam.h) * 0.75;
        const g = ctx.createRadialGradient(cam.x, cam.y, r * 0.45, cam.x, cam.y, r);
        g.addColorStop(0, rgba(p.bg, 0)); g.addColorStop(1, rgba(p.bg, vig * 0.85));
        ctx.fillStyle = g; ctx.fillRect(cam.x - cam.w / 2, cam.y - cam.h / 2, cam.w, cam.h);
      }
    },
  };
  return renderer;
}
