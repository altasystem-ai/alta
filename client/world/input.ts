// Keyboard and mouse: walk, zoom, pick a thing in the world and open it; shortcuts of the action bar.

import type { Placed } from "../../core/layout/layout";
import { S, universes } from "../app/state";
import { $, hideTip, typing } from "../app/dom";
import { slot } from "../hud/actionbar";
import { applyUniverse } from "../hud/switch";
import { closePanel, openPanel } from "../ui/panel";
import { closeWindow } from "../ui/window";
import { guideNext, guideOn } from "../guide/guide";
import { closeIntro } from "../guide/intro";
import { cam, centre, keys, nearest, positions } from "./scene";
import { registry, shownTabs } from "../app/registry";

export function walkTo(id: string) {
  const p = positions().find(x => x.e.id === id);
  if (p) S.target = { x: p.x, y: p.y + Math.min(p.r, 60) };
}

function interact(p: Placed) {
  const e = p.e;
  if ((e.kind === "agent" || e.kind === "core") && e.role) openPanel({ type: "giver", role: e.role });
  else openPanel({ type: "inspect", id: e.id });
}

/** Whether the focus is on a control of the page (a button of the quest panel, a link): Enter is then its own. */
const onControl = (e: KeyboardEvent) => !!(e.target as HTMLElement | null)?.closest?.("button, summary, a, [role=button], [role=radio], [role=tab]");

addEventListener("keydown", e => {
  if (typing() || e.metaKey || e.ctrlKey) return;
  if (!$("intro").hidden) { if (e.key === "Enter" || e.key === " " || e.key === "Escape") closeIntro(); return; }
  if (guideOn()) {
    // A control (of the guide's card, of the quest panel) answers Enter itself; elsewhere Enter means Continue.
    if (e.key === "Enter" && !onControl(e)) { e.preventDefault(); guideNext(); }
    return;
  }
  const k = e.key.toLowerCase();
  keys.add(k);
  if (["w", "a", "s", "d", "z", "q", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) S.target = null;
  if (k === "e" || (k === "enter" && !onControl(e))) { const f = nearest(); if (f) interact(f); }
  else if (k === "escape") { if (S.win) closeWindow(); else closePanel(); }
  else if (k === "l") slot("quests");
  else if (k === "c") slot("character");
  else if (k === "k") slot("skills");
  else if (k === "m") slot("map");
  else if (k === "u") slot("universe");
  else if (k === "o") slot("openclaw");
  else if (/^[1-9]$/.test(k) && universes[+k - 1] && universes[+k - 1] !== S.U) applyUniverse(universes[+k - 1], true);
  else if (shownTabs().some(t => t.key?.toLowerCase() === k)) slot(shownTabs().find(t => t.key?.toLowerCase() === k)!.id);
  else registry.keys.get(k)?.();
});
addEventListener("keyup", e => keys.delete(e.key.toLowerCase()));
addEventListener("blur", () => keys.clear());

// The same canvas as world/view.ts, looked up here so this module needs nothing of it while loading.
const canvas = $<HTMLCanvasElement>("world");
const toWorld = (cx: number, cy: number) => ({ x: cam.x + (cx - centre().x) / cam.zoom, y: cam.y + (cy - centre().y) / cam.zoom });
/** What a world layer of a feature shows under this point of the screen, if anything. */
export function pickLayer(cx: number, cy: number) {
  const w = toWorld(cx, cy);
  for (const l of [...registry.layers].reverse()) { const hit = l.pick?.(w.x, w.y); if (hit) return hit; }
  return null;
}
export function pick(cx: number, cy: number): Placed | null {
  const w = toWorld(cx, cy);
  let best: Placed | null = null, bd = Infinity;
  for (const p of positions()) {
    const hitR = p.e.kind === "core" ? 110 : p.e.kind.startsWith("automation") ? 30 : p.e.kind === "market" ? 110 : 62;
    const d = Math.hypot(p.x - w.x, p.y - 25 - w.y);
    if (d < hitR && d < bd) { best = p; bd = d; }
  }
  return best;
}
canvas.addEventListener("wheel", e => { S.userZoom = Math.max(0.45, Math.min(1.8, S.userZoom * (e.deltaY > 0 ? 0.92 : 1.08))); e.preventDefault(); }, { passive: false });
canvas.addEventListener("mousemove", e => { S.mouse = { x: e.clientX, y: e.clientY }; });
canvas.addEventListener("mouseleave", () => { S.mouse = { x: -1, y: -1 }; S.hover = null; hideTip(); });
canvas.addEventListener("click", e => {
  if (guideOn()) return;
  const hit = pickLayer(e.clientX, e.clientY);
  if (hit) { hit.click(); return; }
  const p = pick(e.clientX, e.clientY);
  if (p) { interact(p); walkTo(p.e.id); return; }
  if (S.win) closeWindow();
  const w = toWorld(e.clientX, e.clientY);
  S.target = { x: w.x, y: w.y };
});
$("minimap").addEventListener("click", e => {
  const c = e.currentTarget as HTMLCanvasElement, r = c.getBoundingClientRect(), b = S.lay.bounds, top = S.lay.edgeY - 200;
  const fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
  S.target = { x: b.minX + fx * (b.maxX - b.minX), y: top + fy * (b.maxY - top) };
});
