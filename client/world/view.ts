// Drawing the world on the canvas: the universe's renderer draws things, this adds labels, marks and the hover tip.

import { S, t0 } from "../app/state";
import { $, hideTip, showTip } from "../app/dom";
import { T, avatarName, daemonName, edgeWord, kindGloss, kindLabel, roleLabel } from "../app/i18n";
import { giverQuests, markFor } from "../app/engine";
import { avatar, cam, centre, positions, pulseOf, step } from "./scene";
import { pick, pickLayer } from "./input";
import { registry } from "../app/registry";
import { drawMinimap } from "./minimap";

export const canvas = $<HTMLCanvasElement>("world");
const ctx = canvas.getContext("2d")!;

let last = performance.now();
export function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = (now - t0) / 1000;
  if (S.world) { step(dt); draw(t); drawMinimap(); }
  requestAnimationFrame(frame);
}

function label(x: number, y: number, s: string, size: number, color: string, weight = 600) {
  ctx.font = `${weight} ${size}px ${S.U.manifest.fonts.body}`;
  ctx.textAlign = "center";
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(0,0,0,0.55)";
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

/** The badge over a thing that has no source on this machine (its word comes from the copy, in the player's language). */
function mockTag(x: number, y: number) {
  const word = T("ui.mockTag"), P = S.U.palette;
  ctx.font = `700 10px ${S.U.manifest.fonts.body}`;
  const w = Math.max(74, Math.ceil(ctx.measureText(word).width) + 14), h = 16;
  ctx.save();
  ctx.fillStyle = P.mock + "33";
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.beginPath(); ctx.rect(x - w / 2, y - h / 2, w, h); ctx.clip();
  ctx.strokeStyle = P.mock + "66";
  for (let i = -w; i < w; i += 7) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i, y + h / 2); ctx.lineTo(x - w / 2 + i + h, y - h / 2); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = P.mock;
  ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  ctx.font = `700 10px ${S.U.manifest.fonts.body}`;
  ctx.fillStyle = P.mock;
  ctx.textAlign = "center";
  ctx.fillText(word, x, y + 3.5);
}

function questMark(x: number, y: number, m: "!" | "?", t: number) {
  const bob = Math.sin(t * 3) * 3;
  ctx.fillStyle = m === "!" ? S.U.palette.warn : S.U.palette.muted;
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = m === "!" ? 14 : 0;
  ctx.beginPath(); ctx.arc(x, y + bob, 14, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#1a1205"; ctx.font = `900 18px ${S.U.manifest.fonts.body}`; ctx.textAlign = "center"; ctx.fillText(m, x, y + bob + 6);
}

function draw(t: number) {
  const { U, lay, world, mouse } = S;
  const dpr = devicePixelRatio || 1, w = innerWidth, h = innerHeight;
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const c = centre();
  ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, dpr * (c.x - cam.x * cam.zoom), dpr * (c.y - cam.y * cam.zoom));
  const d = { ctx, t, palette: U.palette };
  const R = U.renderer;
  R.background(d, cam, lay, world);
  const layer = (z: "below" | "above") => { for (const l of registry.layers) if (l.z === z) { ctx.save(); try { l.draw(d, cam, lay); } catch {} ctx.restore(); } };
  layer("below");

  const pos = positions();
  const byId = new Map(pos.map(p => [p.e.id, p]));
  for (const l of lay.links) { const a = byId.get(l.from), b = byId.get(l.to); if (a && b) R.link(d, a, b, l.kind); }

  const hover = S.hover = mouse.x >= 0 ? pick(mouse.x, mouse.y) : null;
  canvas.classList.toggle("pointer", !!hover);

  const items: { y: number; fn: () => void }[] = pos.map(p => ({ y: p.y, fn: () => R.entity(d, p, p === hover, pulseOf(p.e, t)) }));
  items.push({ y: avatar.y, fn: () => R.avatar(d, avatar.x, avatar.y, avatar.facing, avatar.moving) });
  items.sort((a, b) => a.y - b.y).forEach(i => i.fn());
  R.foreground?.(d, cam, lay);
  layer("above");

  const target = S.target;
  if (target) {
    ctx.strokeStyle = U.palette.accent; ctx.lineWidth = 2;
    const r = 10 + Math.sin(t * 6) * 3;
    ctx.beginPath(); ctx.ellipse(target.x, target.y, r * 1.6, r * 0.7, 0, 0, Math.PI * 2); ctx.stroke();
  }

  label(0, lay.edgeY - 200, edgeWord().toUpperCase(), 22, U.palette.ink, 700);
  for (const p of pos) {
    const e = p.e, isAuto = e.kind.startsWith("automation");
    const near = Math.hypot(p.x - avatar.x, p.y - avatar.y) < 110;
    if (isAuto && !near && p !== hover) { if (e.prov === "mock") mockTag(p.x, p.y - 30); continue; }
    const off = e.kind === "core" ? 70 : e.kind === "agent" ? 44 : isAuto ? 46 : e.kind === "market" ? 60 : 28;
    const main = e.kind === "core" ? daemonName() : e.kind === "agent" ? roleLabel(e.role!) : e.kind === "market" ? kindLabel(e) : e.name;
    label(p.x, p.y + off, main, e.kind === "core" ? 18 : isAuto ? 12 : 15, p === hover ? U.palette.accent : U.palette.ink);
    if (!isAuto) label(p.x, p.y + off + 16, e.kind === "core" ? roleLabel("daemon") : `${e.kind === "agent" ? e.name : kindLabel(e)} · ${e.state}`, 11, U.palette.muted, 500);
    if ((e.kind === "agent" || e.kind === "core") && e.role) {
      const m = markFor(e.role);
      if (m) questMark(p.x, p.y - (e.kind === "core" ? 150 : 95), m, t);
    }
    if (e.prov === "mock") mockTag(p.x, p.y - (e.kind === "market" ? 80 : 60));
  }
  label(avatar.x, avatar.y - 52, avatarName(), 13, U.palette.ink, 700);

  if (hover) {
    const e = hover.e;
    const title = e.kind === "core" ? daemonName() : e.kind === "agent" ? roleLabel(e.role!) : e.kind === "market" ? kindLabel(e) : e.name;
    const qs = e.role && (e.kind === "agent" || e.kind === "core") ? giverQuests(e.role) : [];
    const line = qs.length ? `${qs.filter(v => v.status === "done").length}/${qs.length} ${T("ui.quests").toLowerCase()} · ${T("ui.clickHint")}` : `${e.state} · ${T("ui.clickHint")}`;
    showTip(mouse.x, mouse.y, title, line, `${kindLabel(e)} — ${kindGloss(e)}`);
  } else if (mouse.x >= 0 && registry.layers.length && pickLayer(mouse.x, mouse.y)) {
    showTip(mouse.x, mouse.y, pickLayer(mouse.x, mouse.y)!.tip, T("ui.clickHint"));
  } else if (mouse.x >= 0 && $("tooltip").dataset.owner !== "skills") hideTip();
}
