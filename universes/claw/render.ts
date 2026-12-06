// Alta World: the ocean. The system is a reef; the surface above is the real world.

import type { Camera, Draw, Renderer } from "../../core/universe/contract";
import type { Placed } from "../../core/layout/layout";
import { curve, ellipse, ghostly, glow, hash, mix, onCurve, rgba, rng, stateColor } from "../_kit/kit";

const TAU = Math.PI * 2;

interface Deco { x: number; y: number; s: number; k: number; c: number }
let decoCache: { key: string; kelp: Deco[]; rocks: Deco[]; sand: Deco[]; snow: Deco[] } | null = null;
function decos(b: { minX: number; minY: number; maxX: number; maxY: number }, edgeY: number) {
  const key = `${b.minX}:${b.maxX}:${edgeY}`;
  if (decoCache?.key === key) return decoCache;
  const r = rng(424242), W = b.maxX - b.minX + 800, H = b.maxY - edgeY + 400;
  const at = () => ({ x: b.minX - 400 + r() * W, y: edgeY + 140 + r() * H, s: 0.6 + r() * 0.9, k: r(), c: r() });
  decoCache = {
    key,
    kelp: Array.from({ length: 70 }, at),
    rocks: Array.from({ length: 45 }, at),
    sand: Array.from({ length: 60 }, at),
    snow: Array.from({ length: 160 }, () => ({ x: b.minX - 400 + r() * W, y: b.minY - 400 + r() * (b.maxY - b.minY + 800), s: 0.5 + r() * 1.5, k: r(), c: r() })),
  };
  return decoCache;
}

function kelp(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, ph: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 5 * s;
  ctx.lineCap = "round";
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    ctx.moveTo(x + k * 7 * s, y);
    const h = (70 + k * 24) * s;
    for (let i = 1; i <= 8; i++) {
      const yy = y - (h * i) / 8;
      const sway = Math.sin(t * 1.2 + ph * 6 + i * 0.6 + k) * (i * 2.2) * s;
      ctx.lineTo(x + k * 7 * s + sway, yy);
    }
    ctx.stroke();
  }
}

function coral(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number, color: string, scale: number, t: number, dashed: boolean) {
  const r = rng(seed);
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  if (dashed) ctx.setLineDash([6, 6]);
  const branch = (bx: number, by: number, ang: number, len: number, w: number, depth: number) => {
    const sway = Math.sin(t * 0.8 + depth + seed) * 0.03;
    const ex = bx + Math.cos(ang + sway) * len, ey = by + Math.sin(ang + sway) * len;
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
    if (depth > 0) {
      const n = 2 + (r() > 0.6 ? 1 : 0);
      for (let i = 0; i < n; i++) branch(ex, ey, ang + (r() - 0.5) * 1.3, len * (0.62 + r() * 0.2), w * 0.7, depth - 1);
    } else if (!dashed) {
      ctx.fillStyle = mix(color, "#ffffff", 0.35);
      ctx.beginPath(); ctx.arc(ex, ey, w * 0.9, 0, TAU); ctx.fill();
    }
  };
  for (let i = 0; i < 4; i++) branch(x + (i - 1.5) * 12 * scale, y, -Math.PI / 2 + (i - 1.5) * 0.35, 34 * scale, 9 * scale, 3);
  ctx.setLineDash([]);
}

function jelly(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, color: string, pulse: number, t: number, alpha: number) {
  const squeeze = 1 - Math.pow(Math.sin(pulse * Math.PI), 6) * 0.35;
  glow(ctx, x, y, 34 * s, color, 0.35 * alpha * (0.5 + (1 - squeeze) * 2));
  ctx.fillStyle = rgba(color, 0.55 * alpha);
  ctx.beginPath();
  ctx.ellipse(x, y, 16 * s / squeeze * 0.9, 12 * s * squeeze, 0, Math.PI, TAU);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(color, 0.7 * alpha);
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 5; i++) {
    const tx = x + (i - 2) * 5.5 * s;
    ctx.beginPath(); ctx.moveTo(tx, y);
    for (let k = 1; k <= 5; k++) ctx.lineTo(tx + Math.sin(t * 3 + i + k * 0.9) * 2.5 * s, y + k * 6 * s * (0.8 + squeeze * 0.4));
    ctx.stroke();
  }
}

function creature(ctx: CanvasRenderingContext2D, kind: string, x: number, y: number, t: number, color: string, focus: boolean) {
  const bob = Math.sin(t * 1.6 + x) * 4;
  y += bob;
  glow(ctx, x, y, 70, color, focus ? 0.45 : 0.22);
  ctx.save();
  ctx.translate(x, y);
  switch (kind) {
    case "seadragon": {
      ctx.strokeStyle = color; ctx.fillStyle = mix(color, "#0b2a1a", 0.2); ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(-34, 10);
      ctx.bezierCurveTo(-18, -24, 10, 24, 26, -12); ctx.stroke();
      ctx.beginPath(); ctx.arc(28, -16, 8, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(34, -18); ctx.lineTo(48, -20); ctx.lineWidth = 3; ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const fx = -30 + i * 10, fy = Math.sin(i) * 8;
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(Math.sin(t * 2 + i) * 0.4 - 0.6);
        ctx.fillStyle = rgba(color, 0.8); ctx.beginPath(); ctx.ellipse(0, -12, 4, 11, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = "#08161c"; ctx.beginPath(); ctx.arc(30, -18, 2, 0, TAU); ctx.fill();
      break;
    }
    case "shrimp": {
      ctx.fillStyle = color;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(-22 + i * 9, Math.sin(i * 0.7) * 4, 8, 10 - i * 0.6, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = mix(color, "#ffffff", 0.25);
      const snap = Math.max(0, Math.sin(t * 2.2)) > 0.97 ? 1 : 0;
      ctx.beginPath(); ctx.ellipse(26, -6, 14, 9, -0.3, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(36, -14 + snap * 4, 9, 5, -0.6, 0, TAU); ctx.fill();
      if (snap) { glow(ctx, 44, -12, 26, "#fff3b0", 0.9); }
      ctx.strokeStyle = color; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(18, -10); ctx.quadraticCurveTo(40, -46, 62, -30); ctx.stroke();
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(16, -8, 2.4, 0, TAU); ctx.fill();
      break;
    }
    case "hermit": {
      ctx.fillStyle = mix(color, "#3a3a3a", 0.3);
      ctx.beginPath(); ctx.arc(-6, -6, 24, 0, TAU); ctx.fill();
      ctx.strokeStyle = mix(color, "#ffffff", 0.4); ctx.lineWidth = 3;
      ctx.beginPath();
      for (let a = 0; a < 10; a += 0.2) { const rr = 2 + a * 2.1; ctx.lineTo(-6 + Math.cos(a) * rr, -6 + Math.sin(a) * rr); }
      ctx.stroke();
      ctx.fillStyle = "#e07a52";
      ctx.beginPath(); ctx.ellipse(18, 10, 12, 8, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(30, 4, 7, 5, -0.4, 0, TAU); ctx.fill();
      ctx.strokeStyle = "#e07a52"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(20, 2); ctx.lineTo(24, -12); ctx.moveTo(14, 2); ctx.lineTo(14, -12); ctx.stroke();
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(24, -13, 2.5, 0, TAU); ctx.arc(14, -13, 2.5, 0, TAU); ctx.fill();
      break;
    }
    case "tortoise": {
      const fl = Math.sin(t * 1.4) * 0.4;
      ctx.fillStyle = mix(color, "#9ad1c0", 0.3);
      for (const [fx, fy, s] of [[-26, -20, 1], [26, -20, -1], [-24, 20, 1], [24, 20, -1]] as const) {
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(s * fl + (fy < 0 ? -0.5 : 0.5) * s); ctx.beginPath(); ctx.ellipse(0, 0, 18, 7, 0, 0, TAU); ctx.fill(); ctx.restore();
      }
      ctx.beginPath(); ctx.ellipse(36, 0, 11, 9, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = mix(color, "#1d3b33", 0.35);
      ctx.beginPath(); ctx.ellipse(0, 0, 32, 26, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = rgba("#d8f3ea", 0.5); ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 30, Math.sin(a) * 24); ctx.stroke(); }
      ellipse(ctx, 0, 0, 13, 10); ctx.stroke();
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(41, -3, 2.2, 0, TAU); ctx.fill();
      break;
    }
  }
  ctx.restore();
}

function crab(ctx: CanvasRenderingContext2D, x: number, y: number, facing: number, moving: boolean, t: number, color: string, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(Math.cos(facing) < 0 ? -0.05 : 0.05);
  const step = moving ? Math.sin(t * 16) : 0;
  ctx.strokeStyle = mix(color, "#000000", 0.25); ctx.lineWidth = 3; ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const lx = s * (12 + i * 5), ly = 4 + i * 3, k = (i % 2 ? step : -step) * 4;
    ctx.beginPath(); ctx.moveTo(lx * 0.6, ly - 2); ctx.lineTo(lx + s * 8, ly + 4 + k); ctx.lineTo(lx + s * 12, ly + 12 + k); ctx.stroke();
  }
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, 20, 14, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(color, "#ffffff", 0.25);
  ctx.beginPath(); ctx.ellipse(-4, -4, 10, 5, -0.2, 0, TAU); ctx.fill();
  for (const s of [-1, 1]) {
    const open = Math.max(0, Math.sin(t * 3 + s)) * 0.35;
    ctx.strokeStyle = color; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(s * 14, -6); ctx.lineTo(s * 22, -18); ctx.stroke();
    ctx.fillStyle = color;
    ctx.save(); ctx.translate(s * 24, -22);
    ctx.rotate(s * -open); ctx.beginPath(); ctx.ellipse(0, -4, 6, 9, s * 0.3, 0, TAU); ctx.fill();
    ctx.rotate(s * open * 2); ctx.beginPath(); ctx.ellipse(s * 4, -2, 3.5, 7, s * 0.6, 0, TAU); ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-5, -12); ctx.lineTo(-7, -20); ctx.moveTo(5, -12); ctx.lineTo(7, -20); ctx.stroke();
  ctx.fillStyle = "#101418"; ctx.beginPath(); ctx.arc(-7, -21, 3, 0, TAU); ctx.arc(7, -21, 3, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(-6, -22, 1, 0, TAU); ctx.arc(8, -22, 1, 0, TAU); ctx.fill();
  ctx.restore();
}

export const renderer: Renderer = {
  background({ ctx, t, palette: p }: Draw, cam: Camera, layout) {
    const b = layout.bounds, edgeY = layout.edgeY;
    const x0 = cam.x - cam.w / 2 - 50, x1 = cam.x + cam.w / 2 + 50, y0 = cam.y - cam.h / 2 - 50, y1 = cam.y + cam.h / 2 + 50;
    const g = ctx.createLinearGradient(0, edgeY - 300, 0, b.maxY + 300);
    g.addColorStop(0, "#2a9fc0");
    g.addColorStop(0.12, "#0f6688");
    g.addColorStop(0.45, p.bg2);
    g.addColorStop(1, p.bg);
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    // sky above the surface
    if (y0 < edgeY - 120) {
      const sky = ctx.createLinearGradient(0, edgeY - 700, 0, edgeY - 120);
      sky.addColorStop(0, "#9fd8ef"); sky.addColorStop(1, "#d9f2fa");
      ctx.fillStyle = sky; ctx.fillRect(x0, y0, x1 - x0, edgeY - 120 - y0);
    }
    // the surface line, waving
    ctx.fillStyle = "#4fc0dd";
    ctx.beginPath(); ctx.moveTo(x0, edgeY - 120);
    for (let x = x0; x <= x1; x += 20) ctx.lineTo(x, edgeY - 120 + Math.sin(x * 0.012 + t * 1.5) * 8 + Math.sin(x * 0.031 - t) * 4);
    ctx.lineTo(x1, edgeY - 60); ctx.lineTo(x0, edgeY - 60); ctx.closePath(); ctx.fill();
    // caustic light near the top
    ctx.strokeStyle = rgba("#bff3ff", 0.07); ctx.lineWidth = 3;
    for (let k = 0; k < 14; k++) {
      ctx.beginPath();
      const yy = edgeY - 40 + k * 46;
      for (let x = x0; x <= x1; x += 30) ctx.lineTo(x, yy + Math.sin(x * 0.02 + t * 0.9 + k) * 14);
      ctx.stroke();
    }
    // sand floor
    const D = decos(b, edgeY);
    for (const s of D.sand) { ctx.fillStyle = rgba("#d9c48f", 0.05 + s.c * 0.05); ellipse(ctx, s.x, s.y, 120 * s.s, 40 * s.s); ctx.fill(); }
    for (const r of D.rocks) { ctx.fillStyle = mix(p.bg, "#3d5560", 0.4 + r.c * 0.2); ellipse(ctx, r.x, r.y, 24 * r.s, 15 * r.s); ctx.fill(); }
    for (const k of D.kelp) kelp(ctx, k.x, k.y, k.s, t, k.k, mix("#1f7a4a", "#4fae5c", k.c) + "");
  },

  link({ ctx, t, palette: p }, a, b, kind) {
    if (kind === "cycle") {
      ctx.strokeStyle = rgba(p.ink, 0.12); ctx.lineWidth = 2; ctx.setLineDash([3, 10]);
      ctx.beginPath(); ctx.arc(0, 0, Math.hypot(a.x, a.y), Math.atan2(a.y, a.x), Math.atan2(b.y, b.x) + (Math.atan2(b.y, b.x) < Math.atan2(a.y, a.x) ? TAU : 0)); ctx.stroke();
      ctx.setLineDash([]);
      return;
    }
    const { mx, my } = curve(ctx, a.x, a.y, b.x, b.y, 0.12);
    ctx.strokeStyle = rgba("#9fe7ff", 0.14); ctx.lineWidth = 16; ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const q = onCurve(a.x, a.y, mx, my, b.x, b.y, ((t * 0.12 + i / 6) % 1));
      glow(ctx, q.x, q.y, 9, "#d8fbff", 0.7);
    }
  },

  entity({ ctx, t, palette: p }, pl: Placed, focus, pulse) {
    const e = pl.e, x = pl.x, y = pl.y, c = stateColor(e.state, p), seed = hash(e.id);
    switch (e.kind) {
      case "core": {
        glow(ctx, x, y, 160, "#ffd58a", 0.25 + Math.sin(t) * 0.05);
        ctx.fillStyle = "#26414c"; ellipse(ctx, x, y + 20, 120, 60); ctx.fill();
        ctx.fillStyle = "#335866"; ellipse(ctx, x - 30, y - 5, 70, 55); ctx.fill(); ellipse(ctx, x + 40, y + 5, 60, 45); ctx.fill();
        ctx.fillStyle = "#0b1c22"; ellipse(ctx, x, y + 18, 38, 26); ctx.fill();
        glow(ctx, x, y + 18, 46, "#ffcf7a", 0.75);
        crab(ctx, x, y + 22, 0, false, t * 0.5, "#ff9a62", 0.7);
        for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + t * 0.1; glow(ctx, x + Math.cos(a) * 92, y + 10 + Math.sin(a) * 40, 9, "#fff6e8", 0.85); }
        break;
      }
      case "agent": creature(ctx, e.role === "architect" ? "seadragon" : e.role === "operator" ? "shrimp" : e.role === "reviewer" ? "hermit" : "tortoise",
        x, y, t, ({ architect: "#7ccf6b", operator: "#ff6a3d", reviewer: "#c9d2dc", guardian: "#4fb3c8" } as Record<string, string>)[e.role ?? ""] ?? c, focus); break;
      case "module":
      case "proposed": {
        const ghost = ghostly(e.state) || e.kind === "proposed";
        const col = e.state === "running" ? mix("#ff7a8a", "#ffb35c", (seed % 100) / 100) : e.state === "degraded" ? "#f3eee6" : ghost ? rgba(p.ink, 0.5) : c;
        if (!ghost) glow(ctx, x, y - 20, 80, col.startsWith("#") ? col : "#ffffff", focus ? 0.35 : 0.15);
        ctx.fillStyle = rgba("#1b3640", 0.6); ellipse(ctx, x, y + 6, 58, 14); ctx.fill();
        coral(ctx, x, y, seed, col, e.kind === "proposed" ? 0.6 : 1, t, ghost);
        if (e.state === "degraded") { ctx.fillStyle = p.bad; ctx.beginPath(); ctx.arc(x + 34, y - 60, 6 + Math.sin(t * 4) * 1.5, 0, TAU); ctx.fill(); }
        break;
      }
      case "automation":
      case "automation-orphan": {
        const alpha = e.enabled === false ? 0.35 : 1;
        const col = e.state === "error" ? p.bad : e.kind === "automation-orphan" ? p.muted : mix("#b58cff", "#7fe8ff", (seed % 100) / 100);
        jelly(ctx, x, y, focus ? 1.15 : 0.9, col, pulse, t, alpha);
        break;
      }
      case "device": {
        const bob = Math.sin(t * 1.8 + seed) * 5;
        ctx.fillStyle = "#e74c3c"; ctx.beginPath(); ctx.moveTo(x - 18, y - 60 + bob); ctx.lineTo(x + 18, y - 60 + bob); ctx.lineTo(x + 12, y - 120 + bob); ctx.lineTo(x - 12, y - 120 + bob); ctx.fill();
        ctx.fillStyle = "#f6f6f6"; ctx.fillRect(x - 14, y - 98 + bob, 28, 12);
        glow(ctx, x, y - 128 + bob, 26, ghostly(e.state) ? p.muted : c, 0.9);
        ctx.strokeStyle = rgba("#ffffff", 0.3); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - 60 + bob); ctx.lineTo(x, y + 10); ctx.stroke();
        break;
      }
      case "account": {
        ctx.fillStyle = "#7a5a3a";
        for (let i = -2; i <= 2; i++) ctx.fillRect(x + i * 18 - 3, y - 100, 6, 70);
        ctx.fillStyle = "#a07a4f"; ctx.fillRect(x - 50, y - 106, 100, 12);
        ctx.fillStyle = "#e9e2d0"; ctx.fillRect(x + 30, y - 170, 16, 64);
        ctx.fillStyle = "#c0392b"; ctx.fillRect(x + 30, y - 150, 16, 10);
        glow(ctx, x + 38, y - 176, 40 + Math.sin(t * 2) * 6, ghostly(e.state) ? p.muted : c, 0.85);
        break;
      }
      case "interface": {
        ctx.fillStyle = "#f2d3c0"; ctx.beginPath(); ctx.moveTo(x - 26, y - 70); ctx.quadraticCurveTo(x + 10, y - 120, x + 30, y - 76); ctx.quadraticCurveTo(x, y - 60, x - 26, y - 70); ctx.fill();
        glow(ctx, x, y - 80, 30, c, 0.6);
        break;
      }
      case "market": {
        for (let i = 0; i < 4; i++) {
          const rx = x + (i - 1.5) * 52, ry = y + Math.sin(t * 1.3 + i) * 4;
          ctx.fillStyle = "#8a6440"; ctx.fillRect(rx - 24, ry - 6, 48, 12);
          ctx.fillStyle = ["#ff8a5c", "#f2c14e", "#5ce1b5", "#c48cff"][i]; ctx.beginPath(); ctx.moveTo(rx - 22, ry - 6); ctx.lineTo(rx, ry - 34); ctx.lineTo(rx + 22, ry - 6); ctx.fill();
          glow(ctx, rx, ry - 40, 14, "#fff1b8", 0.7);
        }
        break;
      }
      case "peer": {
        ctx.fillStyle = rgba(p.ink, 0.15); ellipse(ctx, x, y, 90, 40); ctx.fill();
        break;
      }
    }
  },

  avatar({ ctx, t }, x, y, facing, moving) {
    ctx.fillStyle = "rgba(0,0,0,0.25)"; ellipse(ctx, x, y + 16, 22, 6); ctx.fill();
    crab(ctx, x, y, facing, moving, t, "#ff7a45");
  },

  foreground({ ctx, t }, cam) {
    const D = decoCache;
    if (!D) return;
    ctx.fillStyle = "rgba(230,250,255,0.35)";
    for (const s of D.snow) {
      const yy = s.y + ((t * 12 * s.s) % 200);
      const xx = s.x + Math.sin(t * 0.5 + s.k * 10) * 10;
      if (Math.abs(xx - cam.x) > cam.w || Math.abs(yy - cam.y) > cam.h) continue;
      ctx.fillRect(xx, yy, 1.6 * s.s, 1.6 * s.s);
    }
  },
};
