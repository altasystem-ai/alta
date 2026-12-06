// Emberwild: an original high-fantasy realm. The system is a realm around Hearth Keep; the Outer Marches are the real
// world. All names, peoples and drawings are this project's own.

import type { Camera, Draw, Renderer } from "../../core/universe/contract";
import { RING, type Placed } from "../../core/layout/layout";
import { curve, ellipse, ghostly, glow, hash, mix, rgba, rng, stateColor } from "../_kit/kit";

const TAU = Math.PI * 2;
const CLOAK: Record<string, string> = { architect: "#5f8f3a", operator: "#c2502a", reviewer: "#9aa3ad", guardian: "#2f6f8f" };

interface Deco { x: number; y: number; s: number; c: number }
let deco: { key: string; trees: Deco[]; grass: Deco[]; flowers: Deco[]; flies: Deco[] } | null = null;
function decos(b: { minX: number; minY: number; maxX: number; maxY: number }, edgeY: number) {
  const key = `${b.minX}:${edgeY}`;
  if (deco?.key === key) return deco;
  const r = rng(9001);
  const W = b.maxX - b.minX + 1000, H = b.maxY - edgeY + 600;
  const at = () => ({ x: b.minX - 500 + r() * W, y: edgeY + 80 + r() * H, s: 0.7 + r() * 0.8, c: r() });
  const trees: Deco[] = [];
  while (trees.length < 140) {
    const d = at();
    // keep clearings around the centre and the ring
    if (Math.hypot(d.x, d.y) < RING + 120) continue;
    trees.push(d);
  }
  deco = { key, trees, grass: Array.from({ length: 220 }, at), flowers: Array.from({ length: 120 }, at), flies: Array.from({ length: 90 }, at) };
  return deco;
}

let treeKey = -1, trees: Deco[] = [];

function figure(ctx: CanvasRenderingContext2D, x: number, y: number, cloak: string, t: number, role: string, focus: boolean) {
  const bob = Math.sin(t * 2 + x) * 2;
  glow(ctx, x, y - 20, 70, cloak, focus ? 0.45 : 0.2);
  ctx.fillStyle = "rgba(0,0,0,0.3)"; ellipse(ctx, x, y + 4, 22, 7); ctx.fill();
  ctx.save(); ctx.translate(x, y + bob);
  // robe
  ctx.fillStyle = cloak;
  ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-10, -42); ctx.lineTo(10, -42); ctx.lineTo(18, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = mix(cloak, "#000000", 0.3); ctx.fillRect(-12, -22, 24, 4);
  // head and hood
  ctx.fillStyle = role === "architect" ? "#8a6a44" : role === "operator" ? "#d98a5a" : role === "reviewer" ? "#cfd6dc" : "#c9b89a";
  ctx.beginPath(); ctx.arc(0, -50, 9, 0, TAU); ctx.fill();
  ctx.fillStyle = mix(cloak, "#000000", 0.15);
  ctx.beginPath(); ctx.moveTo(-12, -46); ctx.quadraticCurveTo(0, -72, 12, -46); ctx.quadraticCurveTo(0, -56, -12, -46); ctx.fill();
  // what each carries
  ctx.lineWidth = 3; ctx.lineCap = "round";
  if (role === "architect") { // a staff that sprouts leaves
    ctx.strokeStyle = "#6b4a2a"; ctx.beginPath(); ctx.moveTo(20, 2); ctx.lineTo(24, -66); ctx.stroke();
    ctx.fillStyle = "#8fd16a"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(24 + Math.cos(i * 1.7) * 7, -68 + Math.sin(i * 1.7) * 5, 5, 3, i, 0, TAU); ctx.fill(); }
  } else if (role === "operator") { // a hammer, and sparks
    ctx.strokeStyle = "#5a3a22"; ctx.beginPath(); ctx.moveTo(18, -10); ctx.lineTo(28, -40); ctx.stroke();
    ctx.fillStyle = "#555"; ctx.save(); ctx.translate(28, -42); ctx.rotate(0.35); ctx.fillRect(-9, -5, 18, 10); ctx.restore();
    for (let i = 0; i < 4; i++) { const a = t * 3 + i * 1.6; glow(ctx, 30 + Math.cos(a) * 14, -46 + Math.sin(a * 1.3) * 12, 5, "#ffb347", 0.9); }
  } else if (role === "reviewer") { // a set of scales
    ctx.strokeStyle = "#d9dee4"; ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(22, -60); ctx.moveTo(8, -56); ctx.lineTo(36, -56); ctx.stroke();
    const tilt = Math.sin(t) * 3;
    ctx.fillStyle = "#e0a43a"; ellipse(ctx, 8, -44 + tilt, 7, 3); ctx.fill(); ellipse(ctx, 36, -44 - tilt, 7, 3); ctx.fill();
  } else { // a driftwood staff with a water orb
    ctx.strokeStyle = "#8b7a5c"; ctx.beginPath(); ctx.moveTo(20, 2); ctx.quadraticCurveTo(28, -30, 22, -64); ctx.stroke();
    glow(ctx, 22, -70, 16, "#6fd0ff", 0.9);
  }
  ctx.restore();
}

function house(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number, wall: string, roof: string, lit: boolean, t: number) {
  const w = 70 + (seed % 20), h = 44;
  ctx.fillStyle = "rgba(0,0,0,0.3)"; ellipse(ctx, x, y + 4, w * 0.62, 12); ctx.fill();
  ctx.fillStyle = wall; ctx.fillRect(x - w / 2, y - h, w, h);
  ctx.fillStyle = mix(wall, "#000000", 0.2);
  for (let i = 0; i < 3; i++) ctx.fillRect(x - w / 2, y - h + 12 + i * 12, w, 2);
  ctx.fillStyle = roof;
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 8, y - h); ctx.lineTo(x, y - h - 38); ctx.lineTo(x + w / 2 + 8, y - h); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#3a2616"; ctx.fillRect(x - 8, y - 22, 16, 22);
  ctx.fillStyle = lit ? `rgba(255,${190 + Math.sin(t * 3 + seed) * 20},90,0.95)` : "#2a2a2a";
  ctx.fillRect(x - w / 2 + 10, y - h + 10, 12, 10); ctx.fillRect(x + w / 2 - 22, y - h + 10, 12, 10);
  if (lit) { glow(ctx, x - w / 2 + 16, y - h + 15, 18, "#ffc66b", 0.5); glow(ctx, x + w / 2 - 16, y - h + 15, 18, "#ffc66b", 0.5); }
  // banner
  ctx.strokeStyle = "#3a2616"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y - h - 38); ctx.lineTo(x, y - h - 62); ctx.stroke();
  ctx.fillStyle = ["#c2502a", "#2f6f8f", "#e0a43a", "#5f8f3a", "#7a4a8f"][seed % 5];
  ctx.beginPath(); ctx.moveTo(x, y - h - 62); ctx.lineTo(x + 16 + Math.sin(t * 3 + seed) * 2, y - h - 57); ctx.lineTo(x, y - h - 52); ctx.fill();
}

function wanderer(ctx: CanvasRenderingContext2D, x: number, y: number, facing: number, moving: boolean, t: number) {
  const step = moving ? Math.sin(t * 12) : 0;
  const dir = Math.cos(facing) < 0 ? -1 : 1;
  ctx.fillStyle = "rgba(0,0,0,0.3)"; ellipse(ctx, x, y + 2, 16, 5); ctx.fill();
  ctx.save(); ctx.translate(x, y - Math.abs(step) * 2); ctx.scale(dir, 1);
  ctx.strokeStyle = "#3a2a1a"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(-4 - step * 6, 0); ctx.moveTo(4, -14); ctx.lineTo(4 + step * 6, 0); ctx.stroke();
  ctx.fillStyle = "#7a2f2a"; // cape
  ctx.beginPath(); ctx.moveTo(-6, -38); ctx.quadraticCurveTo(-20 - step * 4, -18, -14, -6); ctx.lineTo(4, -12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#8d96a0"; ctx.fillRect(-9, -38, 18, 26); // mail shirt
  ctx.fillStyle = "#6b4a2a"; ctx.fillRect(-9, -20, 18, 4);
  ctx.fillStyle = "#e2b48c"; ctx.beginPath(); ctx.arc(0, -46, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = "#4a3320"; ctx.beginPath(); ctx.arc(0, -49, 8.5, Math.PI, TAU); ctx.fill();
  // the lantern
  ctx.strokeStyle = "#e2b48c"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(6, -32); ctx.lineTo(16, -22); ctx.stroke();
  ctx.fillStyle = "#3a2a1a"; ctx.fillRect(13, -22, 8, 11);
  ctx.restore();
  glow(ctx, x + dir * 17, y - 17, 70 + Math.sin(t * 7) * 3, "#ffc66b", 0.35);
  glow(ctx, x + dir * 17, y - 17, 8, "#fff0b0", 1);
}

export const renderer: Renderer = {
  background({ ctx, t, palette: p }: Draw, cam: Camera, layout) {
    const b = layout.bounds, edgeY = layout.edgeY;
    const x0 = cam.x - cam.w / 2 - 50, y0 = cam.y - cam.h / 2 - 50;
    ctx.fillStyle = p.bg2; ctx.fillRect(x0, y0, cam.w + 100, cam.h + 100);
    const D = decos(b, edgeY);
    for (const g of D.grass) { ctx.fillStyle = rgba(g.c > 0.5 ? "#4f6a30" : "#2f4320", 0.5); ellipse(ctx, g.x, g.y, 90 * g.s, 50 * g.s); ctx.fill(); }
    for (const f of D.flowers) { ctx.fillStyle = ["#e8d27a", "#d77aa0", "#f4ead2"][Math.floor(f.c * 3)]; ctx.fillRect(f.x, f.y, 3, 3); }
    // the mountains and the wall of the Outer Marches
    if (y0 < edgeY + 40) {
      ctx.fillStyle = "#7d8a96";
      ctx.beginPath(); ctx.moveTo(x0, edgeY - 160);
      for (let x = Math.floor(x0 / 160) * 160; x <= x0 + cam.w + 200; x += 160) {
        const h = 160 + (hash(String(x)) % 140);
        ctx.lineTo(x + 80, edgeY - 120 - h); ctx.lineTo(x + 160, edgeY - 140);
      }
      ctx.lineTo(x0 + cam.w + 200, edgeY - 40); ctx.lineTo(x0, edgeY - 40); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#e8eef2";
      for (let x = Math.floor(x0 / 160) * 160; x <= x0 + cam.w + 200; x += 160) {
        const h = 160 + (hash(String(x)) % 140);
        ctx.beginPath(); ctx.moveTo(x + 80, edgeY - 120 - h); ctx.lineTo(x + 62, edgeY - 120 - h + 40); ctx.lineTo(x + 98, edgeY - 120 - h + 40); ctx.fill();
      }
      ctx.fillStyle = "#6d6457"; ctx.fillRect(x0, edgeY - 50, cam.w + 200, 34);
      ctx.fillStyle = "#857a6a";
      for (let x = Math.floor(x0 / 40) * 40; x < x0 + cam.w + 200; x += 40) ctx.fillRect(x, edgeY - 62, 24, 14);
    }
    // the ring road around the keep
    ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = 26; ctx.beginPath(); ctx.arc(0, 0, RING, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgba("#a9875a", 0.6); ctx.lineWidth = 2; ctx.setLineDash([10, 14]); ctx.beginPath(); ctx.arc(0, 0, RING, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    void t;
  },

  link({ ctx, t }, a, b, kind) {
    if (kind === "cycle") return; // the ring road is in the background
    curve(ctx, a.x, a.y - 20, b.x, b.y, 0.1);
    ctx.strokeStyle = "#7d6040"; ctx.lineWidth = 18; ctx.lineCap = "round"; ctx.stroke();
    ctx.strokeStyle = rgba("#a9875a", 0.7); ctx.lineWidth = 2; ctx.setLineDash([8, 12]); ctx.lineDashOffset = -t * 20; ctx.stroke();
    ctx.setLineDash([]); ctx.lineDashOffset = 0;
  },

  entity({ ctx, t, palette: p }, pl: Placed, focus, pulse) {
    const e = pl.e, x = pl.x, y = pl.y, c = stateColor(e.state, p), seed = hash(e.id);
    switch (e.kind) {
      case "core": {
        glow(ctx, x, y - 40, 200, "#ffb347", 0.18 + Math.sin(t) * 0.03);
        ctx.fillStyle = "rgba(0,0,0,0.3)"; ellipse(ctx, x, y + 12, 130, 26); ctx.fill();
        ctx.fillStyle = "#9a8f7e"; ctx.fillRect(x - 90, y - 70, 180, 80);
        for (const tx of [-100, 100]) {
          ctx.fillStyle = "#a89d8b"; ctx.fillRect(x + tx - 22, y - 120, 44, 130);
          ctx.fillStyle = "#5a3a2a"; ctx.beginPath(); ctx.moveTo(x + tx - 28, y - 120); ctx.lineTo(x + tx, y - 165); ctx.lineTo(x + tx + 28, y - 120); ctx.fill();
        }
        ctx.fillStyle = "#b3a894"; ctx.fillRect(x - 36, y - 140, 72, 150);
        ctx.fillStyle = "#5a3a2a"; ctx.beginPath(); ctx.moveTo(x - 44, y - 140); ctx.lineTo(x, y - 200); ctx.lineTo(x + 44, y - 140); ctx.fill();
        ctx.fillStyle = "#857a6a"; for (let i = -88; i < 90; i += 22) ctx.fillRect(x + i, y - 82, 14, 12);
        ctx.fillStyle = "#2a1a10"; ctx.beginPath(); ctx.moveTo(x - 20, y + 10); ctx.lineTo(x - 20, y - 26); ctx.quadraticCurveTo(x, y - 46, x + 20, y - 26); ctx.lineTo(x + 20, y + 10); ctx.fill();
        const f = 0.75 + Math.sin(t * 5) * 0.1 + Math.sin(t * 13) * 0.05;
        glow(ctx, x, y - 10, 50, "#ff9a3c", f);
        // the wyrm's tail, curled at the door
        ctx.strokeStyle = "#b8452a"; ctx.lineWidth = 7; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(x + 14, y + 8); ctx.quadraticCurveTo(x + 46, y + 22 + Math.sin(t) * 3, x + 60, y + 2); ctx.stroke();
        ctx.fillStyle = "#e0a43a"; ctx.beginPath(); ctx.arc(x - 70, y - 100, 5, 0, TAU); ctx.arc(x + 70, y - 100, 5, 0, TAU); ctx.fill();
        break;
      }
      case "agent": figure(ctx, x, y, CLOAK[e.role ?? ""] ?? c, t, e.role ?? "", focus); break;
      case "module":
      case "proposed": {
        if (ghostly(e.state) || e.kind === "proposed") {
          ctx.fillStyle = rgba("#6b5a44", 0.6); ctx.fillRect(x - 40, y - 6, 80, 10);
          ctx.strokeStyle = rgba(p.ink, 0.5); ctx.setLineDash([6, 6]); ctx.lineWidth = 2; ctx.strokeRect(x - 40, y - 50, 80, 46); ctx.setLineDash([]);
          ctx.strokeStyle = "#8a6a44"; ctx.lineWidth = 3;
          for (const sx of [-34, 34]) { ctx.beginPath(); ctx.moveTo(x + sx, y); ctx.lineTo(x + sx, y - 60); ctx.stroke(); }
          ctx.beginPath(); ctx.moveTo(x - 34, y - 60); ctx.lineTo(x + 34, y - 60); ctx.stroke();
        } else {
          const broken = e.state === "degraded";
          house(ctx, x, y, seed, broken ? "#8a8070" : "#c9b48c", broken ? "#5a4a3a" : ["#8f3a2a", "#3a5a7a", "#5a6a2a", "#7a5a2a"][seed % 4], e.state === "running", t);
          if (broken || e.state === "incomplete") {
            for (let i = 0; i < 4; i++) {
              const k = (t * 0.4 + i / 4) % 1;
              ctx.fillStyle = rgba(broken ? "#3a3a3a" : "#c9c0a8", 0.4 * (1 - k)); ctx.beginPath(); ctx.arc(x + 18 + Math.sin(k * 6) * 6, y - 90 - k * 70, 8 + k * 14, 0, TAU); ctx.fill();
            }
          }
        }
        if (focus) glow(ctx, x, y - 30, 90, p.accent, 0.18);
        break;
      }
      case "automation":
      case "automation-orphan": {
        const lit = e.enabled !== false;
        const col = e.state === "error" ? "#ff4a2a" : e.kind === "automation-orphan" ? "#9a9a9a" : "#ffb347";
        const flare = Math.pow(Math.max(0, Math.cos(pulse * TAU)), 10);
        ctx.fillStyle = "#4a4038"; ctx.fillRect(x - 3, y - 4, 6, 18);
        ctx.fillStyle = "#6b5a44"; ctx.beginPath(); ctx.moveTo(x - 12, y - 4); ctx.lineTo(x + 12, y - 4); ctx.lineTo(x + 8, y + 4); ctx.lineTo(x - 8, y + 4); ctx.fill();
        if (lit) {
          glow(ctx, x, y - 14, 30 + flare * 30, col, 0.45 + flare * 0.4);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(x - 7, y - 4); ctx.quadraticCurveTo(x - 4, y - 20 - flare * 8 + Math.sin(t * 12 + seed) * 2, x, y - 26 - flare * 10); ctx.quadraticCurveTo(x + 4, y - 18, x + 7, y - 4); ctx.fill();
        }
        if (focus) { ctx.strokeStyle = rgba(p.ink, 0.6); ctx.lineWidth = 1.5; ellipse(ctx, x, y, 18, 8); ctx.stroke(); }
        break;
      }
      case "device": {
        ctx.fillStyle = "#8b8174"; ctx.fillRect(x - 16, y - 110, 32, 110);
        ctx.fillStyle = "#6d6457"; ctx.fillRect(x - 22, y - 120, 44, 14);
        ctx.fillStyle = "#5a3a2a"; ctx.beginPath(); ctx.moveTo(x - 24, y - 120); ctx.lineTo(x, y - 150); ctx.lineTo(x + 24, y - 120); ctx.fill();
        glow(ctx, x, y - 92, 26, ghostly(e.state) ? p.muted : c, 0.8);
        break;
      }
      case "account": {
        ctx.fillStyle = "#857a6a"; ctx.fillRect(x - 46, y - 100, 22, 100); ctx.fillRect(x + 24, y - 100, 22, 100);
        ctx.beginPath(); ctx.moveTo(x - 46, y - 100); ctx.quadraticCurveTo(x, y - 150, x + 46, y - 100); ctx.lineTo(x + 24, y - 100); ctx.quadraticCurveTo(x, y - 128, x - 24, y - 100); ctx.fill();
        const open = !ghostly(e.state);
        const g = ctx.createLinearGradient(x, y - 110, x, y);
        g.addColorStop(0, rgba(open ? "#9fe0ff" : "#555555", 0.9)); g.addColorStop(1, rgba(open ? "#e8d27a" : "#333333", 0.6));
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 24, y); ctx.lineTo(x - 24, y - 100); ctx.quadraticCurveTo(x, y - 128, x + 24, y - 100); ctx.lineTo(x + 24, y); ctx.fill();
        if (open) glow(ctx, x, y - 50, 60 + Math.sin(t * 2) * 6, "#9fe0ff", 0.25);
        break;
      }
      case "interface": {
        ctx.fillStyle = "#7d8a96"; ctx.beginPath(); ctx.ellipse(x, y - 30, 20, 32, 0, 0, TAU); ctx.fill();
        glow(ctx, x, y - 34, 26, c, 0.5);
        break;
      }
      case "market": {
        const cols = ["#c2502a", "#e0a43a", "#2f6f8f", "#5f8f3a", "#7a4a8f"];
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU, tx = x + Math.cos(a) * 70, ty = y + Math.sin(a) * 34;
          ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.moveTo(tx - 26, ty); ctx.lineTo(tx, ty - 42); ctx.lineTo(tx + 26, ty); ctx.fill();
          ctx.fillStyle = mix(cols[i], "#ffffff", 0.4); ctx.fillRect(tx - 26, ty, 52, 6);
        }
        glow(ctx, x, y - 10, 30 + Math.sin(t * 4) * 4, "#ffb347", 0.7);
        break;
      }
      case "peer": {
        ctx.fillStyle = rgba(p.ink, 0.12); ellipse(ctx, x, y, 90, 30); ctx.fill();
        break;
      }
    }
  },

  avatar({ ctx, t }, x, y, facing, moving) { wanderer(ctx, x, y, facing, moving, t); },

  foreground({ ctx, t }, cam, layout) {
    if (!deco) return;
    if (treeKey !== layout.placed.length) {
      treeKey = layout.placed.length;
      trees = deco.trees.filter(tr => layout.placed.every(p => Math.hypot(p.x - tr.x, p.y - tr.y) > 120));
    }
    for (const f of deco.flies) {
      const fx = f.x + Math.sin(t * 0.7 + f.c * 20) * 30, fy = f.y + Math.cos(t * 0.5 + f.c * 30) * 20;
      if (Math.abs(fx - cam.x) > cam.w / 2 || Math.abs(fy - cam.y) > cam.h / 2) continue;
      const a = 0.4 + Math.sin(t * 3 + f.c * 40) * 0.4;
      glow(ctx, fx, fy, 6, "#e8ff9a", Math.max(0, a));
    }
    // trees over the ground so the wanderer can pass behind them
    for (const tr of trees) {
      if (Math.abs(tr.x - cam.x) > cam.w / 2 + 80 || Math.abs(tr.y - cam.y) > cam.h / 2 + 120) continue;
      ctx.fillStyle = "#4a3320"; ctx.fillRect(tr.x - 4 * tr.s, tr.y - 20 * tr.s, 8 * tr.s, 22 * tr.s);
      ctx.fillStyle = tr.c > 0.5 ? "#2f5a2a" : "#3d6b2f";
      ctx.beginPath(); ctx.arc(tr.x, tr.y - 36 * tr.s, 24 * tr.s, 0, TAU); ctx.fill();
      ctx.fillStyle = rgba("#7fae4f", 0.35); ctx.beginPath(); ctx.arc(tr.x - 7 * tr.s, tr.y - 43 * tr.s, 11 * tr.s, 0, TAU); ctx.fill();
    }
  },
};
