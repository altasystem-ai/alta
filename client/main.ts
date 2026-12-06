// The game client. It never names a universe: words, colours, texts and drawings come from the active universe
// folder; the state comes from the system map; quests come from the Alta Quest Standard (branches.json); the rules
// come from core/. This file only starts things: the parts live in app/, world/, hud/, ui/, quests/, windows/, guide/,
// and the features (client/features/*, app/app.ts) plug into the extension points of app/registry.ts.

import { S, universes } from "./app/state";
import { loadSave } from "./app/api";
import { poll, recompute } from "./app/engine";
import { loadFeatures } from "./app/app";
import { registry } from "./app/registry";
import * as fx from "./fx";
import { applyUniverse } from "./hud/switch";
import { startGuide } from "./guide/guide";
import { showIntro } from "./guide/intro";
import { mountCapture, playSaid, showHeard } from "./quests/capture";
import { startSystemDialogWatch } from "./quests/sysdialog";
import { rerenderPanel } from "./ui/panel";
import { rerenderWindow } from "./ui/window";
import { avatar, cam, centre, positions } from "./world/scene";
import { mountRail, railQuest } from "./quests/rail";
import { frame } from "./world/view";
import "./world/input";

async function boot() {
  S.save = await loadSave();
  if (S.save.lang) S.lang = S.save.lang;
  const features = await loadFeatures();
  for (const u of registry.universes) if (!universes.includes(u)) universes.push(u);
  const wanted = universes.find(u => u.manifest.id === new URLSearchParams(location.search).get("u")) ?? universes.find(u => u.manifest.id === S.save.universe);
  S.U = wanted ?? universes[0];
  await poll();
  avatar.x = S.lay.spawn.x; avatar.y = S.lay.spawn.y; cam.x = avatar.x; cam.y = avatar.y;
  applyUniverse(S.U, false);
  mountRail();
  for (const b of registry.boot) { try { await b.fn(); } catch (e) { console.warn("boot step:", e); } }
  const qs = new URLSearchParams(location.search);
  if (!S.save.onb?.done && (!qs.has("nointro") || qs.has("guide"))) startGuide();
  else if (!S.save.introSeen && !qs.has("nointro")) showIntro();
  setInterval(poll, 8000);
  startSystemDialogWatch();
  for (const p of registry.polls) setInterval(async () => { if (await p.fn().catch(() => false)) { recompute(); rerenderPanel(); rerenderWindow(); } }, p.everyMs);
  requestAnimationFrame(frame);
  (window as any).__world = {
    get state() { return S.world; }, get eval() { return S.ev; }, get universe() { return S.U.manifest.id; }, avatar,
    get target() { return S.target; }, get save() { return S.save; }, get host() { return S.host; }, cam, fx, features,
    /** The recorder of a plan card and its two helpers, for tests (client/quests/capture.ts). */
    capture: { mountCapture, showHeard, playSaid },
    /** The quest the quest panel shows, for tests. */
    get rail() { return railQuest(); },
    /** Screen position of an entity, for tests. */
    screenOf(id: string) { const p = positions().find(x => x.e.id === id); return p && { x: centre().x + (p.x - cam.x) * cam.zoom, y: centre().y + (p.y - 25 - cam.y) * cam.zoom }; },
  };
}
boot();
