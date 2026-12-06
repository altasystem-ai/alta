// The missions on the map: the agent's orb leaves its place, travels to the target (an entity, or the edge of the
// world), circles there with a ring that fills with the time elapsed against the estimate, then travels home with
// the answer and lands with a ring. Its place stays marked by a dashed circle while it is away. Original drawing:
// glowing orbs in the agent's colour, a faint trail, nothing taken from another game.

import type { Draw } from "../../../core/universe/contract";
import type { Layout } from "../../../core/layout/layout";
import { ROLE_HEX } from "../../app/state";
import type { App } from "../../app/registry";
import { LAND_MS, M, TRAVEL_MS, clock, type Flight } from "./store";

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp = (x: number) => Math.max(0, Math.min(1, x));

export type Phase = "leaving" | "there" | "returning" | "landing" | "home";
export interface Where { x: number; y: number; phase: Phase; home: { x: number; y: number }; to: { x: number; y: number }; f: Flight }

export function homeOf(app: App, agent: string) {
  const e = app.S.world?.entities.find((x: any) => x.role === agent && (x.kind === "agent" || x.kind === "core"));
  return (e && app.world.positionOf(e.id)) ?? null;
}
function targetOf(app: App, f: Flight, lay: Layout | undefined) {
  const p = f.target ? app.world.positionOf(f.target) : null;
  if (p) return { x: p.x, y: p.y - p.r - 26 };
  // The edge of the world, a little apart for each agent so two orbs do not overlap.
  const i = ["daemon", "architect", "operator", "reviewer", "guardian"].indexOf(f.agent);
  return { x: (i - 2) * 140, y: (lay?.edgeY ?? -820) + 150 };
}

/** Where each orb is now. */
export function where(app: App, now = Date.now()): Where[] {
  const out: Where[] = [];
  for (const f of M.flights.values()) {
    if (f.landedAt && now - f.landedAt > LAND_MS) continue;
    const home = homeOf(app, f.agent);
    if (!home) continue;
    const to = targetOf(app, f, app.S.lay);
    const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, k: number) => {
      // A gentle arc rather than a straight line.
      const e = ease(clamp(k)), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - Math.hypot(b.x - a.x, b.y - a.y) * 0.18;
      const u = 1 - e;
      return { x: u * u * a.x + 2 * u * e * mx + e * e * b.x, y: u * u * a.y + 2 * u * e * my + e * e * b.y };
    };
    if (f.landedAt) out.push({ ...home, phase: "landing", home, to, f });
    else if (f.backSeenAt !== undefined && now >= f.backSeenAt) out.push({ ...lerp(to, home, (now - f.backSeenAt) / TRAVEL_MS), phase: "returning", home, to, f });
    else if (now < f.arrivedAt) out.push({ ...lerp(home, to, (now - f.leftAt) / TRAVEL_MS), phase: "leaving", home, to, f });
    else {
      const a = now / 600 + f.leftAt;
      out.push({ x: to.x + Math.cos(a) * 18, y: to.y + Math.sin(a) * 8, phase: "there", home, to, f });
    }
  }
  return out;
}

export function drawMissions(app: App, d: Draw) {
  const c = d.ctx, now = Date.now();
  for (const w of where(app, now)) {
    const col = ROLE_HEX[w.f.agent] ?? d.palette.accent;
    const m = M.list.find(x => x.id === w.f.id);
    if (w.phase === "landing") {
      const k = clamp((now - w.f.landedAt!) / LAND_MS);
      c.strokeStyle = w.f.ok ? col : d.palette.bad; c.globalAlpha = 1 - k; c.lineWidth = 3;
      for (const r of [0, 0.3]) { c.beginPath(); c.arc(w.home.x, w.home.y, 20 + (k + r) * 70, 0, Math.PI * 2); c.stroke(); }
      c.globalAlpha = 1;
      continue;
    }
    // The empty place at home.
    c.save(); c.setLineDash([6, 7]); c.strokeStyle = col; c.globalAlpha = 0.55; c.lineWidth = 2;
    c.beginPath(); c.arc(w.home.x, w.home.y, 34, d.t, d.t + Math.PI * 2); c.stroke(); c.restore();
    // The trail, from home to the orb.
    c.save(); c.setLineDash([2, 10]); c.strokeStyle = col; c.globalAlpha = 0.35; c.lineWidth = 2;
    c.beginPath(); c.moveTo(w.home.x, w.home.y); c.quadraticCurveTo((w.home.x + w.x) / 2, (w.home.y + w.y) / 2 - 40, w.x, w.y); c.stroke(); c.restore();
    // While there: a ring that fills with the time elapsed against the estimate (or turns, without one).
    if (w.phase === "there" && m) {
      const est = M.estimates[m.agent];
      const el = now - Date.parse(m.sentAt);
      c.strokeStyle = col; c.lineWidth = 3; c.globalAlpha = 0.25;
      c.beginPath(); c.arc(w.to.x, w.to.y, 34, 0, Math.PI * 2); c.stroke();
      c.globalAlpha = 0.9;
      c.beginPath();
      if (est) c.arc(w.to.x, w.to.y, 34, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(0.97, el / est));
      else c.arc(w.to.x, w.to.y, 34, d.t * 2, d.t * 2 + Math.PI * 0.6);
      c.stroke(); c.globalAlpha = 1;
      c.font = `700 13px ${app.S.U.manifest.fonts.body}`; c.textAlign = "center"; c.fillStyle = d.palette.ink;
      c.fillText(clock(el) + (est ? ` / ≈${clock(est)}` : ""), w.to.x, w.to.y - 46);
    }
    // The orb: a glowing sphere in the agent's colour; coming home, it carries a bright core (the answer).
    const pulse = 1 + 0.08 * Math.sin(d.t * 6);
    const g = c.createRadialGradient(w.x, w.y, 2, w.x, w.y, 30 * pulse);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, col); g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g; c.beginPath(); c.arc(w.x, w.y, 30 * pulse, 0, Math.PI * 2); c.fill();
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 18;
    c.beginPath(); c.arc(w.x, w.y, 11, 0, Math.PI * 2); c.fill(); c.shadowBlur = 0;
    if (w.phase === "returning") { c.fillStyle = w.f.ok ? "#ffffff" : d.palette.bad; c.beginPath(); c.arc(w.x, w.y, 4.5, 0, Math.PI * 2); c.fill(); }
  }
}

/** The orb under a point of the world, if any. */
export function pickOrb(app: App, wx: number, wy: number) {
  return where(app).find(w => w.phase !== "landing" && Math.hypot(w.x - wx, w.y - wy) < 22) ?? null;
}
